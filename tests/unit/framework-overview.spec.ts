import { expect, test } from "@playwright/test";
import {
  formatFrameworkOverview,
  formatStageLines,
} from "../../src/lib/framework-overview";

test("formats each valid ISO day in UTC and preserves invalid or partial dates", () => {
  expect(
    formatStageLines(
      "Start 2026-06-01, revised 2026-08-09; expected 2027-04\n" +
        "Leap day 2028-02-29; check 2026-02-29 and ref-2026-01-01-x;",
    ),
  ).toEqual([
    "Start 1 Jun 2026, revised 9 Aug 2026",
    "expected 2027-04",
    "Leap day 29 Feb 2028",
    "check 2026-02-29 and ref-2026-01-01-x",
  ]);
  expect(formatStageLines(null)).toEqual([]);
});

test("uses one sentence as the lead and preserves the rest of legacy copy", () => {
  expect(
    formatFrameworkOverview(
      "Circular No. 4 governs issuance. Existing licences remain valid. Review continues.",
      "• Existing obligations still apply. Check the notice.\r\n• A public consultation closed.",
    ),
  ).toEqual({
    lead: "Circular No. 4 governs issuance.",
    items: [
      { text: "Existing licences remain valid. Review continues." },
      { text: "Existing obligations still apply. Check the notice." },
      { text: "A public consultation closed." },
    ],
  });
});

test("parses labelled fields in a legacy headline and structured overview", () => {
  expect(
    formatFrameworkOverview(
      "Issuance is regulated. Stablecoins: Reserve rules apply.",
      "- Other VAs / VASPs: Platform rules apply; Watchpoint: No start date is recorded.",
    ),
  ).toEqual({
    lead: "Issuance is regulated.",
    items: [
      { label: "Stablecoins", text: "Reserve rules apply." },
      { label: "Other VAs / VASPs", text: "Platform rules apply" },
      { label: "Watchpoint", text: "No start date is recorded." },
    ],
  });
});

test("keeps a bullet-only summary regular and recognises alternate watchpoint labels", () => {
  expect(
    formatFrameworkOverview(
      "• Scope: Legacy copy\n• Key restriction: No yield",
    ),
  ).toEqual({
    lead: "",
    items: [
      { text: "Scope: Legacy copy" },
      { label: "Key restriction", text: "No yield" },
    ],
  });
  expect(formatFrameworkOverview(null, "Next milestone: A decision.")).toEqual({
    lead: "",
    items: [{ label: "Next milestone", text: "A decision." }],
  });
  expect(formatFrameworkOverview(" ")).toEqual({ lead: "", items: [] });
});

test("omits only a trailing standalone fragment that duplicates the regulator", () => {
  expect(
    formatFrameworkOverview(
      "The rules govern issuance. FSA supervises issuers. FSA regulator.",
      undefined,
      "FSA",
    ),
  ).toEqual({
    lead: "The rules govern issuance.",
    items: [{ text: "FSA supervises issuers." }],
  });
  expect(
    formatFrameworkOverview(
      "The rules govern issuance.",
      "• FSA supervises issuers.\n• FSA regulator.",
      "FSA",
    ).items,
  ).toEqual([{ text: "FSA supervises issuers." }]);
  expect(
    formatFrameworkOverview(
      "The rules govern issuance. FSA regulator.",
      undefined,
      "Other agency",
    ).items,
  ).toEqual([{ text: "FSA regulator." }]);
  expect(
    formatFrameworkOverview(
      "The rules govern issuance. FSA regulator. Licences remain valid.",
      undefined,
      "FSA",
    ).items,
  ).toEqual([{ text: "FSA regulator. Licences remain valid." }]);
});
