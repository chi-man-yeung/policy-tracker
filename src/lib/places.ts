import type { Policy } from "./catalog";
export const regimes = ["AE", "AE-ADGM", "AE-DIFC", "AE-DUB"];
export function displayCode(code: string) {
  return code === "EA" ? "EU" : code;
}
export function displayName(code: string, name: string) {
  return code === "EA" ? "European Union" : name;
}
export function visiblePlace(code: string | null) {
  return code !== "TW";
}
export function jurisdictionGroup(code: string) {
  return regimes.includes(code) ? "AE" : displayCode(code);
}
export const regimeNames: Record<string, string> = {
  AE: "Federal UAE",
  "AE-ADGM": "Abu Dhabi Global Market (ADGM)",
  "AE-DIFC": "Dubai International Financial Centre (DIFC)",
  "AE-DUB": "Dubai excluding DIFC",
};
export function placeUrl(code: string) {
  const group = jurisdictionGroup(code);
  if (code === "EA") return "/jurisdictions/EU";
  return (
    "/jurisdictions/" +
    encodeURIComponent(group) +
    (group !== code ? "#" + code : "")
  );
}
export function places(rows: Policy[]) {
  const map = new Map<string, { code: string; name: string; count: number }>();
  for (const r of rows) {
    const code = jurisdictionGroup(r.jurisdiction_code!);
    const place = map.get(code) ?? {
      code,
      name: code === "AE" ? "United Arab Emirates" : r.jurisdiction_name!,
      count: 0,
    };
    place.count++;
    map.set(code, place);
  }
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name, "en"));
}
export function choices(rows: Policy[]) {
  return [
    ...new Map(
      rows.map((r) => [
        displayCode(r.jurisdiction_code!),
        displayName(
          r.jurisdiction_code!,
          regimeNames[r.jurisdiction_code!] ?? r.jurisdiction_name!,
        ),
      ]),
    ),
  ].sort((a, b) => a[1].localeCompare(b[1], "en"));
}

// Keep the Euro area adjacent to the EU without combining their records.
export function placeOrder(
  a: { code: string; name: string },
  b: { code: string; name: string },
) {
  const key = (p: typeof a) =>
    p.code === "EA"
      ? "European Union 2"
      : p.code === "EU"
        ? "European Union"
        : regimeNames[p.code]
          ? "United Arab Emirates " +
            ["AE", "AE-ADGM", "AE-DIFC", "AE-DUB"].indexOf(p.code)
          : p.name;
  return key(a).localeCompare(key(b), "en");
}
