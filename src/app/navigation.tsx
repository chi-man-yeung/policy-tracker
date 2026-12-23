"use client";
import Image from "next/image";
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
          <Image
            src="/horizon.svg"
            alt=""
            width={27}
            height={27}
            unoptimized
            loading="eager"
          />
          {siteName}
        </Link>
        <nav aria-label="Main">
          {[
            ["/", "Home"],
            ["/jurisdictions", "Jurisdictions"],
            ["/documents", "Documents"],
            ["/timeline", "Timeline"],
            ["/news", "Daily news"],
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
