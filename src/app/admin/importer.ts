import { parse } from "csv-parse/sync";
import { Open } from "unzipper";
import { XMLParser } from "fast-xml-parser";
import { createHash, randomUUID } from "node:crypto";
import type { PoolClient } from "pg";
import { columns, date, urlKey } from "./model";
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
  db: PoolClient,
  file: Awaited<ReturnType<typeof read>>,
  map: Data,
  aliases: Data,
  confirm: string,
) {
  const { headers, rows, digest, filename } = file;
  await db.query("select pg_advisory_xact_lock(612008)");
  check(
    map && aliases && typeof map === "object" && typeof aliases === "object",
  );
  const mapped = Object.values(map).filter(Boolean);
  check(
    mapped.every((x) => headers.includes(x)) &&
      new Set(mapped).size === mapped.length,
  );
  const prior = await db.query(
    `select 1 from audit_log b where table_name='document_import' and action='IMPORT' and row_id=$1 and exists(select 1 from jsonb_array_elements(b.new_data->'imported') x join policies p on p.id=(x->>'id')::bigint) limit 1`,
    [digest],
  );
  const list = async (q: string) => (await db.query(q)).rows;
  const jurisdictions = await list("select id,name,code from jurisdictions");
  const authorities = await list(
    "select id,name,short_name,jurisdiction_id from authorities",
  );
  const topics = await list("select id,name,slug from topics");
  const types = await list(
    "select unnest(enum_range(null::instrument_type)) as name",
  );
  const statuses = await list(
    "select unnest(enum_range(null::policy_status)) as name",
  );
  const seen = new Set<string>();
  const key = (j: string, t: string, d: string) =>
    JSON.stringify([j, norm(t), d || ""]);
  for (const p of await list(
    "select jurisdiction_id,title,announced_on::text,official_url from policies",
  )) {
    seen.add(key(p.jurisdiction_id, p.title, p.announced_on));
    if (p.official_url) seen.add(urlKey(p.official_url));
  }
  for (const doc of await list(
    "select p.jurisdiction_id,p.title,s.published_on::text from policies p join sources s on p.id=s.policy_id where s.published_on is not null",
  ))
    seen.add(key(doc.jurisdiction_id, doc.title, doc.published_on));
  for (const s of await list("select url,archive_url from sources"))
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
    const banks = [r.authority_if_different, r.central_bank]
      .filter(Boolean)
      .map((s) =>
        match(
          authorities.filter((x) => x.jurisdiction_id === j.id),
          s,
          "authority",
        ),
      );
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
      if (file.excel && /^\d{5}$/.test(r[c]))
        r[c] = new Date((Number(r[c]) - 25569) * 86400000)
          .toISOString()
          .slice(0, 10);
      if (r[c] && !date(r[c])) errors.push("Invalid " + c);
    }
    const keys = [r.source_url, r.document_url].filter(Boolean).map(urlKey);
    if (keys.includes("")) errors.push("Invalid URL");
    keys.push(key(j.id, title, r.publication_date));
    if (prior.rowCount || keys.some((k) => seen.has(k)))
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
  const imported = [];
  for (const x of outcomes) {
    const { r } = x;
    const id = (
      await db.query(
        "insert into policies(slug,title,jurisdiction_id,lead_authority_id,instrument_type,status,summary,key_provisions,effective_on,official_url,created_by) values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,auth.uid()) returning id",
        [
          randomUUID(),
          x.title,
          x.jurisdiction,
          x.authority,
          x.type,
          x.status,
          r.summary_2_to_3_sentences || null,
          r.key_requirements_or_findings || null,
          r.effective_date || null,
          r.source_url,
        ],
      )
    ).rows[0].id;
    for (const t of x.tags)
      await db.query(
        "insert into policy_topics(policy_id,topic_id) values($1,$2)",
        [id, t],
      );
    const sources = [];
    for (const url of new Set([r.source_url, r.document_url].filter(Boolean))) {
      sources.push(
        (
          await db.query(
            "insert into sources(policy_id,url,title,language,published_on,accessed_on) values($1,$2,$3,$4,$5,$6::date) returning id",
            [
              id,
              url,
              x.title,
              r.language || "und",
              r.publication_date || null,
              r.accessed_date || null,
            ],
          )
        ).rows[0].id,
      );
    }
    imported.push({ ...x, id, sources });
  }
  await db.query(
    "insert into audit_log(table_name,action,row_id,changed_by,new_data) values('document_import','IMPORT',$1,auth.uid(),$2)",
    [digest, { filename, digest, count: imported.length, imported }],
  );
  return { proof: "", outcomes: [], count: imported.length };
}

// Refuse implicit cascades, including future foreign keys.
export async function linked(
  db: PoolClient,
  table: string,
  id: string,
  imported = false,
) {
  const refs = await db.query(
    `select c.relname as relation,a.attname as column_name
from pg_constraint k join pg_class c on c.oid=k.conrelid
join pg_attribute a on a.attrelid=c.oid and a.attnum=any(k.conkey)
where k.contype='f' and k.confrelid=$1::regclass`,
    [table],
  );
  for (const { relation, column_name } of refs.rows) {
    if (imported && ["sources", "policy_topics"].includes(relation)) continue;
    if (!/^[a-z_]+$/.test(relation) || !/^[a-z_]+$/.test(column_name))
      return true;
    if (
      (
        await db.query(
          `select 1 from public.${relation} where ${column_name}=$1 limit 1`,
          [id],
        )
      ).rowCount
    )
      return true;
  }
  return false;
}
export async function undo(db: PoolClient, batch: string) {
  await db.query("select pg_advisory_xact_lock(612008)");
  const log = (
    await db.query(
      "select new_data from audit_log where id=$1 and table_name='document_import' and action='IMPORT'",
      [batch],
    )
  ).rows[0];
  check(log);
  const removed = [],
    kept = [];
  for (const { id, sources } of log.new_data.imported) {
    const exists = await db.query(
      "select id from policies where id=$1 and not is_published for update",
      [id],
    );
    if (!exists.rowCount) {
      kept.push(id);
      continue;
    }
    await db.query("select id from sources where policy_id=$1 for update", [
      id,
    ]);
    await db.query(
      "select topic_id from policy_topics where policy_id=$1 for update",
      [id],
    );
    const changes = await db.query(
      `select 1 from audit_log where id>$1 and (
(table_name='policies' and row_id=$2) or
(table_name='sources' and row_id=any($3::text[])) or
(table_name in ('sources','policy_topics') and ($2=new_data->>'policy_id' or $2=old_data->>'policy_id'))) limit 1`,
      [batch, id, sources],
    );
    if (
      changes.rowCount ||
      (await linked(db, "policies", id, true)) ||
      (
        await Promise.all(sources.map((s: string) => linked(db, "sources", s)))
      ).some(Boolean)
    ) {
      kept.push(id);
      continue;
    }
    await db.query("delete from policies where id=$1", [id]);
    removed.push(id);
  }
  await db.query(
    "insert into audit_log(table_name,action,row_id,changed_by,new_data) values('document_import','UNDO',$1,auth.uid(),$2)",
    [batch, { removed, kept }],
  );
  return { removed, kept };
}
