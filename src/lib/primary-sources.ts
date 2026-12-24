import { publicationValue } from "./format";

export function citation(value: string) {
  try {
    const url = new URL(value);
    if (
      ["https:", "http:"].includes(url.protocol) &&
      !url.username &&
      !url.password
    )
      return url.href;
  } catch {}
  return null;
}

type Source = Parameters<typeof publicationValue>[0] & {
  url: string;
  title: string | null;
};

function readable(segment: string) {
  try {
    segment = decodeURIComponent(segment);
  } catch {
    // Keep the encoded path when a source contains malformed escapes.
  }
  return segment.replaceAll("_", " ").trim();
}

export function primarySources(sources: Source[]) {
  const seen = new Set<string>();
  const result = sources.flatMap((source) => {
    const href = citation(source.url);
    if (!href) return [];
    const url = new URL(href);
    url.hash = "";
    url.pathname = url.pathname.replace(/\/+$/, "");
    for (const key of [...url.searchParams.keys()]) {
      if (
        /^(utm_.*|fbclid|gclid|dclid|msclkid|mc_cid|mc_eid|igshid)$/i.test(key)
      )
        url.searchParams.delete(key);
    }
    // Sort parameter names without reordering repeated values.
    url.searchParams.sort();
    const key = url.href;
    if (seen.has(key)) return [];
    seen.add(key);

    const path = url.pathname;
    const filename = readable(path.split("/").at(-1) ?? "");
    const download = /\.pdf$|\/pdf\/|net_file_store\/|download\.ashx$/i.test(
      path,
    );
    const fileParam = [...url.searchParams].find(([name]) =>
      /^(file(name)?|name)$/i.test(name),
    )?.[1];
    const name =
      download && fileParam
        ? readable(fileParam.split("/").at(-1) ?? "")
        : filename;
    const badge = download
      ? /\.ashx$/i.test(path) && !/\.pdf$/i.test(name)
        ? "Document"
        : "PDF"
      : /\/(news|press-releases|media-release)\//i.test(path)
        ? "News / release"
        : "Webpage";
    const hint = download
      ? name
      : /\/eng(?:\/|$)/i.test(path)
        ? "English page"
        : /\/portal(?:\/|$)/i.test(path)
          ? "Original page"
          : "";
    return [
      {
        key,
        href,
        title: source.title?.trim() || name || url.hostname,
        host: url.hostname,
        badge,
        hint,
        download,
        published: publicationValue(source),
      },
    ];
  });

  const webpageCount = result.filter((source) => !source.download).length;
  let webpageIndex = 0;
  const labelled = result.map(({ host, hint, download, ...source }) => {
    if (!download) webpageIndex++;
    const fallback =
      !download && webpageCount > 1
        ? webpageIndex === 1
          ? "Primary link"
          : "Additional link"
        : "";
    return {
      ...source,
      subtitle: [host, hint || fallback].filter(Boolean).join(" · "),
    };
  });
  const subtitles = new Map<string, number>();
  for (const { subtitle } of labelled)
    subtitles.set(subtitle, (subtitles.get(subtitle) ?? 0) + 1);
  return labelled.map((source, index) => ({
    ...source,
    subtitle:
      subtitles.get(source.subtitle)! > 1
        ? source.subtitle + " · Link " + (index + 1)
        : source.subtitle,
  }));
}
