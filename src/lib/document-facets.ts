import type { Policy } from "./catalog";

export const documentFacets = [
  "scope_tags",
  "nature",
  "primary_topic",
  "source_tier",
  "reference_currency",
] as const;

export function facetValues(row: Policy) {
  return {
    scope_tags: row.scope_tags ?? [],
    nature: row.nature ?? null,
    primary_topic: row.primary_topic ?? null,
    source_tier: row.source_tier ?? null,
    reference_currency: row.reference_currency ?? null,
  };
}

export function matchesFacet(
  values: readonly string[] | string | null | undefined,
  selected: string,
) {
  return Array.isArray(values)
    ? values.includes(selected)
    : values === selected;
}
