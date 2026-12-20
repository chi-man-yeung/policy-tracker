// Read-only. Run separately for each provisioned account from a protected runner.
import assert from "node:assert/strict";
const {
  PT_ACCESS_TOKEN,
  NEXT_PUBLIC_SUPABASE_ANON_KEY,
  PT_DRAFT_SLUG,
  PT_ACCOUNT,
} = process.env;
assert(
  PT_ACCESS_TOKEN &&
    NEXT_PUBLIC_SUPABASE_ANON_KEY &&
    PT_DRAFT_SLUG &&
    ["editor", "non-editor"].includes(PT_ACCOUNT),
);
const root = "https://aepuljaucjizxtsqkuyn.supabase.co";
const headers = {
  apikey: NEXT_PUBLIC_SUPABASE_ANON_KEY,
  Authorization: "Bearer " + PT_ACCESS_TOKEN,
};
const user = await fetch(root + "/auth/v1/user", {
  headers,
  redirect: "error",
});
assert.equal(user.status, 200);
assert.equal(
  JSON.parse(Buffer.from(PT_ACCESS_TOKEN.split(".")[1], "base64url")).role,
  "authenticated",
);
async function probe(path, status, extra = {}, body) {
  const res = await fetch(root + "/rest/v1/" + path, {
    headers: { ...headers, ...extra },
    body,
    method: body ? "POST" : "GET",
    redirect: "error",
  });
  console.log(PT_ACCOUNT, path.split("&")[0], res.status);
  assert.equal(res.status, status);
  return res;
}
for (const path of [
  "policy_overview?select=slug",
  "jurisdiction_map?select=code",
  "stablecoin_latest?select=value",
  "stablecoin_monthly?select=value",
])
  await probe(path + "&limit=1", 200);
for (const table of ["policies", "policy_overview"])
  assert.deepEqual(
    await (
      await probe(
        table + "?select=slug&slug=eq." + encodeURIComponent(PT_DRAFT_SLUG),
        200,
      )
    ).json(),
    [],
  );
for (const field of "policies.created_by developments.reviewed_by developments.raw_payload metrics.fetch_config analysis_reports.created_by stablecoin_data_points.created_by data_import_batches.status audit_log.new_data ingestion_jobs.source_text email_subscribers.email user_roles.user_id stablecoin_data_points.import_batch_id stablecoin_data_points.note automation_sources.parser_config stablecoin_regulatory_status.note".split(
  " ",
))
  await probe(field.replace(".", "?select=") + "&limit=0", 403);
for (const name of ["is_admin", "is_editor", "batch_published", "log_change"])
  await probe(
    "rpc/" + name,
    404,
    { "Content-Type": "application/json" },
    name === "batch_published" ? '{"batch_id":1}' : "{}",
  );
for (const schema of ["tracker_private", "extensions"])
  await probe("policies?select=slug", 406, { "Accept-Profile": schema });
await probe("rpc/show_limit", 404);
await probe("rpc/show_trgm", 404, { "Content-Type": "text/plain" }, "policy");
