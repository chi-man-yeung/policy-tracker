import { revalidatePath, updateTag } from "next/cache";
import { access, type Desk } from "./auth";
import { definitions, fields, type Proposal } from "@/lib/frameworks";
type Entry = {
  id: number;
  revision: number;
  name: string;
  code: string;
  ready: boolean;
  proposal: Proposal;
  previous: Proposal | null;
  warning: string;
  state: string;
  origin: string;
};
async function decide(form: FormData) {
  "use server";
  const op = String(form.get("op"));
  if (!["verify", "publish", "revise", "reject"].includes(op))
    throw Error("Invalid decision");
  const id = Number(form.get("id")),
    revision = Number(form.get("revision"));
  if (!Number.isSafeInteger(id) || !Number.isSafeInteger(revision))
    throw Error("Invalid revision");
  await access(async (desk, admin) => {
    if (!admin) throw Error("Denied");
    await desk("framework:" + op, {
      id,
      revision,
      checked: form.get("checked"),
      proposal:
        op === "verify"
          ? {
              ...Object.fromEntries(
                Object.keys(fields).map((k) => [k, String(form.get(k)).trim()]),
              ),
              status: form.get("status"),
              sources: String(form.get("sources")).trim().split(/\s+/),
            }
          : undefined,
    });
  });
  revalidatePath("/admin");
  if (op === "publish") {
    revalidatePath("/jurisdictions");
    updateTag("public-policies");
  }
}
function Evidence({ item }: { item: Proposal }) {
  return (
    <>
      <p>{definitions[item.status][0]}</p>
      {Object.entries(fields).map(([key, label]) => (
        <p key={key}>
          <b>{label}</b> {item[key as keyof typeof fields]}
        </p>
      ))}
      {item.sources.map((url, i) => (
        <p key={i}>
          <a rel="noreferrer" href={url}>
            {url}
          </a>
        </p>
      ))}
    </>
  );
}
export async function FrameworkQueue({ desk }: { desk: Desk }) {
  const rows = await desk<Entry[]>("framework:list").catch(() => null);
  if (!rows) return <p>Framework review unavailable.</p>;
  return (
    <section>
      <h2>Framework review</h2>
      <p>
        {rows.filter((r) => r.state !== "published").length} pending. Verify
        against primary sources before a separate publication decision.
      </p>
      {rows.map(
        ({
          id,
          revision,
          code,
          name,
          origin,
          state,
          ready,
          proposal: p,
          previous,
          warning,
        }) => (
          <details key={id + "-" + revision}>
            <summary>
              {name} ({code}) · {state} · {origin}
            </summary>
            {!ready && (
              <p>Publish the jurisdiction before publishing this assessment.</p>
            )}
            {warning && (
              <p>
                <strong>Research warning</strong> {warning}
              </p>
            )}
            {previous && (
              <>
                <h3>Previous assessment</h3>
                <Evidence item={previous} />
              </>
            )}
            <h3>
              {state === "published"
                ? "Published assessment"
                : "Proposed assessment"}
            </h3>
            <Evidence item={p} />
            <form action={decide}>
              <input type="hidden" name="id" value={id} />
              <input type="hidden" name="revision" value={revision} />
              {state === "published" ? (
                <button name="op" value="revise">
                  Draft revision
                </button>
              ) : (
                <>
                  {state === "verified" && (
                    <button disabled={!ready} name="op" value="publish">
                      Publish verified assessment for {code}
                    </button>
                  )}
                  <button name="op" value="reject">
                    Reject proposal
                  </button>
                </>
              )}
            </form>
            {state !== "published" && (
              <details open={state === "unverified"}>
                <summary>Edit and verify</summary>
                <form action={decide}>
                  <input type="hidden" name="id" value={id} />
                  <input type="hidden" name="revision" value={revision} />
                  <label>
                    Status
                    <select name="status" defaultValue={p.status}>
                      {Object.entries(definitions)
                        .filter(([k]) => k !== "uncovered")
                        .map(([k, [label]]) => (
                          <option key={k} value={k}>
                            {label}
                          </option>
                        ))}
                    </select>
                  </label>
                  {Object.entries(fields).map(([key, label]) => (
                    <label key={key}>
                      {label}
                      <textarea
                        required
                        name={key}
                        maxLength={3000}
                        rows={key === "summary" ? 8 : 2}
                        defaultValue={p[key as keyof typeof fields]}
                      />
                    </label>
                  ))}
                  <label>
                    Primary source URLs, one per line
                    <textarea
                      required
                      name="sources"
                      defaultValue={p.sources.join("\n")}
                    />
                  </label>
                  <label>
                    <input
                      type="checkbox"
                      required
                      name="checked"
                      value="yes"
                    />
                    I checked every claim against primary sources and resolved
                    all warnings.
                  </label>
                  <button name="op" value="verify">
                    Save as verified draft
                  </button>
                </form>
              </details>
            )}
          </details>
        ),
      )}
    </section>
  );
}
