import { parse } from "csv-parse/sync";
import { Open } from "unzipper";
import { XMLParser } from "fast-xml-parser";
import { createHash } from "node:crypto";
import type { Desk } from "./auth";
import { columns, date, urlKey, publicationInput } from "./model";
const hash = (b: Buffer | string) =>
  createHash("sha256").update(b).digest("hex");
const norm = (s: string) =>
  s.trim().normalize("NFKC").toLowerCase().replace(/\s+/g, " ");
function check(ok: unknown): asserts ok {
  if (!ok) throw Error("Invalid file or mapping");
}
async function workbook(b: Buffer) {
  check(b.readUInt32LE() === 0x04034b50);
  const zip = await Open.buffer(b);
  check(zip.files.length <= 100);
  let budget = 5_000_000;
  const parser = new XMLParser({
    ignoreAttributes: false,
    htmlEntities: true, // Decode numeric XML character references once.
    attributeNamePrefix: "@",
    parseTagValue: false,
    isArray: (n) =>
      ["sheet", "Relationship", "row", "c", "si", "r"].includes(n),
    maxNestedTags: 32,
  });
  async function xml(name: string) {
    const f = zip.files.find((x) => x.path === name);
    check(f && f.uncompressedSize <= budget);
    const parts = [];
    for await (const part of f.stream()) {
      budget -= part.length;
      check(budget >= 0);
      parts.push(part);
    }
    const text = Buffer.concat(parts).toString();
    check(!/<!DOCTYPE|<!ENTITY/i.test(text));
    return parser.parse(text);
  }
  const book = (await xml("xl/workbook.xml")).workbook;
  check(!["true", "1"].includes(book.workbookPr?.["@date1904"]));
  const sheets = book.sheets.sheet;
  const sheet =
    sheets.find((s: Record<string, string>) => s["@name"] === "Documents") ??
    (sheets.length === 1 ? sheets[0] : null);
  check(sheet);
  const rel = (
    await xml("xl/_rels/workbook.xml.rels")
  ).Relationships.Relationship.find(
    (r: Record<string, string>) => r["@Id"] === sheet["@r:id"],
  );
  const path = rel["@Target"].replace(/^\/xl\//, "");
  check(/^worksheets\/sheet\d+\.xml$/.test(path));
  const strings = zip.files.some((x) => x.path === "xl/sharedStrings.xml")
    ? (await xml("xl/sharedStrings.xml")).sst.si
    : [];
  const rows = (await xml("xl/" + path)).worksheet.sheetData.row;
  check(rows.length <= 501);
  return rows.map((row: { c: Record<string, string>[] }) => {
    const out: string[] = [];
    for (const cell of row.c ?? []) {
      const m = /^([A-Z]{1,2})\d+$/.exec(cell["@r"]);
      check(m && !("f" in cell) && cell["@t"] !== "e");
      const index =
        [...m[1]].reduce((a, c) => a * 26 + c.charCodeAt(0) - 64, 0) - 1;
      check(index < 64);
      const value = cell["@t"] === "s" ? strings[Number(cell.v)] : cell.is;
      out[index] = String(
        value?.r?.map((x: { t: string }) => x.t).join("") ??
          value?.t?.["#text"] ??
          value?.t ??
          cell.v ??
          "",
      );
    }
    return Array.from(out, (x) => x ?? "");
  }) as string[][];
}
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
      headers.length <= 64 &&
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
type Data = Record<string, string>;
export async function inspect(
  desk: Desk,
  file: Awaited<ReturnType<typeof read>>,
  map: Data,
  aliases: Data,
  confirm: string,
) {
  const { headers, rows, digest, filename } = file;

  check(
    map && aliases && typeof map === "object" && typeof aliases === "object",
  );
  const mapped = Object.values(map).filter(Boolean);
  check(
    mapped.every((x) => headers.includes(x)) &&
      new Set(mapped).size === mapped.length,
  );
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
      if (found.length !== 1) errors.push("Map " + label + ":" + s);
      return found[0] ?? {};
    }
    const j = match(jurisdictions, r.jurisdiction, "jurisdiction");
    // Only the secondary bank is provenance. A lead must always be local.
    const banks = [r.authority_if_different, r.central_bank]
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
    const tags = [
      ...new Set(
        r.topics
          .split(/[,;|]/)
          .map((x) => x.trim())
          .filter(Boolean)
          .map((s) => match(topics, s, "topic").id),
      ),
    ];
    const type = match(types, r.document_type, "document_type").name,
      status = match(statuses, r.status, "status").name;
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
        const parsed = publicationInput(r[c], r.publication_date_precision);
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
    if (catalog.prior || keys.some((k) => seen.has(k)))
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
      raw,
      r,
      jurisdiction: j.id,
      authority: banks[0]?.id,
      tags,
      type,
      status,
    };
  });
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
