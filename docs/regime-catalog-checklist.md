# Draft catalog checklist for workbook preview

Proposal only. Do not run against a hosted database. No catalog changes are included in 0011. The proposed codes are internal identifiers. Check names, codes, slugs and jurisdiction-specific short names against the live catalog before any later approved setup. Reuse exact matches and stop on conflicts. Keep new rows unpublished. Leave coordinates unset and markers off.

## 1. Jurisdictions and topic

After separate approval of 0011, use the existing federal United Arab Emirates (AE, country). Keep CBUAE and SCA there. Keep EU and INTL. Do not use any UAE jurisdiction aliases.

| Proposed code | Name | Kind | Region | Parent |
|---|---|---|---|---|
| EA | Euro area | supranational | Europe | none |
| AE-ADGM | UAE — ADGM | financial_free_zone | Middle East | AE |
| AE-DIFC | UAE — DIFC | financial_free_zone | Middle East | AE |
| AE-DUB | UAE — Dubai excluding DIFC | emirate | Middle East | AE |

Use the AE row ID for parent_id. The name defines the Dubai exclusion. No federal_onshore kind is needed for the existing country. Add Adjacent virtual assets with slug `adjacent-virtual-assets` and tier `adjacent`. Reuse stablecoins and defi.

## 2. Existing authorities

Review all dependent records first. Reassign the existing FSRA to AE-ADGM, DFSA to AE-DIFC and VARA to AE-DUB, preserving their IDs. Stop if any dependencies would be misclassified. Seeded authorities are published and the editor blocks direct saves. Withdrawal affects public visibility and requires separate approval before a later draft edit. Do not duplicate authorities to bypass this gate. Reuse EBA, ESMA, SEC, CFTC, BIS, FSB and FATF.

## 3. Proposed new draft authorities

Use the following 19 workbook proposals, subject to editorial review of names and kinds. The last two additional rows resolve ECB and G7. Check the corrected G7 name before setup. ECB belongs once under EA for this import. EU documents must have their own EU lead when ECB appears as the contextual bank. If ECB is the lead on an EU row, stop and review that row.

| Home | Name | Short name | Proposed kind |
|---|---|---|---|
| HK | Financial Services and the Treasury Bureau | FSTB | ministry |
| SG | Singapore Parliament | Parliament | legislature |
| KR | Korea Financial Intelligence Unit | KoFIU | other |
| UK | HM Revenue & Customs | HMRC | ministry |
| UK | HM Treasury | HMT | ministry |
| UK | Prudential Regulation Authority | PRA | financial_regulator |
| UK | UK Parliament | Parliament | legislature |
| EU | European Commission | EC | ministry |
| EU | European Parliament and Council of the European Union | EP/Council | legislature |
| EA | European System of Central Banks | ESCB | other |
| US | Federal Deposit Insurance Corporation | FDIC | financial_regulator |
| US | Financial Crimes Enforcement Network | FinCEN | other |
| US | United States Congress | Congress | legislature |
| US | National Credit Union Administration | NCUA | financial_regulator |
| AE | National Anti-Money Laundering and Combating Financing of Terrorism and Financing of Illegal Organisations Committee | NAMLCFTC | other |
| INTL | Basel Committee on Banking Supervision | BCBS | other |
| INTL | Committee on Payments and Market Infrastructures | CPMI | other |
| INTL | International Monetary Fund | IMF | other |
| INTL | International Organization of Securities Commissions | IOSCO | other |
| EA | European Central Bank | ECB | central_bank |
| INTL | G7 Working Group on Stablecoins | G7 Working Group | other |

## 4. Preview mappings

Use these explicit values in the admin mapping box. Bank jurisdiction keys use the original bank cell. They only affect a secondary bank when a separate lead is present. The original cells are retained. BIS Innovation Hub is attributed to its parent BIS.

```json
{
  "authority:Central Bank of the United Arab Emirates": "CBUAE",
  "bank_jurisdiction:Central Bank of the United Arab Emirates": "AE",
  "bank_jurisdiction:European Central Bank": "EA",
  "authority:Bank for International Settlements Innovation Hub": "BIS",
  "authority:BIS Innovation Hub": "BIS",
  "authority:Financial Services Regulatory Authority of Abu Dhabi Global Market": "FSRA",
  "authority:Dubai Virtual Assets Regulatory Authority": "VARA"
}
```

Preview only. Check regime names, lead authorities, duplicate flags against the live catalog, missing dates and all Needs review rows. Record type and review flags are provenance. All three record types would enter as policy drafts and require manual classification at publication review. Do not confirm import.
