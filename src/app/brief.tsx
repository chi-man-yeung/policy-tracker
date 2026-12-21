import Link from "next/link";
import { dateLabel } from "@/lib/format";
import { regimeNames } from "@/lib/places";
import type { PolicyEvent } from "@/lib/document-index";
export function Crumbs({
  links = [],
  current,
}: {
  links?: string[][];
  current: string;
}) {
  return (
    <nav aria-label="Breadcrumb" className="crumb">
      {[["/", "Home"], ...links].map(([href, text]) => (
        <span key={href}>
          <Link href={href}>{text}</Link> ›{" "}
        </span>
      ))}
      {current}
    </nav>
  );
}
export function EventList({
  events,
  local = false,
}: {
  events: PolicyEvent[];
  local?: boolean;
}) {
  return (
    <ol className="events">
      {events.map((e, i) => (
        <li key={i}>
          <time dateTime={e.date}>{dateLabel(e.date)}</time>
          <div>
            <small>
              {local ? "" : (regimeNames[e.code] ?? e.jurisdiction) + " · "}
              {e.kind}
            </small>
            <Link
              prefetch={false}
              href={"/policies/" + encodeURIComponent(e.slug)}
            >
              {e.title}
            </Link>
          </div>
        </li>
      ))}
    </ol>
  );
}
export function Warning({ incomplete }: { incomplete: boolean }) {
  return incomplete ? (
    <p role="alert">
      Some document details could not load. Search, counts and dates may be
      incomplete.
    </p>
  ) : null;
}
