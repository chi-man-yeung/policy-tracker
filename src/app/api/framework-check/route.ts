import { timingSafeEqual } from "node:crypto";
import { publicDatabase } from "@/lib/supabase/public";
import { assessments } from "@/lib/framework-read";
import { review } from "@/lib/framework-monitor";
export const maxDuration = 300;
export async function GET(request: Request) {
  const {
    CRON_SECRET: token,
    OPENAI_API_KEY: key,
    FRAMEWORK_QUEUE_SECRET: secret,
  } = process.env;
  const header = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from("Bearer " + token);
  if (
    !token ||
    token.length < 32 ||
    header.length !== expected.length ||
    !timingSafeEqual(header, expected)
  )
    return new Response(null, { status: 401 });
  if (!key || !secret || secret.length < 32)
    return new Response(null, { status: 503 });
  const rows = await assessments();
  if (!rows || rows.length > 26) return new Response(null, { status: 503 });
  if (!rows.length) return Response.json({ checked: 0 });
  const db = publicDatabase();
  const claim = await db.rpc("framework_suggest", {
    secret,
    base_id: null,
    candidate: null,
  });
  if (claim.error) return new Response(null, { status: 503 });
  if (!claim.data) return Response.json({ skipped: true });
  let failed = 0,
    queued = 0;
  const pending = [...rows];
  await Promise.all(
    Array.from({ length: 6 }, async () => {
      for (let row = pending.shift(); row; row = pending.shift()) {
        try {
          const candidate = await review(row, key);
          if (!candidate) continue;
          const { error, data } = await db.rpc("framework_suggest", {
            secret,
            base_id: row.id,
            candidate,
          });
          if (error) throw Error("Queue failed");
          if (data) queued++;
        } catch {
          failed++;
        }
      }
    }),
  );
  return Response.json(
    { checked: rows.length - failed, failed, queued },
    { status: failed ? 502 : 200 },
  );
}
