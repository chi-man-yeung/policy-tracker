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
  CA: "124",
  AU: "036",
  BR: "076",
  ZA: "710",
  NG: "566",
  EU: "040 056 100 191 196 203 208 233 246 250 276 300 348 372 380 428 440 442 470 528 616 620 642 703 705 724 752",
};
// Status-only baseline approved for the visual release. Published assessments take precedence.
const baseline: Record<string, Assessment["status"]> = {
  TH: "developing",
  ID: "developing",
  BR: "active",
};
type Marker = Pick<Assessment, "code" | "status"> &
  Partial<
    Pick<
      Assessment,
      "summary" | "instruments" | "regulator" | "effective" | "development"
    >
  >;

function paragraphs(text: string) {
  const sentences = Array.from(
    new Intl.Segmenter("en", { granularity: "sentence" }).segment(text),
    (item) => item.segment.trim(),
  ).filter(Boolean);
  const groups: string[] = [];
  for (let i = 0; i < sentences.length; i += 2)
    groups.push(sentences.slice(i, i + 2).join(" "));
  return groups;
}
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
  const [selected, setSelected] = useState<Marker | null>(null);
  const show = (row: Marker) => {
    setSelected(row);
  };
  const markers: Marker[] = [
    ...rows,
    ...Object.entries(baseline)
      .filter(([code]) => names[code] && !rows.some((row) => row.code === code))
      .map(([code, status]) => ({ code, status })),
  ];
  const lookup = new Map(
    markers.flatMap((r) =>
      (ids[r.code]?.split(" ") ?? []).map((id) => [id, r] as const),
    ),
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
            {Object.entries(land)
              .filter(([id]) => !lookup.has(id))
              .map(([id, path]) => (
                <path key={id} className="status-uncovered" d={path} />
              ))}
            {markers.map((row) => {
              const path = Object.entries(land)
                .filter(([id]) => lookup.get(id)?.code === row.code)
                .map(([, shape]) => shape)
                .join(" ");
              return path ? (
                <a
                  key={row.code}
                  href={placeUrl(row.code)}
                  aria-label={names[row.code] ?? row.code}
                  onMouseEnter={() => show(row)}
                  onFocus={() => show(row)}
                  onClick={(event) => {
                    if (
                      event.detail > 0 &&
                      window.matchMedia("(pointer: coarse)").matches
                    ) {
                      event.preventDefault();
                      show(row);
                    }
                  }}
                >
                  <path className={"status-" + row.status} d={path} />
                </a>
              ) : null;
            })}
            {markers
              .filter((r) => points[r.code])
              .map((r) => (
                <a
                  href={placeUrl(r.code)}
                  key={r.code}
                  aria-label={names[r.code] ?? r.code}
                  onMouseEnter={() => show(r)}
                  onFocus={() => show(r)}
                  onClick={(event) => {
                    if (
                      event.detail > 0 &&
                      window.matchMedia("(pointer: coarse)").matches
                    ) {
                      event.preventDefault();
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
              <span className="framework-status">
                {definitions[selected.status][0]}
              </span>
              {selected.summary ? (
                <div className="framework-summary">
                  <h3>Framework overview</h3>
                  {paragraphs(selected.summary).map((part, index) => (
                    <p key={index}>{part}</p>
                  ))}
                </div>
              ) : (
                <p>No published framework summary available.</p>
              )}
              {(
                [
                  ["Instruments", selected.instruments],
                  ["Regulator", selected.regulator],
                  ["Effective date or stage", selected.effective],
                  ["Latest development", selected.development],
                ] as const
              ).some(([, value]) => value?.trim()) && (
                <dl className="framework-facts">
                  {(
                    [
                      ["Instruments", selected.instruments],
                      ["Regulator", selected.regulator],
                      ["Effective date or stage", selected.effective],
                      ["Latest development", selected.development],
                    ] as const
                  )
                    .filter(([, value]) => value?.trim())
                    .map(([label, value]) => (
                      <div key={label}>
                        <dt>{label}</dt>
                        <dd>{value}</dd>
                      </div>
                    ))}
                </dl>
              )}
              <a className="framework-link" href={placeUrl(selected.code)}>
                View jurisdiction →
              </a>
            </>
          ) : (
            <p>
              Hover or focus a covered jurisdiction to see its framework
              summary.
            </p>
          )}
        </aside>
        <div className="framework-key">
          <h2>Map legend</h2>
          <div className="framework-legend">
            {Object.entries(definitions).map(([key, [name, meaning]]) => (
              <div key={key}>
                <span className={"swatch status-" + key} />
                <strong>{name}</strong>
                <p>{meaning}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
