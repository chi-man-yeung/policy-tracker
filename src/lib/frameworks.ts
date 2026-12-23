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
