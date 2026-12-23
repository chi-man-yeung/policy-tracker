"use client";
import { useState } from "react";
import land from "./land.json";
import { definitions, type Assessment } from "@/lib/frameworks";
import { placeUrl } from "@/lib/places";
const ids: Record<string, string> = {
  HK: "344",
  SG: "702",
  JP: "392",
  UK: "826",
  US: "840",
  CH: "756",
  KR: "410",
  AE: "784",
  TH: "764",
  MY: "458",
  ID: "360",
  PH: "608",
  VN: "704",
  IN: "356",
  CN: "156",
  TW: "158",
  CA: "124",
  AU: "036",
  BR: "076",
  ZA: "710",
  NG: "566",
  EU: "040 056 100 191 196 203 208 233 246 250 276 300 348 372 380 428 440 442 470 528 616 620 642 703 705 724 752",
};
const pendingIds: Record<string, string> = { TH: "764", ID: "360", BR: "076" };
const points: Record<string, [number, number]> = {
  HK: [882.51, 203.04],
  SG: [851.46, 265.95],
  "US-NY": [318, 148],
};
export function Interactive({
  rows,
  names,
}: {
  rows: Assessment[];
  names: Record<string, string>;
}) {
  const [selected, setSelected] = useState<Assessment | null>(null);
  const [held, setHeld] = useState<string | null>(null);
  const show = (row: Assessment) => {
    setHeld(null);
    setSelected(row);
  };
  const showHeld = (code: string) => {
    setSelected(null);
    setHeld(code);
  };
  const lookup = new Map(
    rows.flatMap((r) =>
      (ids[r.code]?.split(" ") ?? []).map((id) => [id, r] as const),
    ),
  );
  const pending = new Map(
    Object.entries(pendingIds)
      .filter(([code]) => !rows.some((r) => r.code === code))
      .map(([code, id]) => [id, code]),
  );
  return (
    <>
      <div className="framework-map">
        <div className="atlas">
          <svg
            viewBox="0 0 1080 540"
            role="group"
            aria-label="Framework status world map"
          >
            {Object.entries(land).map(([id, path]) => {
              const row = lookup.get(id);
              return row ? (
                <a
                  key={id}
                  href={placeUrl(row.code)}
                  aria-label={names[row.code] ?? row.code}
                  onMouseEnter={() => show(row)}
                  onFocus={() => show(row)}
                  onClick={(e) => {
                    if (window.matchMedia("(pointer: coarse)").matches) {
                      e.preventDefault();
                      show(row);
                    }
                  }}
                >
                  <path className={"status-" + row.status} d={path} />
                </a>
              ) : pending.has(id) ? (
                <a
                  key={id}
                  href={placeUrl(pending.get(id)!)}
                  aria-label={
                    (names[pending.get(id)!] ?? pending.get(id)!) +
                    " — assessment pending verification"
                  }
                  onMouseEnter={() => showHeld(pending.get(id)!)}
                  onFocus={() => showHeld(pending.get(id)!)}
                  onClick={(event) => {
                    if (window.matchMedia("(pointer: coarse)").matches) {
                      event.preventDefault();
                      showHeld(pending.get(id)!);
                    }
                  }}
                >
                  <path className="status-pending" d={path} />
                </a>
              ) : (
                <path key={id} className="status-uncovered" d={path} />
              );
            })}
            {rows
              .filter((r) => points[r.code])
              .map((r) => (
                <a
                  href={placeUrl(r.code)}
                  key={r.code}
                  aria-label={names[r.code] ?? r.code}
                  onMouseEnter={() => show(r)}
                  onFocus={() => show(r)}
                  onClick={(e) => {
                    if (window.matchMedia("(pointer: coarse)").matches) {
                      e.preventDefault();
                      show(r);
                    }
                  }}
                >
                  <circle
                    className={"status-" + r.status}
                    cx={points[r.code][0]}
                    cy={points[r.code][1]}
                    r="9"
                  />
                </a>
              ))}
          </svg>
        </div>
        <aside aria-live="polite">
          {selected ? (
            <>
              <h2>{names[selected.code] ?? selected.code}</h2>
              <strong>{definitions[selected.status][0]}</strong>
              <p>{selected.summary}</p>
              <p>
                {selected.instruments} · {selected.regulator} ·{" "}
                {selected.effective}
              </p>
              <p>{selected.development}</p>
              <a href={placeUrl(selected.code)}>View jurisdiction →</a>
            </>
          ) : held ? (
            <>
              <h2>{names[held] ?? held}</h2>
              <strong>Assessment pending verification</strong>
              <p>
                Research is awaiting verification. No framework status has been
                confirmed.
              </p>
              <a href={placeUrl(held)}>View jurisdiction →</a>
            </>
          ) : (
            <p>
              Hover or focus a covered jurisdiction to see its framework
              summary. Select it to open the jurisdiction page.
            </p>
          )}
        </aside>
      </div>
      <h2>Map legend</h2>
      <div className="framework-legend">
        <div>
          <span className="swatch status-pending" />
          <strong>Assessment pending verification</strong>
          <p>
            Research is awaiting verification. No framework status has been
            confirmed.
          </p>
        </div>
        {Object.entries(definitions).map(([key, [name, meaning]]) => (
          <div key={key}>
            <span className={"swatch status-" + key} />
            <strong>{name}</strong>
            <p>{meaning}</p>
          </div>
        ))}
      </div>
    </>
  );
}
