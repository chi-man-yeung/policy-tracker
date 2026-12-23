import { parse } from "csv-parse/sync";
import { check, workbook } from "./workbook";
import { statusMapping, validateMasterRow } from "@/lib/master-v4.mjs";
import { createHash } from "node:crypto";
import type { Desk } from "./auth";
import {
  classifierColumns,
  columns,
  date,
  urlKey,
  publicationInput,
} from "./model";
const hash = (b: Buffer | string) =>
  createHash("sha256").update(b).digest("hex");
const norm = (s: string) =>
  s.trim().normalize("NFKC").toLowerCase().replace(/\s+/g, " ");
export async function read(file: File) {
  check(
    file instanceof File &&
      file.size > 0 &&
      file.size <= 750000 &&
      file.name.length <= 200,
  );
  const b = Buffer.from(await file.arrayBuffer());
  const excel = /\.xlsx$/i.test(file.name);
  check(
    excel ||
      (/\.csv$/i.test(file.name) &&
        !b.includes(0) &&
        !b.toString("ascii", 0, 2).startsWith("PK")),
  );
  const [headers, ...rows]: string[][] = excel
    ? await workbook(b)
    : parse(new TextDecoder("utf8", { fatal: true }).decode(b), {
        bom: true,
        skip_empty_lines: true,
        max_record_size: 60000,
        to: 502,
      });
  check(
    rows.length &&
      rows.length <= 500 &&
      headers.length <= 96 &&
      headers.every((h) => h.trim() && h.length <= 120) &&
      new Set(headers).size === headers.length,
  );
  check(
    rows.every(
      (r) =>
        r.length <= headers.length &&
        r.every((x) => x.length <= 10000 && !x.includes("\0")),
    ),
  );
  return { headers, rows, excel, digest: hash(b), filename: file.name };
}
// Optional classifier export overlays only classifier fields, keyed by stable doc_id.
export async function mergeClassifier(
  file: Awaited<ReturnType<typeof read>>,
  overlay: FormDataEntryValue | null,
) {
  if (overlay === null || (overlay instanceof File && overlay.size === 0))
    return file;
  check(
    overlay instanceof File &&
      overlay.size <= 8_000_000 &&
      /\.json$/i.test(overlay.name),
  );
  const content = await overlay.text();
  const parsed: unknown = JSON.parse(content);
  check(Array.isArray(parsed) && parsed.length === file.rows.length);
  const mapped = new Map<string, Record<string, unknown>>();
  for (const entry of parsed) {
    check(
      entry &&
        typeof entry === "object" &&
        typeof entry.doc_id === "string" &&
        !mapped.has(entry.doc_id),
    );
    mapped.set(entry.doc_id, entry);
  }
  const headers = [
    ...new Set([
      ...file.headers,
      ...classifierColumns.filter((h) =>
        parsed.some((entry) => Object.hasOwn(entry, h)),
      ),
    ]),
  ];
  check(headers.length <= 96);
  const id = file.headers.indexOf("doc_id");
  check(id >= 0);
  const rows = file.rows.map((row) => {
    const enriched = mapped.get(row[id]);
    check(enriched);
    mapped.delete(row[id]);
    return headers.map((h) => {
      const supplied =
        classifierColumns.includes(h) && Object.hasOwn(enriched, h);
      const value = supplied ? enriched[h] : row[file.headers.indexOf(h)];
      check(
        value == null ||
          ["string", "boolean", "number"].includes(typeof value) ||
          (Array.isArray(value) && value.every((v) => typeof v === "string")),
      );
      const cell = Array.isArray(value)
        ? value.join(h === "key_points" ? " | " : "; ")
        : String(value ?? "");
      check(cell.length <= 10000 && !cell.includes("\0"));
      return cell;
    });
  });
  check(!mapped.size);
  return {
    ...file,
    headers,
    rows,
    digest: hash(JSON.stringify([file.digest, hash(content)])),
  };
}
type Data = Record<string, string>;
export class ColumnMappingError extends Error {}

export async function inspect(
  desk: Desk,
  file: Awaited<ReturnType<typeof read>>,
  map: Data,
  aliases: Data,
  confirm: string,
  mode = "draft",
) {
  const { headers, rows, digest, filename } = file;

  check(
    map && aliases && typeof map === "object" && typeof aliases === "object",
  );
  const mapped = Object.values(map).filter(Boolean);
  if (mapped.some((x) => !headers.includes(x)))
    throw new ColumnMappingError("Map fields to columns in the selected file.");
  if (new Set(mapped).size !== mapped.length)
    throw new ColumnMappingError("Map each source column to only one field.");
  const catalog = await desk<{
    snapshot: string;
    precision_enabled?: boolean;
    prior: boolean;
    jurisdictions: Data[];
    authorities: Data[];
    topics: Data[];
    types: string[];
    statuses: string[];
    policies: Data[];
    sources: Data[];
  }>("catalog", { digest });
  const { jurisdictions, authorities, topics } = catalog;
  const types = catalog.types.map((name) => ({ name })),
    statuses = catalog.statuses.map((name) => ({ name }));
  const seen = new Set<string>();
  const key = (j: string, t: string, d: string) =>
    JSON.stringify([j, norm(t), d || ""]);
  for (const p of catalog.policies ?? []) {
    seen.add(key(p.jurisdiction_id, p.title, p.announced_on));
    if (p.published_on)
      seen.add(key(p.jurisdiction_id, p.title, p.published_on));
    if (p.official_url) seen.add(urlKey(p.official_url));
  }
  for (const s of catalog.sources ?? [])
    for (const u of [s.url, s.archive_url]) if (u) seen.add(urlKey(u));
  const outcomes = rows.map((row, i) => {
    const raw = Object.fromEntries(headers.map((h, j) => [h, row[j] ?? ""]));
    const r: Data = Object.fromEntries(
      columns.map((c) => [c, (raw[map[c] ?? c] ?? "").trim()]),
    );
    const errors: string[] = [],
      warnings: string[] = [];
    function match(items: Data[], s: string, label: string) {
      const alias = aliases[label + ":" + s];
      const target = norm(typeof alias === "string" ? alias : s);
      const found = items.filter((x) =>
        [x.name, x.slug, x.code, x.short_name].some(
          (v) => v && norm(v) === target,
        ),
      );
      if (found.length === 1) return found[0];
      errors.push("Map " + label + ":" + s);
      return {};
    }
    const j = match(jurisdictions, r.jurisdiction, "jurisdiction");
    // Only the secondary bank is provenance. A lead must always be local.
    const banks = (
      mode === "enrich" ? [] : [r.authority_if_different, r.central_bank]
    )
      .filter(Boolean)
      .map((s, index) => {
        const scope =
          index === 1 ? aliases["bank_jurisdiction:" + s] : undefined;
        const home =
          scope === undefined
            ? j
            : match(
                jurisdictions,
                typeof scope === "string" ? scope : "",
                "jurisdiction",
              );
        return match(
          authorities.filter((x) => x.jurisdiction_id === home.id),
          s,
          "authority",
        );
      });
    const master = raw.doc_id ? validateMasterRow(raw) : undefined;
    if (master) {
      errors.push(...master.errors.map((f) => "Invalid classification: " + f));
      warnings.push(...master.warnings);
      r.status =
        statusMapping[r.status as keyof typeof statusMapping] ?? r.status;
    }
    const tags = [
      ...new Set(
        (mode === "enrich" ? "" : r.topics)
          .split(/[,;|]/)
          .map((x) => x.trim())
          .filter(Boolean)
          .map((s) => match(topics, s, "topic").id),
      ),
    ];
    const type =
        mode === "enrich"
          ? r.document_type
          : match(types, r.document_type, "document_type").name,
      status =
        mode === "enrich" ? r.status : match(statuses, r.status, "status").name;
    const title = r.title_english || r.title_original;
    if (!title || !r.jurisdiction || !r.source_url)
      errors.push("Missing title, jurisdiction or source URL");
    for (const c of ["publication_date", "effective_date", "accessed_date"]) {
      if (
        file.excel &&
        !(
          c === "publication_date" &&
          ["month", "year"].includes(r.publication_date_precision)
        ) &&
        /^\d{5}$/.test(r[c])
      )
        r[c] = new Date((Number(r[c]) - 25569) * 86400000)
          .toISOString()
          .slice(0, 10);
      if (c === "publication_date") {
        const parsed = publicationInput(
          r[c],
          master?.missingPublicationPeriod ? "" : r.publication_date_precision,
        );
        if (!parsed)
          errors.push("Invalid publication_date or publication_date_precision");
        else {
          r.publication_date_precision = parsed.precision;
          if (
            ["month", "year"].includes(parsed.precision) &&
            !catalog.precision_enabled
          )
            errors.push("Partial dates require database migration 0014");
        }
        continue;
      }
      if (r[c] && !date(r[c])) errors.push("Invalid " + c);
    }
    const keys = [r.source_url, r.document_url].filter(Boolean).map(urlKey);
    if (keys.includes("")) errors.push("Invalid URL");
    keys.push(key(j.id, title, r.publication_date));
    if (mode !== "enrich" && (catalog.prior || keys.some((k) => seen.has(k))))
      errors.push("Duplicate in file or database");
    keys.forEach((k) => seen.add(k));
    if (!r.publication_date) warnings.push("No publication date");
    if (r.record_action || r.review_status)
      warnings.push("Instructions retained only. Draft creation only.");
    if (banks.length > 1) warnings.push("Central bank retained in provenance");
    return {
      line: i + 2,
      title,
      errors,
      warnings,
      raw: master
        ? {
            ...raw,
            publication_date: r.publication_date,
            effective_date: r.effective_date,
          }
        : raw,
      r,
      jurisdiction: j.id || null,
      authority: banks[0]?.id,
      tags,
      type,
      status,
    };
  });
  if (mode === "enrich") {
    for (const x of outcomes)
      if (!x.raw.doc_id) x.errors.push("doc_id is required for enrichment");
    if (outcomes.some((x) => x.errors.length)) return { proof: "", outcomes };
    const result = await desk<{
      proof?: string;
      count?: number;
      plan?: { errors: string[] }[];
    }>("enrich", {
      digest,
      filename,
      proof: confirm,
      rows: outcomes.map((x) => ({
        title: x.title,
        jurisdiction: x.jurisdiction,
        raw: x.raw,
      })),
    });
    if (result.count) return { proof: "", count: result.count, outcomes: [] };
    for (const [index, x] of outcomes.entries())
      x.errors.push(...(result.plan?.[index]?.errors ?? []));
    return { proof: result.proof ?? "", outcomes };
  }
  const proof = hash(JSON.stringify([digest, filename, outcomes]));
  if (!confirm || confirm !== proof || outcomes.some((x) => x.errors.length))
    return { proof, outcomes };
  const count = await desk<number>("import", {
    snapshot: catalog.snapshot,
    rows: outcomes,
    digest,
    filename,
  });
  return { proof: "", outcomes: [], count };
}
