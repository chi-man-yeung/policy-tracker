import { access, identity } from "./auth";
import { tables, fields, type Table } from "./model";
import { Login, Change, Imports, RecordForm } from "./controls";
import Link from "next/link";
import "./style.css";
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
    (await access(async (db, admin) => {
      const queue = t
        ? []
        : (
            await db.query(
              `select 'policies' as kind,id,title from policies where not is_published union all select 'developments',id,title from developments where review_status!='published' union all select 'jurisdiction_profiles',jp.jurisdiction_id,coalesce(jp.headline,j.name) from jurisdiction_profiles jp join jurisdictions j on jp.jurisdiction_id=j.id where not jp.is_published union all select 'jurisdictions',id,name from jurisdictions where not is_published union all select 'topics',id,name from topics where not is_published union all select 'authorities',id,name from authorities where not is_published order by id desc limit 50`,
            )
          ).rows;
      const batches = t
        ? []
        : (
            await db.query(
              "select id,changed_at,changed_by,row_id,new_data->>'filename' as filename,new_data->>'count' as count from audit_log where table_name='document_import' and action='IMPORT' order by id desc limit 50",
            )
          ).rows;
      const history =
        !t && batch && /^\d{1,18}$/.test(batch)
          ? (
              await db.query(
                "select new_data->'imported' as records from audit_log where id=$1 and table_name='document_import' and action='IMPORT'",
                [batch],
              )
            ).rows[0]?.records
          : [];
      const audit =
        !t && admin
          ? (
              await db.query(
                "select changed_at,changed_by,table_name,row_id,action from audit_log order by id desc limit 100",
              )
            ).rows
          : [];
      const pk = t === "jurisdiction_profiles" ? "jurisdiction_id" : "id";
      const live =
        t === "developments"
          ? "review_status='published'"
          : t !== "sources"
            ? "is_published"
            : "false";
      const options = t
        ? Object.fromEntries(
            (
              await db.query(
                "select a.attname,array_agg(e.enumlabel::text order by e.enumsortorder) as choices from pg_attribute a join pg_enum e on e.enumtypid=a.atttypid where a.attrelid=$1::regclass group by a.attname",
                [t],
              )
            ).rows.map((r) => [r.attname, r.choices]),
          )
        : {};
      const rows = t
        ? (
            await db.query(
              `select xmin::text as revision,${pk} as record_id,${live} as live,${fields[t].split(" ").map((k) => (k.endsWith("_on") ? k + "::text" : k))} from ${t} where ($2::bigint is null or ${pk}=$2) order by ${pk} desc limit 51 offset $1`,
              [selected ? 0 : offset, selected],
            )
          ).rows
        : [];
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
              {!selected && <RecordForm table={t} options={options} />}
              {rows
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
              <Imports />
              <h2>Import history</h2>
              {batches.map((b) => (
                <details key={b.id} open={batch === b.id}>
                  <summary>
                    {b.filename} · {b.count} drafts ·{" "}
                    {b.changed_at.toISOString().slice(0, 16).replace("T", " ")}{" "}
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
                      {a.changed_at.toISOString()} · {a.action} {a.table_name} #
                      {a.row_id} · {a.changed_by}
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
