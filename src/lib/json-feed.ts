import { exactDay } from "./format";
type Article = {
  headline: string;
  href: string;
  outlet: string;
  published: string;
  excerpt: string;
};
function plain(value: unknown) {
  return typeof value === "string"
    ? value
        .replace(/<[^>]*>/g, " ")
        .replace(/\s+/g, " ")
        .trim()
    : "";
}
export function inoreader(url: URL) {
  return (
    url.protocol === "https:" &&
    !url.port &&
    !url.username &&
    !url.password &&
    ["www.inoreader.com", "inoreader.com"].includes(url.hostname)
  );
}
export function articles(value: unknown): Article[] {
  if (
    !value ||
    typeof value !== "object" ||
    !("items" in value) ||
    !Array.isArray(value.items)
  )
    return [];
  const result: Article[] = [];
  for (const item of value.items) {
    if (
      !item ||
      typeof item.url !== "string" ||
      typeof item.date_published !== "string"
    )
      continue;
    const headline = plain(item.title);
    const stamp = item.date_published;
    if (
      !headline ||
      !exactDay(stamp.slice(0, 10)) ||
      !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(
        stamp,
      ) ||
      !Number.isFinite(Date.parse(stamp))
    )
      continue;
    let url: URL;
    try {
      url = new URL(item.url);
    } catch {
      continue;
    }
    if (
      !["https:", "http:"].includes(url.protocol) ||
      url.username ||
      url.password ||
      /(^|\.)inoreader\.com\.?$/.test(url.hostname)
    )
      continue;
    const text =
      plain(item.summary) ||
      plain(item.content_text) ||
      plain(item.content_html);
    const excerpt =
      text.length > 190 ? text.slice(0, 187).trimEnd() + "…" : text;
    const outlet = url.hostname.replace(/^www\./, "");
    if (/inoreader\.com/i.test([headline, excerpt, url.href].join(" ")))
      continue;
    result.push({
      headline,
      href: url.href,
      outlet,
      published: new Date(stamp).toISOString(),
      excerpt,
    });
  }
  const seen = new Set<string>();
  return result
    .sort((a, b) => b.published.localeCompare(a.published))
    .filter((a) => {
      if (seen.has(a.href)) return false;
      seen.add(a.href);
      return true;
    })
    .slice(0, 10);
}
