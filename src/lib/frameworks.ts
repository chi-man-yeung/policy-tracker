export const definitions = {
  active: [
    "Framework in effect",
    "Binding rules apply to the activities described. Coverage may be partial.",
  ],
  adopted: [
    "Adopted, not yet in effect",
    "Final rules have been adopted but have yet to commence.",
  ],
  developing: [
    "Consultation / developing",
    "Proposals or implementation work are underway. The relevant rules are not final.",
  ],
  none: [
    "No dedicated framework",
    "Review found no dedicated regime for the activity described. General rules may apply.",
  ],
  restrictive: [
    "Restrictive",
    "Prohibitions or material limits restrict issuance or use.",
  ],
  uncovered: [
    "No coverage",
    "No verified assessment is published. This says nothing about whether rules exist.",
  ],
} as const;
export const fields = {
  instruments: "Instruments",
  regulator: "Regulator",
  effective: "Effective date or stage",
  development: "Latest development",
  summary: "Framework summary",
};
export type Proposal = Record<keyof typeof fields, string> & {
  status: Exclude<keyof typeof definitions, "uncovered">;
  sources: string[];
};
export type Assessment = Proposal & {
  code: string;
  verified_on: string;
  id: number;
};

export const majorFrameworkTracks = [
  "HK",
  "SG",
  "EU",
  "UK",
  "US",
  "JP",
  "CN",
  "AE",
  "AE-ADGM",
  "AE-DIFC",
  "AE-DUB",
] as const;

export function isMajorFrameworkTrack(code: string) {
  return majorFrameworkTracks.some((track) => track === code);
}

export function frameworkScope(
  status: keyof typeof definitions,
  instruments = "",
) {
  if (status === "restrictive") return "Restrictions on issuance or use";
  if (status === "developing") return "Rules under development";
  if (status === "none") return "General rules may apply";
  // Name scope only where the assessment identifies a specific instrument.
  if (
    /Stablecoins Ordinance|FSRA Fiat-Referenced Tokens framework/i.test(
      instruments,
    )
  )
    return "Dedicated FRS regime";
  if (/Payment Token Services Regulation/i.test(instruments))
    return "Payment token rules";
  if (/DFSA Crypto Token regime/i.test(instruments))
    return "Crypto token rules";
  if (/BitLicense/i.test(instruments)) return "Licensing and issuer guidance";
}
