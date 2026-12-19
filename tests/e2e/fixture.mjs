import { createServer } from "node:http";
import pg from "pg";
const pool = new pg.Pool({
  host: "127.0.0.1",
  password: process.env.PT_PASSWORD,
  port: Number(process.env.PT_PORT),
  user: "postgres",
  database: "postgres",
});
let reads = 0;
createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  if (url.pathname === "/ready") return res.end("ready");
  if (process.env.PT_LOCAL === "1") {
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
      const token = (id, aal) =>
        "test." +
        Buffer.from(
          JSON.stringify({
            sub: sub + id,
            aal,
            amr: [{ method: aal === "aal2" ? "totp" : "password" }],
            exp: 2000000000,
          }),
        ).toString("base64url") +
        ".test";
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
  const params = url.searchParams;
  if (
    url.pathname !== "/rest/v1/policy_overview" ||
    params.get("select") !== "slug,title,jurisdiction_name,status" ||
    params.get("order") !== "slug.asc" ||
    params.get("limit") !== "8" ||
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
  if (process.env.PT_LOCAL === "1") {
    reads++;
    const db = await pool.connect();
    try {
      await db.query("set role anon");
      const rows = await db.query(
        "select slug,title,jurisdiction_name,status from policy_overview order by slug limit 8",
      );
      return res.end(JSON.stringify(rows.rows));
    } finally {
      db.release();
    }
  }
  res.end("[]");
}).listen(Number(process.argv[2]), "127.0.0.1");
