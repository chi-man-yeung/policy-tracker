"use client";
import { useState } from "react";
type Place = { code: string; name: string };
const metrics = [
  "Primary framework",
  "Stablecoin scope",
  "DeFi treatment",
  "Reserve / custody",
  "Next milestone",
];
export function Comparison({ places }: { places: Place[] }) {
  const [left, setLeft] = useState("");
  const [right, setRight] = useState("");
  return (
    <section aria-labelledby="comparison">
      <h2 id="comparison">Compare jurisdictions</h2>
      <div className="compare-selects">
        {[
          [left, setLeft, "First jurisdiction"],
          [right, setRight, "Second jurisdiction"],
        ].map(([value, set, label]) => (
          <label key={label as string}>
            {label as string}
            <select
              value={value as string}
              onChange={(e) => (set as (v: string) => void)(e.target.value)}
            >
              <option value="">Select a jurisdiction</option>
              {places.map((p) => (
                <option key={p.code} value={p.code}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <table className="compare-table">
        <thead>
          <tr>
            <th>Metric</th>
            <th>
              {places.find((p) => p.code === left)?.name ??
                "First jurisdiction"}
            </th>
            <th>
              {places.find((p) => p.code === right)?.name ??
                "Second jurisdiction"}
            </th>
          </tr>
        </thead>
        <tbody>
          {metrics.map((m) => (
            <tr key={m}>
              <th scope="row">{m}</th>
              <td></td>
              <td></td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
