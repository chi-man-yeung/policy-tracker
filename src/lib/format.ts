export function label(value: string | null) {
  if (!value) return "Not stated";
  const text = value
    .replaceAll("_", " ")
    .replaceAll("-", " ")
    .replace(/\bdefi\b/gi, "DeFi")
    .replace(
      /\b(ae|adgm|aed|aml|cbdc|cft|difc|eu|hk|id|jp|kr|my|sar|sg|th|uk|us)\b/gi,
      (word) => word.toUpperCase(),
    );
  return text.charAt(0).toUpperCase() + text.slice(1);
}
export function exactDay(value: string | null): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value);
  return (
    Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
}
export function partialPeriod(
  value: string | null | undefined,
): value is string {
  return !!value && /^(?!0000)\d{4}(-(?:0[1-9]|1[0-2]))?$/.test(value);
}

export function publicationValue(source: {
  published_on: string | null;
  publication_date_precision?: string;
  publication_period?: string | null;
}) {
  const {
    published_on: day,
    publication_date_precision: precision,
    publication_period: period,
  } = source;
  if (precision === undefined || precision === "day")
    return exactDay(day) ? day : null;
  if (!partialPeriod(period)) return null;
  return (precision === "year" && period.length === 4) ||
    (precision === "month" && period.length === 7)
    ? period
    : null;
}

export function dateLabel(value: string | null) {
  if (partialPeriod(value)) return value;
  return exactDay(value)
    ? new Intl.DateTimeFormat("en-GB", {
        dateStyle: "medium",
        timeZone: "UTC",
      }).format(new Date(value))
    : "Not stated";
}
