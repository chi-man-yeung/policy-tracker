export const policies = Array.from({ length: 12 }, (_, i) => ({
  slug: "sample-" + i,
  title:
    "[SAMPLE] " +
    [
      "Access",
      "Backing",
      "Custody",
      "Disclosures",
      "Exemptions",
      "Financial reporting",
      "Governance",
      "Holdings",
      "Issuance",
      "Jurisdiction",
      "Key controls",
      "Liquidity",
    ][i] +
    " review",
  jurisdiction_code: i % 2 ? "EU" : "INTL",
  jurisdiction_name: i % 2 ? "European Union" : "International",
  lead_authority: i % 2 ? null : "[SAMPLE] Working group",
  short_title: null,
  status: i % 3 ? "proposed" : "in_force",
  topics: i % 2 ? ["DeFi"] : ["Stablecoins"],
  instrument_type: "report",
  announced_on: "2025-01-01",
  effective_on: null,
  last_development_on:
    i === 1 ? null : "2025-03-" + String(i + 1).padStart(2, "0"),
  next_milestone: null,
  next_milestone_on: null,
}));
export const sampleDetail = {
  summary: "[SAMPLE] This review covers the scope of access requirements.",
  key_provisions: "[SAMPLE] Eligibility and reporting requirements.",
  developments: [
    {
      occurred_on: "2025-03-01",
      title: "[SAMPLE] Review completed",
      summary: null,
    },
    {
      occurred_on: "2025-01-01",
      title: "[SAMPLE] Review opened",
      summary: null,
    },
  ],
  sources: [
    {
      title: "[SAMPLE] Review document",
      url: "https://example.invalid/document",
      published_on: "2025-03-01",
    },
    { title: "Unsafe", url: "javascript:alert(1)" },
    { title: "Credentials", url: "https://a:b@example.invalid" },
  ],
};
