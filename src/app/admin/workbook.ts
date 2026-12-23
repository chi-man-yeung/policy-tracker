import { Open } from "unzipper";
import { XMLParser } from "fast-xml-parser";
export function check(ok: unknown): asserts ok {
  if (!ok) throw Error("Invalid file or mapping");
}
export async function workbook(b: Buffer) {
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
      check(index < 96);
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
