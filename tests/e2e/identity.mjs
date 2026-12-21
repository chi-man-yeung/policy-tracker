import assert from "node:assert/strict";
import { sign, subject, api } from "./jwt.mjs";
async function probe(label, token, op, payload, status) {
  const response = await fetch(api + "/rpc/editor_desk", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(token ? { authorization: "Bearer " + token } : {}),
    },
    body: JSON.stringify({ op, payload }),
  });
  const body = await response.text();
  assert.equal(
    response.status,
    status,
    label + " " + response.status + " " + body.slice(0, 200),
  );
  console.log(label, status);
  return status === 200 ? JSON.parse(body) : null;
}
const attempt = {
  table: "topics",
  actor: subject(3),
  sub: subject(3),
  aal: "aal2",
  data: { name: "[SAMPLE] Denied", slug: "denied" },
};
await probe("anonymous", null, "save", attempt, 401);
await probe("AAL2 non-editor with forged actor", sign(1), "save", attempt, 403);
await probe(
  "AAL1 editor with forged claims",
  sign(2, "aal1"),
  "save",
  attempt,
  403,
);
await probe(
  "AAL2 without TOTP",
  sign(2, "aal2", "phone"),
  "save",
  attempt,
  403,
);
await probe(
  "editor attempting invitation",
  sign(2),
  "invite",
  { invited: subject(1) },
  403,
);
const forged = sign(2).split(".");
forged[2] = sign(1).split(".")[2];
await probe("substituted JWT subject", forged.join("."), "save", attempt, 401);
await probe("AAL2 editor", sign(2), "save", attempt, 200);
const { audit } = await probe("admin audit", sign(3), "dashboard", {}, 200);
assert.equal(
  audit.find((x) => x.table_name === "topics").changed_by,
  subject(2),
);
console.log("PASS audit uses verified subject despite forged actor");

// A failure on the second row must undo the first row, its source and its audit.
const digest = "a".repeat(64);
const before = await probe(
  "catalog before failed import",
  sign(2),
  "catalog",
  { digest },
  200,
);
const row = {
  title: "[SAMPLE] Rollback",
  jurisdiction: before.jurisdictions[0].id,
  type: "report",
  status: "proposed",
  tags: [],
  errors: [],
  r: { source_url: "https://example.invalid/rollback" },
};
const response = await fetch(api + "/rpc/editor_desk", {
  method: "POST",
  headers: {
    "content-type": "application/json",
    authorization: "Bearer " + sign(2),
  },
  body: JSON.stringify({
    op: "import",
    payload: {
      digest,
      snapshot: before.snapshot,
      filename: "fixture.csv",
      rows: [row, row],
    },
  }),
});
assert.equal(response.status, 400);
assert.match((await response.json()).message, /duplicate document/);
const after = await probe(
  "catalog after failed import",
  sign(2),
  "catalog",
  { digest },
  200,
);
assert.deepEqual(after, before);
const auditAfter = await probe(
  "audit after failed import",
  sign(3),
  "dashboard",
  {},
  200,
);
assert.deepEqual(auditAfter.audit, audit);
console.log("PASS all-or-nothing rollback");

// Exercise the raw RPC so the server action cannot mask empty string behavior.
const topic = async () => {
  const { rows } = await probe(
    "read draft",
    sign(2),
    "list",
    { table: "topics" },
    200,
  );
  return rows.find((r) => r.slug === "denied");
};
const edit = (r, data) => ({
  table: "topics",
  id: r.record_id,
  revision: r.revision,
  data,
});
const initial = await topic();
await probe(
  "set description",
  sign(2),
  "save",
  edit(initial, { description: "[SAMPLE] Optional" }),
  200,
);
const populated = await topic();
assert.equal(populated.description, "[SAMPLE] Optional");
await probe(
  "clear optional field",
  sign(2),
  "save",
  edit(populated, { description: "" }),
  200,
);
const cleared = await topic();
assert.equal(cleared.description, null);
await probe(
  "empty required name",
  sign(2),
  "save",
  edit(cleared, { name: "" }),
  400,
);
await probe(
  "stale revision",
  sign(2),
  "save",
  edit(populated, { name: "[SAMPLE] Stale" }),
  400,
);
await probe(
  "publish local reference",
  sign(2),
  "publish",
  edit(cleared, {}),
  200,
);
const live = await topic();
assert.equal(live.live, true);
await probe(
  "save blocked while published",
  sign(2),
  "save",
  edit(live, { name: "[SAMPLE] Invalid" }),
  400,
);
await probe(
  "withdraw local reference",
  sign(2),
  "withdraw",
  edit(live, {}),
  200,
);
const withdrawn = await topic();
assert.equal(withdrawn.live, false);
assert.equal(withdrawn.name, initial.name);
await probe(
  "save after withdrawal",
  sign(2),
  "save",
  edit(withdrawn, { name: "[SAMPLE] Revised" }),
  200,
);
for (const token of [null, sign(1), sign(2), sign(3)]) {
  const res = await fetch(api + "/rpc/policy_detail", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(token ? { authorization: "Bearer " + token } : {}),
    },
    body: JSON.stringify({ policy_slug: "missing" }),
  });
  assert.equal(res.status, token ? 403 : 200);
}
console.log("PASS only anonymous readers may call policy_detail");

for (const [token, status] of [
  [null, 401],
  [sign(1), 403],
  [sign(2), 403],
  [sign(3, "aal1"), 403],
  [sign(3, "aal2", "phone"), 403],
  [sign(3), 200],
]) {
  for (const op of ["preview", "publish", "withdraw"]) {
    const r = await fetch(api + "/rpc/verified_release", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(token ? { authorization: "Bearer " + token } : {}),
      },
      body: JSON.stringify({ op, payload: {} }),
    });
    assert.equal(
      r.status,
      status === 200 && op !== "preview" ? 400 : status,
      op,
    );
    if (r.ok) assert.equal((await r.json()).selected, 293);
  }
}
console.log("PASS release requires admin TOTP and explicit confirmation");
