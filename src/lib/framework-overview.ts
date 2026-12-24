import { dateLabel, exactDay } from "./format";

const sentenceSegmenter = new Intl.Segmenter("en", { granularity: "sentence" });
const abbreviation = /\b(?:no|nos|art|para|dr|mr|ms|e\.g|i\.e|et seq)\.$/i;
const listMarker = /^(?:[•*-]|\d+[.)])\s+/;
const overviewLabels =
  /(?:^|;\s*|\s)(?:[•*-]\s+)?(Stablecoins|Other VAs\s*\/\s*VASPs|Watchpoint|Key restriction|Next milestone)\s*:/gi;

function sentences(text: string) {
  const result: string[] = [];
  let pending = "";
  for (const { segment } of sentenceSegmenter.segment(text)) {
    pending += segment;
    if (abbreviation.test(pending.trimEnd())) continue;
    if (pending.trim()) result.push(pending.trim());
    pending = "";
  }
  if (pending.trim()) result.push(pending.trim());
  return result;
}

type OverviewItem = { label?: string; text: string };

function overviewItems(value: string): OverviewItem[] {
  const items: OverviewItem[] = [];
  for (const line of value.split(/\r?\n+/)) {
    const text = line.trim().replace(listMarker, "");
    const labels = [...text.matchAll(overviewLabels)];
    const intro = text.slice(0, labels[0]?.index ?? text.length).trim();
    if (intro) {
      const parts = listMarker.test(line.trim()) ? [intro] : sentences(intro);
      for (let i = 0; i < parts.length; i += 2) {
        items.push({ text: parts.slice(i, i + 2).join(" ") });
      }
    }
    for (const [i, match] of labels.entries()) {
      items.push({
        label: match[1],
        text: text
          .slice(match.index + match[0].length, labels[i + 1]?.index)
          .trim(),
      });
    }
  }
  return items;
}

export function formatFrameworkOverview(
  headline?: string | null,
  overview?: string | null,
  regulator?: string | null,
) {
  const lines = (headline?.trim() ?? "").split(/\r?\n/);
  const first = lines[0].trim();
  const label = [...first.matchAll(overviewLabels)][0];
  const prose = listMarker.test(first)
    ? ""
    : first.slice(0, label?.index ?? first.length).trim();
  const [lead = ""] = sentences(prose);
  const remaining = [first.slice(lead.length), ...lines.slice(1), overview]
    .filter((part) => part?.trim())
    .join("\n");
  const items = overviewItems(remaining);
  const last = items.at(-1);
  const authority = regulator?.trim().replace(/\.$/, "").toLowerCase();
  if (authority && last && !last.label) {
    const trailing = sentences(last.text).at(-1);
    const fragment = trailing?.replace(/\.$/, "").toLowerCase();
    if (
      trailing &&
      (fragment === authority ||
        fragment === authority + " regulator" ||
        fragment === "regulator: " + authority)
    ) {
      const text = last.text.slice(0, -trailing.length).trimEnd();
      if (text) last.text = text;
      else items.pop();
    }
  }
  return { lead, items };
}

export function formatStageLines(value?: string | null) {
  return (value ?? "")
    .split(/[;\r\n]+/)
    .map((part) =>
      part
        .trim()
        .replace(listMarker, "")
        .replace(/(?<![\w-])\d{4}-\d{2}-\d{2}(?![\w-])/g, (date) =>
          exactDay(date) ? dateLabel(date) : date,
        ),
    )
    .filter(Boolean);
}
