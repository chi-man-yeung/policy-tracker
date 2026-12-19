import { createServer } from "node:http";
createServer((req, res) => {
  const url = new URL(req.url, "http://localhost");
  if (url.pathname === "/ready") return res.end("ready");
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
  res.end("[]");
}).listen(Number(process.argv[2]), "127.0.0.1");
