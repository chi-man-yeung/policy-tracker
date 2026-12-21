export function label(value: string | null) {
  if (!value) return "Not stated";
  if (value.toLowerCase() === "defi") return "DeFi";
  const text = value.replaceAll("_", " ").replaceAll("-", " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}
export function dateLabel(value: string | null) {
  return value
    ? new Intl.DateTimeFormat("en-GB", {
        dateStyle: "medium",
        timeZone: "UTC",
      }).format(new Date(value))
    : "Not stated";
}
