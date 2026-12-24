import { policies, sampleDetail, regimeDetails } from "./catalog.mjs";
import { createServer } from "node:http";
import { sign, api } from "./jwt.mjs";
function mockDetail(slug) {
  if (regimeDetails.has(slug)) return regimeDetails.get(slug);
  if (!policies.some(p => p.slug === slug)) return null;
  if (slug === "sample-0") return sampleDetail;
  const sources = slug === "sample-2" || slug === "sample-3" ? [sampleDetail.sources[0]]
    : slug === "sample-5" ? [{ title:"[SAMPLE] Reporting appendix",url:"https://example.invalid/appendix", published_on:null, publication_date_precision:"month",publication_period:"2025-01" }] : [];
  return {summary:null,key_provisions:null,developments:[],sources};
}
let reads = 0;
createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  if (url.pathname === "/ready") return res.end("ready");
  if (url.pathname === "/rest/v1/rpc/framework_map") {
    res.setHeader("content-type", "application/json");
    if (process.argv.includes("--error")) {
      res.writeHead(503);
      return res.end("{}");
    }
    return res.end(
      JSON.stringify(
        ["HK", "US", "EU", "AE", "AE-ADGM", "AE-DIFC", "AE-DUB"].map(
          (code, id) => ({
            code,
            id,
            status: id === 1 ? "adopted" : "active",
            summary:
              code === "AE-ADGM"
                ? "[SAMPLE] Framework example. Stablecoins: Sample issuance rules. Other VAs / VASPs: Sample service rules. Watchpoint: Sample milestone."
                : "[SAMPLE] Framework summary for " +
                  code +
                  ". [SAMPLE] Second sentence. [SAMPLE] Third sentence. [SAMPLE] Fourth sentence.",
            instruments: "[SAMPLE] Rules",
            regulator: "[SAMPLE] Authority",
            effective: "[SAMPLE] Start 2026-06-01; extension 2027-01-01",
            development: "[SAMPLE] Latest update 2026-04-10; bill gazetted 2026-11-20",
            sources: ["https://example.invalid/source"],
            verified_on: "2026-01-01",
          }),
        ),
      ),
    );
  }
  if (
    ["/rest/v1/feature_definitions", "/rest/v1/policy_features"].includes(
      url.pathname,
    ) &&
    req.headers.apikey === "sb_publishable_local_test" &&
    !req.headers.cookie
  ) {
    res.setHeader("content-type", "application/json");
    if (url.pathname.endsWith("/feature_definitions")) {
      return res.end(
        JSON.stringify([
          {
            id: 1,
            name: "[SAMPLE] Local entity required",
            group_name: "Issuance",
            value_type: "bool",
          },
          {
            id: 2,
            name: "[SAMPLE] Minimum reserve ratio",
            group_name: "Reserves",
            value_type: "text",
          },
        ]),
      );
    }
    const ids = (url.searchParams.get("policy_id") ?? "").match(/\d+/g) ?? [];
    return res.end(
      JSON.stringify(
        ids.includes("1015")
          ? [
              {
                policy_id: 1015,
                feature_id: 1,
                value_bool: false,
                as_of: "2026-01-01",
                source_url: "https://example.invalid/feature",
              },
            ]
          : [],
      ),
    );
  }
  if (process.env.PT_LOCAL === "1") {
    if (
      [
        "/rest/v1/rpc/editor_desk",
        "/rest/v1/rpc/framework_review",
        "/rest/v1/rpc/verified_release",
      ].includes(url.pathname)
    ) {
      let body = "";
      for await (const chunk of req) body += chunk;
      const { op, payload } = JSON.parse(body);
      if (
        op === "enrich" &&
        payload.rows[0]?.raw.doc_id === "fixture-preview-timeout"
      ) {
        res.writeHead(500, { "content-type": "application/json" });
        return res.end(JSON.stringify({
          code: "57014",
          message: "[SAMPLE] Internal database detail",
        }));
      }
      const result = await fetch(api + url.pathname.slice("/rest/v1".length), {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: req.headers.authorization,
        },
        body,
      });
      res.writeHead(result.status, { "content-type": "application/json" });
      return res.end(await result.text());
    }
    if (url.pathname === "/reads") return res.end(String(reads));
    if (url.pathname.startsWith("/auth/v1/")) {
      const factor = "99999999-0000-0000-0000-000000000001";
      let body = "";
      for await (const chunk of req) body += chunk;
      const data = JSON.parse(body || "{}");
      const sub = "00000000-0000-0000-0000-00000000000";
      if (
        url.pathname.endsWith("/invite") &&
        req.headers.authorization === "Bearer fixture-only" &&
        /^[45]@example\.invalid$/.test(data.email)
      )
        return res.end(JSON.stringify({ id: sub + data.email[0] }));
      const token = (id, aal) => sign(id, aal);
      for (const id of [1, 2, 3]) {
        if (data.email === id + "@example.invalid")
          return res.end(JSON.stringify({ access_token: token(id, "aal1") }));
        for (const aal of ["aal1", "aal2"]) {
          if (req.headers.authorization !== "Bearer " + token(id, aal))
            continue;
          if (url.pathname.endsWith("/user"))
            return res.end(
              JSON.stringify({
                id: sub + id,
                factors: [
                  { id: factor, status: "verified", factor_type: "totp" },
                ],
              }),
            );
          if (url.pathname.endsWith("/challenge"))
            return res.end('{"id":"fixture"}');
          if (url.pathname.endsWith("/verify") && data.code === "123456")
            return res.end(JSON.stringify({ access_token: token(id, "aal2") }));
        }
      }
      res.writeHead(401);
      return res.end();
    }
  }
  if (
    url.pathname === "/rest/v1/rpc/policy_detail" &&
    req.headers.apikey === "sb_publishable_local_test" &&
    !req.headers.cookie
  ) {
    let body = "";
    for await (const chunk of req) body += chunk;
    const slug = JSON.parse(body).policy_slug;
    res.setHeader("Content-Type", "application/json");
    const detail = mockDetail(slug);
    if (detail) return res.end(JSON.stringify(detail));
    if (process.env.PT_LOCAL === "1") {
      const response = await fetch(api + "/rpc/policy_detail", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body,
      });
      res.statusCode = response.status;
      return res.end(await response.text());
    }
    return res.end("null");
  }
  const params = url.searchParams;
  if (
    url.pathname === "/rest/v1/jurisdictions" &&
    params.get("select") === "code,name" &&
    req.headers.apikey === "sb_publishable_local_test" &&
    !req.headers.cookie
  ) {
    res.setHeader("content-type", "application/json");
    if (process.argv.includes("--error")) {
      res.writeHead(403);
      return res.end("{}");
    }
    const names = new Map(
      policies.map((p) => [p.jurisdiction_code, p.jurisdiction_name]),
    );
    names.set("EA", "Euro area");
    names.set("HK", "Hong Kong SAR");
    names.set("SG", "Singapore");
    names.set("US", "United States");
    names.set("TH", "Thailand");
    names.set("JP", "Japan");
    names.set("ID", "Indonesia");
    names.set("BR", "Brazil");
    if (process.env.PT_LOCAL === "1") {
      const response = await fetch(api + "/jurisdiction_map?select=code,name");
      for (const p of await response.json()) names.set(p.code, p.name);
    }
    return res.end(
      JSON.stringify([...names].map(([code, name]) => ({ code, name }))),
    );
  }
  if (
    url.pathname === "/rest/v1/jurisdiction_map" &&
    params.get("select") ===
      "code,name,region,subregion,headline,stance,last_reviewed_on,policy_count,policy_slug,policy_title,map_ids,lng,lat,show_marker" &&
    params.get("order") === "code.asc" &&
    params.get("limit") === "200" &&
    req.headers.apikey === "sb_publishable_local_test" &&
    !req.headers.cookie
  ) {
    res.setHeader("Content-Type", "application/json");
    if (process.argv.includes("--error")) {
      res.writeHead(403);
      return res.end("{}");
    }
    if (process.env.PT_LOCAL !== "1") return res.end("[]");
    const result = await fetch(api + "/jurisdiction_map" + url.search);
    res.statusCode = result.status;
    if (!result.ok) return res.end("{}");
    const rows = await result.json();
    for (const row of rows)
      row.policy_count += policies.filter(
        (p) => p.jurisdiction_code === row.code,
      ).length;
    return res.end(JSON.stringify(rows));
  }
  const directory = params
    .get("select")
    ?.startsWith(
      "id,slug,title,short_title,jurisdiction_code,jurisdiction_name,status,instrument_type,lead_authority,topics,announced_on,effective_on,last_development_on,next_milestone,next_milestone_on,",
    );
  if (
    url.pathname !== "/rest/v1/policy_overview" ||
    (!directory &&
      params.get("select") !== "slug,title,jurisdiction_name,status") ||
    params.get("order") !== "slug.asc" ||
    params.get("limit") !== (directory ? "200" : "8") ||
    req.headers.apikey !== "sb_publishable_local_test" ||
    req.headers.cookie
  ) {
    res.writeHead(400);
    return res.end("Invalid public query");
  }
  res.setHeader("Content-Type", "application/json");
  if (process.argv.includes("--error")) {
    res.writeHead(403);
    return res.end(JSON.stringify({ message: "fixture-private-detail" }));
  }
  const mockRows = policies.map((p, index) => {
    const d = mockDetail(p.slug);
    const citations = d.sources.filter((s) =>
      /^https?:\/\/[^@/\s]+(?:\/|$)/.test(s.url),
    );
    const first = citations
      .filter((s) => s.publication_period ?? s.published_on)
      .sort((a, b) => (a.publication_period ?? a.published_on).localeCompare(b.publication_period ?? b.published_on))[0];
    const original =
      citations.find((s) => /\.pdf\b/i.test(s.url)) ?? citations[0];
    return {
      id: 1000 + index,
      ...p,
      summary: d.summary,
      key_provisions: d.key_provisions,
      public_developments: d.developments,
      publication_period:
        first?.publication_period ?? first?.published_on ?? null,
      citation_url: original?.url,
      citation_title: original?.title,
    };
  });
  if (process.env.PT_LOCAL === "1") {
    if (directory) reads++;
    const result = await fetch(api + "/policy_overview" + url.search);
    if (directory && result.ok) {
      const after = (params.get("slug") ?? "").replace(/^gt\./, "");
      const records = [
        ...mockRows.filter((p) => p.slug > after),
        ...(await result.json()),
      ];
      records.sort((a, b) => (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0));
      return res.end(JSON.stringify(records.slice(0, 200)));
    }
    res.statusCode = result.status;
    return res.end(await result.text());
  }
  res.end(JSON.stringify(directory ? mockRows : []));
}).listen(Number(process.argv[2]), "127.0.0.1");
