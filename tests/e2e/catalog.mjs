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

// Local anonymous-view fixtures only. No hosted records or claims about real rules.
export const regimeDetails = new Map();
for (const [i, [code, name, authority, title, summary]] of [
  [
    "AE",
    "United Arab Emirates",
    "CBUAE",
    "Payment token framework",
    "The example distinguishes payment tokens by reference currency.",
  ],
  [
    "AE",
    "United Arab Emirates",
    "CBUAE",
    "Reserve reporting",
    "The example describes the scope of reserve reporting and independent review.",
  ],
  [
    "AE-ADGM",
    "UAE — ADGM",
    "FSRA",
    "Token custody guidance",
    "The example covers asset segregation and client reporting.",
  ],
  [
    "AE-DIFC",
    "UAE — DIFC",
    "DFSA",
    "Token disclosure review",
    "The example covers disclosure practices.",
  ],
  [
    "AE-DUB",
    "UAE — Dubai excluding DIFC",
    "VARA",
    "Virtual asset reporting",
    "The example covers reporting formats.",
  ],
].entries()) {
  const slug = "uae-" + i;
  policies.push({
    ...policies[0],
    slug,
    title: "[SAMPLE] " + title,
    jurisdiction_code: code,
    jurisdiction_name: name,
    lead_authority: authority,
    announced_on: null,
    last_development_on: null,
    effective_on:
      i === 1
        ? new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10)
        : null,
    status: i === 1 ? "proposed" : i === 2 ? "in_consultation" : "in_force",
  });
  regimeDetails.set(slug, {
    summary: "[SAMPLE] " + summary,
    key_provisions:
      i === 0
        ? "[SAMPLE] Example A addresses licensed AED tokens; [SAMPLE] Example B addresses registered foreign tokens."
        : "[SAMPLE] Scope and definitions.",
    developments: [],
    sources: [
      {
        title: "[SAMPLE] " + title,
        url: "https://example.invalid/" + slug,
        published_on: "2025-0" + (9 - i) + "-10",
      },
    ],
  });
}
