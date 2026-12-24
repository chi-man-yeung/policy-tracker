"use client";
import { useState } from "react";
import land from "./land.json";
import {
  definitions,
  frameworkScope,
  isMajorFrameworkTrack,
  type Assessment,
} from "@/lib/frameworks";
import { dateLabel, exactDay } from "@/lib/format";
import {
  formatFrameworkOverview,
  formatStageLines,
} from "@/lib/framework-overview";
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
type Marker = Pick<Assessment, "code" | "status"> & Partial<Assessment>;
type ProfileCopy = { headline: string | null; reviewedOn: string | null };

const quickPins = [
  ["HK", "Hong Kong", 882.51, 203.04],
  ["SG", "Singapore", 851.46, 265.95],
  ["US-NY", "New York State", 318, 148],
  ["AE", "UAE federal onshore", 696, 208],
  ["AE-ADGM", "ADGM", 696, 190],
  ["AE-DIFC", "DIFC", 714, 181],
  ["AE-DUB", "Dubai ex-DIFC", 722, 199],
] as const;

function StatusSwatch({ status }: { status: keyof typeof definitions }) {
  return <span aria-hidden="true" className={"swatch status-" + status} />;
}

function FrameworkPanel({
  row,
  name,
  profile,
  hasDocuments,
}: {
  row: Marker;
  name: string;
  profile?: ProfileCopy;
  hasDocuments: boolean;
}) {
  const headline = profile?.headline?.trim();
  const { lead, items } = formatFrameworkOverview(
    headline || row.summary,
    headline && headline !== row.summary?.trim() ? row.summary : undefined,
    row.regulator,
  );
  const scope = frameworkScope(row.status, row.instruments);
  const verified = profile?.reviewedOn ?? row.verified_on ?? null;
  const facts = [
    { label: "Instruments", lines: [row.instruments?.trim()] },
    { label: "Regulator", lines: [row.regulator?.trim()] },
    {
      label: "Effective date or stage",
      lines: formatStageLines(row.effective),
    },
    { label: "Latest development", lines: formatStageLines(row.development) },
  ].filter(({ lines }) => lines.some(Boolean));

  return (
    <>
      <h2 id="framework-place">{name}</h2>
      <div className="framework-classification">
        <span className="framework-status">
          <StatusSwatch status={row.status} />
          {definitions[row.status][0]}
        </span>
        {scope && <span className="framework-scope">{scope}</span>}
      </div>
      {lead || items.length ? (
        <div className="framework-summary">
          <h3>Framework overview</h3>
          {lead && <p className="framework-lead">{lead}</p>}
          {items.length > 0 && (
            <ul className="framework-overview">
              {items.map(({ label, text }, index) => (
                <li key={index}>
                  {label && <strong>{label}: </strong>}
                  {text}
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <p>No published framework summary available.</p>
      )}
      {(facts.length > 0 || exactDay(verified)) && (
        <dl className="framework-facts">
          {facts.map(({ label, lines }) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>
                {lines.map((line, index) => (
                  <span key={index}>{line}</span>
                ))}
              </dd>
            </div>
          ))}
          {exactDay(verified) && (
            <div>
              <dt>Last verified</dt>
              <dd>
                <time dateTime={verified}>{dateLabel(verified)}</time>
              </dd>
            </div>
          )}
        </dl>
      )}
      <nav className="framework-actions" aria-label="Jurisdiction links">
        <a href={placeUrl(row.code)}>View jurisdiction →</a>
        {hasDocuments && (
          <a
            href={
              "/documents?jurisdiction=" +
              encodeURIComponent(row.code) +
              "&exact=1"
            }
          >
            Browse documents →
          </a>
        )}
        {isMajorFrameworkTrack(row.code) && (
          <a
            href={
              "/jurisdictions?compare=" +
              encodeURIComponent(row.code) +
              "#comparison"
            }
          >
            Compare major regimes →
          </a>
        )}
      </nav>
    </>
  );
}

export function Interactive({
  rows,
  names,
  profiles,
  documentPlaces,
}: {
  rows: Assessment[];
  names: Record<string, string>;
  profiles: Record<string, ProfileCopy>;
  documentPlaces: string[];
}) {
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const markers: Marker[] = [
    ...rows,
    ...Object.entries(baseline)
      .filter(([code]) => names[code] && !rows.some((row) => row.code === code))
      .map(([code, status]) => ({ code, status })),
  ];
  const selected = markers.find((row) => row.code === selectedCode);
  const published = new Map(rows.map((row) => [row.code, row]));
  const pins = quickPins.flatMap(([code, label, x, y]) => {
    const row = published.get(code);
    return row ? [{ code, label, x, y, status: row.status }] : [];
  });
  const shapeOwners = new Map(
    markers.flatMap((row) =>
      (ids[row.code]?.split(" ") ?? []).map((id) => [id, row.code] as const),
    ),
  );
  const mapControl = (code: string) => ({
    href: placeUrl(code),
    "aria-label": names[code] ?? code,
    "aria-controls": "framework-panel",
    "data-selected": selectedCode === code,
    onMouseEnter: () => setSelectedCode(code),
    onFocus: () => setSelectedCode(code),
    onClick: (event: React.MouseEvent) => {
      if (event.detail > 0 && window.matchMedia("(pointer: coarse)").matches) {
        event.preventDefault();
        setSelectedCode(code);
      }
    },
  });

  return (
    <div className="framework-map">
      <div className="framework-map-controls">
        <div className="atlas">
          <svg
            viewBox="0 0 1080 540"
            role="group"
            aria-label="Framework status world map"
          >
            {Object.entries(land)
              .filter(([id]) => !shapeOwners.has(id))
              .map(([id, path]) => (
                <path key={id} className="status-uncovered" d={path} />
              ))}
            {markers.map((row) => {
              const path = Object.entries(land)
                .filter(([id]) => shapeOwners.get(id) === row.code)
                .map(([, shape]) => shape)
                .join(" ");
              return path ? (
                <a key={row.code} {...mapControl(row.code)}>
                  <path className={"status-" + row.status} d={path} />
                </a>
              ) : null;
            })}
            {pins.map(({ code, x, y, status }) => (
              <a key={code} {...mapControl(code)}>
                <circle className={"status-" + status} cx={x} cy={y} r="8" />
              </a>
            ))}
          </svg>
        </div>
        {pins.length > 0 && (
          <div
            className="framework-pins"
            role="group"
            aria-label="Quick-select map pins"
          >
            {pins.map(({ code, label }) => (
              <button
                key={code}
                type="button"
                aria-controls="framework-panel"
                aria-pressed={selectedCode === code}
                onClick={() => setSelectedCode(code)}
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </div>
      <aside
        id="framework-panel"
        aria-label="Jurisdiction framework"
        aria-live="polite"
      >
        {selected ? (
          <FrameworkPanel
            row={selected}
            name={names[selected.code] ?? selected.code}
            profile={profiles[selected.code]}
            hasDocuments={documentPlaces.includes(selected.code)}
          />
        ) : (
          <p>
            Hover, focus or tap a covered jurisdiction to see its framework
            summary.
          </p>
        )}
      </aside>
      <div className="framework-key">
        <h2>Map legend</h2>
        <div className="framework-legend">
          {Object.entries(definitions).map(([key, [name, meaning]]) => (
            <div className="framework-legend-item" key={key}>
              <StatusSwatch status={key as keyof typeof definitions} />
              <div>
                <strong>{name}</strong>
                <p>{meaning}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
