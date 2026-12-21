"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { siteName } from "@/lib/site";
export function Glass() {
  return (
    <svg
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden="true"
    >
      <circle cx="10" cy="10" r="7" />
      <path d="m15 15 6 6" />
    </svg>
  );
}
export function Navigation() {
  const path = usePathname();
  const current =
    path.startsWith("/policies") || path === "/compare"
      ? "/documents"
      : path === "/map"
        ? "/jurisdictions"
        : "/" + path.split("/")[1];
  return (
    <header className="mast">
      <div className="wrap">
        <Link href="/" className="brand" translate="no">
          <svg
            width="27"
            height="27"
            viewBox="0 0 34 34"
            aria-hidden="true"
            fill="currentColor"
          >
            <path d="M1 9 17 1l16 8-16 8zM1 17l5-2.5L17 20l11-5.5 5 2.5-16 8zM1 25l5-2.5L17 28l11-5.5 5 2.5-16 8z" />
          </svg>
          {siteName}
        </Link>
        <nav aria-label="Main">
          {[
            ["/", "Home"],
            ["/jurisdictions", "Jurisdictions"],
            ["/documents", "Documents"],
            ["/timeline", "Timeline"],
            ["/market-data", "Market data"],
          ].map(([url, text]) => (
            <Link
              key={url}
              href={url}
              prefetch={false}
              aria-current={current === url ? "page" : undefined}
            >
              {text}
            </Link>
          ))}
        </nav>
        <Link
          href={path === "/documents" ? "#search" : "/documents#search"}
          className="lookup"
        >
          <Glass /> Search
        </Link>
      </div>
    </header>
  );
}
