const labels = [
  "Territorial regime",
  "Reference currency",
  "Regulated activity",
  "Issuer incorporation",
  "Cross-regime recognition/non-objection",
  "Prohibitions",
  "Substantive requirements/findings",
];
const onshore = "Separate current onshore interface";
const heading = new RegExp(
  `(?:^|\\s)(${labels.join("|")}|${onshore}[^:\\n]*):\\s*`,
  "g",
);

type Field = { label: string; value: string };
type Requirements =
  | { kind: "structured"; intro: string; fields: Field[]; callout?: Field }
  | { kind: "bullets"; items: string[] }
  | { kind: "paragraph"; text: string };

const abbreviation =
  /(?:\b(?:no|nos|e\.g|i\.e|p|pp|vs|art|sec|para|fig|vol|dr|mr|ms|inc|ltd|etc)\.|\b(?:[a-z]\.){2,})$/i;

function splitTopLevel(text: string, sentences: boolean) {
  const items: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === "(") depth++;
    if (char === ")") depth = Math.max(0, depth - 1);
    if (depth) continue;
    if (sentences) {
      if (
        !".!?".includes(char) ||
        !/^\s+["“‘(]?[A-Z0-9]/.test(text.slice(i + 1))
      )
        continue;
      if (char === "." && abbreviation.test(text.slice(start, i + 1))) continue;
    } else if (char !== ";") continue;
    const piece = text.slice(start, sentences ? i + 1 : i).trim();
    if (piece) items.push(piece);
    start = i + 1;
  }
  const last = text.slice(start).trim();
  if (last) items.push(last);
  return items;
}

export function parseRequirements(value: string): Requirements {
  const text = value.trim();
  const matches = [...text.matchAll(heading)];
  if (matches.length) {
    const fields: Field[] = [];
    let callout: Field | undefined;
    for (const [i, match] of matches.entries()) {
      const field = {
        label: match[1],
        value: text
          .slice(match.index + match[0].length, matches[i + 1]?.index)
          .trim()
          .replace(/;$/, "")
          .trimEnd(),
      };
      if (!field.value) continue;
      if (
        i === matches.length - 1 &&
        field.label.toLowerCase().startsWith(onshore.toLowerCase())
      )
        callout = field;
      else fields.push(field);
    }
    if (fields.length || callout)
      return {
        kind: "structured",
        intro: text.slice(0, matches[0].index).trim(),
        fields,
        callout,
      };
  }
  const clauses = splitTopLevel(text, false);
  if (
    clauses.length > 1 &&
    clauses.every((clause) => /[\p{L}\p{N}]/u.test(clause))
  )
    return {
      kind: "bullets",
      items: clauses.map((clause) =>
        clause.replace(/\p{L}/u, (letter) => letter.toUpperCase()),
      ),
    };
  if (text.length > 220) {
    const sentences = splitTopLevel(text, true);
    if (sentences.length > 1) return { kind: "bullets", items: sentences };
  }
  return { kind: "paragraph", text };
}
