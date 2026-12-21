import "server-only";
import { createHash } from "node:crypto";
import { unstable_cache } from "next/cache";
import { articles, inoreader } from "./json-feed";

async function load(url: URL) {
  try {
    const response = await fetch(url, {
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(4500),
      headers: { accept: "application/feed+json, application/json" },
    });
    if (!response.ok || !response.body) return [];
    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let size = 0;
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 2_000_000) {
        await reader.cancel();
        return [];
      }
      chunks.push(value);
    }
    return articles(JSON.parse(Buffer.concat(chunks).toString("utf8")));
  } catch {
    return [];
  }
}
export async function news() {
  const raw = process.env.INOREADER_FEED_URL?.trim();
  if (!raw) return [];
  try {
    const url = new URL(raw);
    if (!inoreader(url)) return [];
    // Keep credentials out of cache keys and raw feed metadata out of cached results.
    const key = createHash("sha256").update(raw).digest("hex");
    return await unstable_cache(() => load(url), ["curated-news", key], {
      revalidate: 1800,
    })();
  } catch {
    return [];
  }
}
