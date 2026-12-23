import type { Policy } from "./catalog";
import { exactDay, label } from "./format";

function ranked(values: (string | null | undefined)[]) {
  const counts = new Map<string, number>();
  for (const value of values)
    if (value && value !== "unspecified")
      counts.set(value, (counts.get(value) ?? 0) + 1);
  return [...counts].sort(
    ([a, n], [b, m]) => m - n || label(a).localeCompare(label(b), "en"),
  );
}

export function jurisdictionMetrics(rows: Policy[], today: string) {
  const statusCount = (status: string) =>
    rows.filter((row) => row.status === status).length;
  function upcoming(
    field: "effective_on" | "application_date" | "consultation_closes_on",
  ) {
    return rows
      .flatMap((row) => {
        const date = row[field] ?? null;
        if (
          row.status === "superseded" ||
          !exactDay(date) ||
          (field === "consultation_closes_on"
            ? date < today || row.status !== "in_consultation"
            : date <= today)
        )
          return [];
        return [{ date, title: row.title!, slug: row.slug! }];
      })
      .sort(
        (a, b) =>
          a.date.localeCompare(b.date) || a.title.localeCompare(b.title, "en"),
      );
  }
  return {
    count: rows.length,
    active: rows.length - statusCount("superseded"),
    framework: rows.filter((row) => row.nature === "primary_framework").length,
    inForce: statusCount("in_force"),
    adopted: statusCount("adopted"),
    consulting: statusCount("in_consultation"),
    topics: ranked(rows.map((row) => row.primary_topic)).slice(0, 5),
    defi: rows.filter((row) => row.scope_tags?.includes("defi")).length,
    effective: upcoming("effective_on").slice(0, 1),
    application: upcoming("application_date").slice(0, 1),
    deadlines: upcoming("consultation_closes_on"),
    currencies: ranked(rows.map((row) => row.reference_currency)),
    incorporation: ranked(rows.map((row) => row.issuer_incorporation_req)),
  };
}
