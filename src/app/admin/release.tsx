"use client";
import { useActionState } from "react";
import { release } from "./actions";

export function Release() {
  const [{ preview: p, message }, action, pending] = useActionState(
    release,
    {},
  );
  return (
    <section aria-label="Verified publication">
      <h2>Verified publication · batch 1259</h2>
      <form action={action}>
        <button type="submit" disabled={pending} name="op" value="preview">
          Preview verified batch
        </button>
        <div role="status">{pending ? "Checking batch…" : message}</div>
        {p && (
          <div>
            <h3>{p.live ? "Withdrawal" : "Publication"} preview</h3>
            <p>
              {p.selected} Verified · {p.excluded} Needs review excluded
            </p>
            {p.blocked.map((reason) => (
              <p role="alert" key={reason}>
                {reason}
              </p>
            ))}
            {p.references && (
              <>
                <p>
                  Missing publication dates among selected documents ·{" "}
                  {p.missingDates}
                </p>
                <p>
                  All selected records are stored as policies. Primary citations
                  follow their policy. Workbook types do not create separate
                  development events.
                </p>
                {["Verified", "Needs review"].map((review) => (
                  <div key={review}>
                    <h3>
                      {review === "Verified" ? "Selected" : "Excluded"} ·{" "}
                      {review}
                    </h3>
                    {Object.entries(p.breakdown[review]).map(
                      ([label, counts]) => (
                        <div key={label}>
                          <strong>{label}</strong>
                          <p>
                            {Object.entries(counts)
                              .map(([key, n]) => key + " (" + n + ")")
                              .join(" · ")}
                          </p>
                        </div>
                      ),
                    )}
                  </div>
                ))}
                <h3>
                  References to {p.live ? "return to draft" : "publish first"}
                </h3>
                {Object.entries(p.references).map(([label, items]) => (
                  <p key={label}>
                    <strong>
                      {items.length} {label}
                    </strong>{" "}
                    · {items.join(", ") || "None"}
                  </p>
                ))}
              </>
            )}
            {p.proof && !p.blocked.length && !pending && (
              <>
                <input type="hidden" name="proof" value={p.proof} />
                <button
                  type="submit"
                  name="op"
                  value={p.live ? "withdraw" : "publish"}
                >
                  {p.live
                    ? "Confirm withdrawal of 293 documents"
                    : "Confirm publication of 293 Verified documents"}
                </button>
              </>
            )}
          </div>
        )}
      </form>
    </section>
  );
}
