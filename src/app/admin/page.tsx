import { FrameworkQueue } from "./framework-queue";
import { access, identity } from "./auth";
import { tables, type Table } from "./model";
import { Release } from "./release";
import { Login, Change, Imports, RecordForm } from "./controls";
import Link from "next/link";
import { siteMetadata } from "@/lib/site";
import "./style.css";

export const metadata = siteMetadata("Editorial desk");

export default async function Admin({
  searchParams,
}: {
  searchParams: Promise<{
    table?: string;
    page?: string;
    record?: string;
    batch?: string;
  }>;
}) {
  const { table, page, record, batch } = await searchParams;
  const selected = record && /^\d{1,18}$/.test(record) ? record : null;
  const t = tables.includes(table as Table) ? (table as Table) : undefined;
  const offset =
    Math.min(100000, Math.max(0, Number.parseInt(page || "0") || 0)) * 50;
  const u = await identity().catch(() => undefined);
  const member =
    u && (await access(async () => true, false).catch(() => false));
  const content =
    u?.verified &&
    member &&
    (await access(async (desk, admin) => {
      type Row = Record<string, string>;
      type Dashboard = {
        queue: Row[];
        batches: Row[];
        audit: Row[];
        history: { id: string; line: number; title: string; raw: Row }[];
      };
      const { queue, batches, audit, history } = t
        ? { queue: [], batches: [], audit: [], history: [] }
        : await desk<Dashboard>("dashboard", {
            batch: batch && /^\d{1,18}$/.test(batch) ? batch : null,
          });
      const { rows, options } = t
        ? await desk<{
            rows: (Row & {
              record_id: string;
              revision: string;
              live: boolean;
            })[];
            options: Record<string, string[]>;
          }>("list", { table: t, offset: selected ? 0 : offset, id: selected })
        : { rows: [], options: {} };
      return (
        <>
          <nav>
            <Link href="/admin">Dashboard</Link>
            {tables.map((k) => (
              <Link key={k} href={"?table=" + k}>
                {k.replaceAll("_", " ")}
              </Link>
            ))}
          </nav>
          {t ? (
            <section key={t + offset}>
              <h2>{t.replaceAll("_", " ")}</h2>
              {t === "sources" && (
                <p>
                  Primary source links inherit publication from their policy or
                  development. Saving or deleting a source can change public
                  pages immediately. Check the title, URL and publication date
                  before saving.
                </p>
              )}
              {t === "sources" && !options.publication_date_precision && (
                <p>
                  Source editing requires migration 0014 to protect partial
                  dates.
                </p>
              )}
              {!selected &&
                (t !== "sources" || options.publication_date_precision) && (
                  <RecordForm table={t} options={options} />
                )}
              {(t === "sources" && !options.publication_date_precision
                ? []
                : rows
              )
                .slice(0, 50)
                .map(({ record_id, live, revision, ...data }) => (
                  <details
                    open={!!selected}
                    key={record_id + JSON.stringify(data) + live}
                  >
                    <summary>
                      #{record_id}{" "}
                      {data.title || data.name || data.headline || data.url}{" "}
                      {live && " · Published"}
                    </summary>
                    <RecordForm
                      table={t}
                      id={record_id}
                      options={options}
                      revision={revision}
                      live={live}
                      data={data}
                    />
                  </details>
                ))}
              {offset > 0 && (
                <Link href={`?table=${t}&page=${offset / 50 - 1}`}>
                  Previous{" "}
                </Link>
              )}
              {rows.length > 50 && (
                <Link href={`?table=${t}&page=${offset / 50 + 1}`}>Next</Link>
              )}
            </section>
          ) : (
            <>
              <h2>Review queue</h2>
              {!queue.length && <p>No drafts awaiting review.</p>}
              {tables.map((kind) => {
                const items = queue.filter((r) => r.kind === kind);
                return items.length ? (
                  <details key={kind}>
                    <summary>
                      {kind.replaceAll("_", " ")} · {items.length}
                    </summary>
                    {items.map((r) => (
                      <p key={r.id}>
                        <Link href={"?table=" + kind + "&record=" + r.id}>
                          #{r.id} {r.title}
                        </Link>
                      </p>
                    ))}
                  </details>
                ) : null;
              })}
              {admin && <FrameworkQueue desk={desk} />}
              {admin && batches.some((b) => b.id === "1259") && <Release />}
              <Imports />
              <h2>Import history</h2>
              {batches.map((b) => (
                <details key={b.id} open={batch === b.id}>
                  <summary>
                    {b.filename} · {b.count} drafts ·{" "}
                    {new Date(b.changed_at)
                      .toISOString()
                      .slice(0, 16)
                      .replace("T", " ")}{" "}
                    UTC
                  </summary>
                  <p>
                    Importer {b.changed_by} · SHA-256 {b.row_id}
                  </p>
                  {batch === b.id ? (
                    history?.map(
                      (r: {
                        id: string;
                        line: number;
                        title: string;
                        raw: Record<string, string>;
                      }) => (
                        <details key={r.id}>
                          <summary>
                            Row {r.line} · {r.title}
                          </summary>
                          <Link href={"?table=policies&record=" + r.id}>
                            Policy #{r.id}
                          </Link>
                          <pre>{JSON.stringify(r.raw, null, 2)}</pre>
                        </details>
                      ),
                    )
                  ) : (
                    <Link href={"?batch=" + b.id}>Review original rows</Link>
                  )}
                  <Change op="undo" id={b.id} label="Undo untouched drafts" />
                </details>
              ))}
              {admin && (
                <>
                  <h2>Invite editor</h2>
                  <Change op="invite" label="Send invitation" />
                  <h2>Recent activity</h2>
                  {audit.map((a, i) => (
                    <p key={i}>
                      {new Date(a.changed_at).toISOString()} · {a.action}{" "}
                      {a.table_name} #{a.row_id} · {a.changed_by}
                    </p>
                  ))}
                </>
              )}
            </>
          )}
        </>
      );
    }).catch(() => null));
  return (
    <main id="content" className="wrap desk">
      <h1>Editorial desk</h1>
      <Login
        key={String(u?.verified)}
        signed={!!u}
        member={!!member}
        factor={!!u?.factor}
        verified={!!content}
      />
      {content}
    </main>
  );
}
