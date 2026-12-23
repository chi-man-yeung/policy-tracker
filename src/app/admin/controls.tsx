"use client";
import { useActionState, useRef, useState } from "react";
import { change, session, upload } from "./actions";
import { fields, columns, type Table } from "./model";
export function Login({
  signed,
  member,
  factor,
  verified,
}: {
  signed: boolean;
  member: boolean;
  factor: boolean;
  verified: boolean;
}) {
  const [message, action, pending] = useActionState(session, "");
  return (
    <form action={action}>
      {!signed ? (
        <>
          <h2>Sign in</h2>
          <label>
            Email
            <input type="email" name="email" autoComplete="username" required />
          </label>
          <label>
            Password
            <input
              name="password"
              type="password"
              autoComplete="current-password"
              required
            />
          </label>
          <button disabled={pending} name="op" value="login">
            Sign in
          </button>
          <details>
            <summary>Accept editor invitation</summary>
            <p>
              Enter your invited email and a new password of at least 12
              characters above.
            </p>
            <label>
              Invitation code
              <input name="code" inputMode="numeric" />
            </label>
            <button name="op" value="accept">
              Accept invitation
            </button>
          </details>
        </>
      ) : (
        <>
          {!member ? (
            <p>Editorial access unavailable.</p>
          ) : (
            !verified && (
              <>
                <h2>Authenticator verification</h2>
                {!factor && (
                  <>
                    <button formNoValidate name="op" value="enroll">
                      Set up authenticator
                    </button>
                    <input
                      type="hidden"
                      name="factor"
                      value={message.split(" • Factor ")[1] || ""}
                    />
                  </>
                )}
                <label>
                  Six-digit code
                  <input
                    name="code"
                    autoComplete="one-time-code"
                    inputMode="numeric"
                    pattern="[0-9]{6}"
                    required
                  />
                </label>
                <button name="op" value="verify">
                  Verify
                </button>
              </>
            )
          )}
          <button formNoValidate name="op" value="logout">
            Sign out
          </button>
        </>
      )}
      <p role="status">{message.split(" • Factor ")[0]}</p>
    </form>
  );
}
export function Change({
  op,
  revision,
  label,
  id,
  table,
  data,
}: {
  op: string;
  revision?: string;
  label: string;
  id?: string;
  table?: Table;
  data?: string;
}) {
  const [msg, action, pending] = useActionState(change, "");
  return (
    <form action={action}>
      <input type="hidden" name="revision" value={revision || ""} />
      <input type="hidden" name="table" value={table || ""} />
      <input type="hidden" name="id" value={id || ""} />
      <input type="hidden" name="data" value={data || ""} />
      {op === "invite" && (
        <label>
          Editor email
          <input name="email" type="email" required />
        </label>
      )}
      <button disabled={pending} name="op" value={op}>
        {label}
      </button>
      <span role="status">{msg}</span>
    </form>
  );
}
export function RecordForm({
  table,
  id,
  data = {},
  live,
  options,
  revision,
}: {
  options: Record<string, string[]>;
  revision?: string;
  table: Table;
  id?: string;
  data?: Record<string, string>;
  live?: boolean;
}) {
  const values = Object.fromEntries(
    Object.entries(data).filter(([key]) =>
      fields[table].split(" ").includes(key),
    ),
  );
  if (table === "sources") {
    if (values.publication_date_precision === "month")
      values.published_on = values.published_on?.slice(0, 7);
    if (values.publication_date_precision === "year")
      values.published_on = values.published_on?.slice(0, 4);
  }
  if (id && table === "jurisdiction_profiles") delete values.jurisdiction_id;
  const [form, set] = useState<Record<string, string | null>>(values);
  const draft = JSON.stringify(form);
  const preview = Object.entries(form).map(([k, v]) => (
    <p key={k}>
      <strong>{k.replaceAll("_", " ")}</strong> {String(v ?? "—")}
    </p>
  ));
  const props = { id, table, revision };
  return (
    <article>
      {table === "policies" &&
        id &&
        Object.entries(data).some(
          ([key, value]) =>
            !fields.policies.split(" ").includes(key) && value != null,
        ) && (
          <details>
            <summary>Classification and review details</summary>
            <dl>
              {Object.entries(data)
                .filter(
                  ([key, value]) =>
                    !fields.policies.split(" ").includes(key) && value != null,
                )
                .map(([key, value]) => (
                  <div key={key}>
                    <dt>{key.replaceAll("_", " ")}</dt>
                    <dd>
                      {Array.isArray(value) ? value.join(", ") : String(value)}
                    </dd>
                  </div>
                ))}
            </dl>
          </details>
        )}
      {live && table === "policies" && (
        <p>Published — edits go live immediately.</p>
      )}
      {(!live || table === "policies") && (
        <details open={!!id}>
          <summary>{id ? "Edit fields" : "New record"}</summary>
          {fields[table]
            .split(" ")
            .filter(
              (k) =>
                !(
                  id &&
                  table === "jurisdiction_profiles" &&
                  k === "jurisdiction_id"
                ),
            )
            .map((k) => {
              const attrs = {
                name: k,
                value: String(form[k] ?? ""),
                onChange: (
                  e: React.ChangeEvent<
                    HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
                  >,
                ) => set({ ...form, [k]: e.target.value || null }),
              };
              const choices =
                (k === "publication_date_precision"
                  ? ["day", "month", "year", "unknown"]
                  : options[k]) ??
                (["show_marker", "is_primary"].includes(k)
                  ? ["true", "false"]
                  : undefined);
              return (
                <label key={k}>
                  {k.replaceAll("_", " ")}
                  {choices ? (
                    <select {...attrs}>
                      <option value="">Choose…</option>
                      {choices.map((v) => (
                        <option key={v} value={v}>
                          {v === "research_only" ? "Research only" : v}
                        </option>
                      ))}
                    </select>
                  ) : [
                      "headline",
                      "summary",
                      "key_provisions",
                      "overview",
                      "why_it_matters",
                      "approach",
                      "description",
                    ].includes(k) ? (
                    <textarea rows={4} {...attrs} />
                  ) : (
                    <input
                      {...attrs}
                      type={
                        k.endsWith("_on") && k !== "published_on"
                          ? "date"
                          : /url$|website/.test(k)
                            ? "url"
                            : "text"
                      }
                      placeholder={
                        k === "published_on"
                          ? "YYYY-MM-DD, YYYY-MM or YYYY"
                          : undefined
                      }
                      inputMode={k.endsWith("_id") ? "numeric" : undefined}
                    />
                  )}
                </label>
              );
            })}
        </details>
      )}
      <details>
        <summary>Preview</summary>
        {preview || "Invalid JSON"}
      </details>
      {(!live || table === "policies") && Object.keys(form).length > 0 && (
        <Change
          {...props}
          data={draft}
          op="save"
          label={
            live
              ? "Save published changes"
              : table === "sources"
                ? "Save source"
                : "Save draft"
          }
        />
      )}
      {id && (
        <>
          {table !== "sources" && (
            <>
              {!live && table === "developments" && (
                <Change {...props} op="review" label="Submit for review" />
              )}
              <Change
                {...props}
                op={live ? "withdraw" : "publish"}
                label={live ? "Withdraw" : "Publish saved version"}
              />
            </>
          )}
          {!live && (
            <Change {...props} op="delete" label={"Delete saved record"} />
          )}
        </>
      )}
    </article>
  );
}
export function Imports() {
  const [result, set] = useState<Awaited<ReturnType<typeof upload>>>();
  const [busy, wait] = useState(false);
  const [proof, approve] = useState("");
  const [mode, setMode] = useState("draft");
  const mapping = useRef<HTMLDetailsElement>(null);
  const headers = result?.headers ?? [];
  return (
    <section>
      <h2>Import policy documents</h2>
      <p>
        CSV or XLSX · Documents sheet · 750 KB · 500 rows. Use ISO dates and
        plain text. Create missing references explicitly in a separate tab.
      </p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          if (headers.length)
            f.set(
              "map",
              JSON.stringify(
                Object.fromEntries(columns.map((k) => [k, f.get(k)])),
              ),
            );
          f.set("proof", proof);
          wait(true);
          try {
            const next = await upload(f);
            set({
              ...next,
              headers: next.error && headers.length ? headers : next.headers,
            });
            if (next.error && mapping.current) mapping.current.open = true;
            approve(
              next.proof && !next.outcomes?.some((x) => x.errors.length)
                ? next.proof
                : "",
            );
          } catch {
            set({
              headers,
              error: "Unable to reach the import service. Run a fresh preview and try again.",
            });
            if (mapping.current) mapping.current.open = true;
            approve("");
          } finally {
            wait(false);
          }
        }}
        onChange={() => approve("")}
      >
        <label>
          Import mode
          <select
            name="mode"
            value={mode}
            disabled={busy}
            onChange={(event) => {
              setMode(event.target.value);
              set(undefined);
            }}
          >
            <option value="draft">Create new drafts</option>
            <option value="enrich">Enrich existing policies</option>
          </select>
        </label>
        {mode === "enrich" && (
          <p>
            Confirming applies the displayed classification and summaries to
            matching policies. Changes to published policies appear immediately.
          </p>
        )}
        <label>
          Research file
          <input
            name="file"
            type="file"
            accept=".xlsx,.csv"
            required
            disabled={busy}
            onChange={() => set(undefined)}
          />
        </label>
        <label>
          Optional classification JSON
          <input
            name="classifier"
            type="file"
            accept=".json"
            disabled={busy}
            onChange={() => set(undefined)}
          />
        </label>
        {headers.length > 0 && (
          <>
            <details ref={mapping} open={!result?.outcomes}>
              <summary>Column mapping</summary>
              {columns.map((k) => (
                <label key={k}>
                  {k}
                  <select
                    name={k}
                    disabled={busy}
                    defaultValue={headers.includes(k) ? k : ""}
                  >
                    <option value="">Unmapped</option>
                    {headers.map((h) => (
                      <option key={h}>{h}</option>
                    ))}
                  </select>
                </label>
              ))}
            </details>
            <label>
              Value mappings as JSON, e.g.{" "}
              {'{"document_type:Report paper":"report"}'}
              <small>
                When a separate lead authority is supplied, use{" "}
                <code>{'{"bank_jurisdiction:Bank name":"AE"}'}</code> to
                validate the provenance bank in its home jurisdiction. Leads
                must match the document jurisdiction.
              </small>
              <textarea name="aliases" defaultValue="{}" disabled={busy} />
            </label>
          </>
        )}
        {result?.error && (
          <p className="import-error" role="alert">
            {result.error}
          </p>
        )}
        <div aria-live="polite">
          {result?.count && (
            <p>
              {mode === "enrich"
                ? "Enriched " + result.count + " policies."
                : "Created " + result.count + " drafts."}
            </p>
          )}
          {result?.outcomes?.map((x) => (
            <details key={x.line}>
              <summary>
                Row {x.line} · {x.title} ·{" "}
                {x.status && <>Status {x.status} · </>}
                {[...x.errors, ...x.warnings].join(" · ") || "Ready"}
              </summary>
              <pre>{JSON.stringify(x, null, 2)}</pre>
            </details>
          ))}
        </div>
        <button disabled={busy}>
          {busy
            ? "Checking…"
            : proof
              ? mode === "enrich"
                ? "Confirm enrichment"
                : "Confirm draft import"
              : headers.length
                ? "Validate and preview"
                : "Read columns"}
        </button>
      </form>
    </section>
  );
}
