# Jurisdiction framework content audit · 24 December 2026

Editorial review draft based on a read-only hosted snapshot. The audit does not write to Supabase or independently verify the underlying regulatory claims.

## Published jurisdiction profiles

**0 rows.** The inventory for `public.jurisdiction_profiles WHERE is_published` is empty, so there are no published profile records to rewrite. The table has `headline` and `overview` columns and no `effective_stage` column. The live map and comparison get verified framework assessments from `public.framework_map()`.

## Drafts for all 25 live framework assessments

Each entry identifies its existing assessment and proposes a headline, three overview bullets, and clean effective-stage lines. These fields are a review format. The existing assessment payload stores the narrative in `summary` and the stage in `effective`. Keep the published instruments, regulator, developments and source links alongside any approved rewrite.

### Cleanup checklist

- **Brazil.** Preserve the caveat that the official BCB resolutions were not retrieved and the reporting commencement date came from secondary sources.
- **Canada.** Recover the existing summary’s truncated final clause before treating the list of parallel rules as complete.
- **Japan.** The legacy summary ends with “FSA regulator.” The separate regulator field already identifies FSA. The draft omits that fragment. Review similar free-text fragments individually and retain their regulator metadata.
- **Missing dates.** India’s assessment uses an em dash. The proposed stage remains unstated. The drafts preserve date precision and reported, expected or unconfirmed qualifiers.

### AE

Assessment 10 · verified 23 Dec 2026 · published status `active`

**Headline**

Federal payment-token rules license dirham issuance and restrict how registered foreign tokens can be used.

**Overview**

- **Stablecoins:** CBUAE-licensed issuers may issue dirham payment tokens only to UAE residents. These tokens can be used for merchant payments.
- **Other VAs / VASPs:** The assessment describes the payment-token perimeter. It reports that Federal Decree-Law 6/2025 clarifies CBUAE’s perimeter.
- **Key restriction:** Registered foreign payment tokens may pay only for virtual assets or derivatives. Algorithmic stablecoins and privacy tokens are prohibited.

**Effective stage**

- 31 Aug 2024

Evidence in the existing assessment. [Source 1](https://rulebook.centralbank.ae/en/entiresection/5731) · [Source 2](https://rulebook.centralbank.ae/en/rulebook/article-12-restrictions-payment-tokens)

### AE-ADGM

Assessment 11 · verified 23 Dec 2026 · published status `active`

**Headline**

ADGM’s fiat-referenced token framework covers issuance and regulated activities involving these tokens.

**Overview**

- **Stablecoins:** The framework covers issuance from Dec 2024 and expanded in Jan 2026. ADGM’s focus is foreign-currency tokens, including USD and EUR.
- **Other VAs / VASPs:** The assessment records an Oct 2026 consultation on DeFi risk-management guidance.
- **Key restriction:** ADGM does not permit dirham-referenced issuance. Acceptance in ADGM does not authorise mainland payment use.

**Effective stage**

- Dec 2024
- expanded 1 Jan 2026

Evidence in the existing assessment. [Source 1](https://www.adgm.com/media/announcements/adgm-fsra-finalises-regulatory-framework-for-regulated-activities-involving-fiat-referenced-tokens)

### AE-DIFC

Assessment 12 · verified 23 Dec 2026 · published status `active`

**Headline**

DIFC applies suitability rules to fiat crypto tokens used by authorised firms.

**Overview**

- **Stablecoins:** The assessment reports EURC, USDC and RLUSD as suitable foreign-currency tokens and identifies no dirham route.
- **Other VAs / VASPs:** The Jan 2026 update introduced firm-led suitability for general crypto tokens. The DFSA framework governs use by authorised firms.
- **Watchpoint:** Definitional amendments requiring reserves exclusively in referenced currency or assets take effect on 1 Jan 2027.

**Effective stage**

- 2022
- updated 12 Jan 2026

Evidence in the existing assessment. [Source 1](https://www.dfsa.ae/news/dfsa-implements-major-updates-crypto-token-regulatory-framework-enhancing-market-integrity-and-supporting-innovation-difc) · [Source 2](https://www.dfsa.ae/news/dfsa-publishes-amendments-crypto-and-investment-token-definitions)

### AE-DUB

Assessment 13 · verified 23 Dec 2026 · published status `active`

**Headline**

Dubai’s VARA rulebook requires licensing and token approval for fiat-referenced virtual assets outside DIFC.

**Overview**

- **Stablecoins:** The rules apply to Category 1 fiat-referenced virtual assets. Dirham issuance is within CBUAE’s remit.
- **Other VAs / VASPs:** Identifiable DeFi operators are licensable according to their activity.
- **Key restriction:** VARA approval does not override federal merchant-payment restrictions. The assessment records issuance guidance dated 9 Apr 2026.

**Effective stage**

- FRVA Sep 2023
- current 19 Jun 2025

Evidence in the existing assessment. [Source 1](https://rulebooks.vara.ae/rulebook/virtual-asset-issuance-rulebook) · [Source 2](https://www.vara.ae/en/news/vara-issues-updated-activity-rulebooks-to-strengthen-market-integrity-and-risk-oversight/)

### AU

Assessment 23 · verified 23 Dec 2026 · published status `adopted`

**Headline**

Australia adopted licensing rules for digital asset platforms while payment stablecoin reforms remain in draft.

**Overview**

- **Stablecoins:** The payments proposal treats payment stablecoins as tokenised stored-value facilities. ASIC INFO 225 says stablecoins may already be financial products.
- **Other VAs / VASPs:** Digital asset and tokenised custody platforms will need an Australian financial services licence under the Digital Assets Framework Act 2026.
- **Watchpoint:** The platform regime commences in Apr 2027, with licence applications due by 7 Oct 2027.

**Effective stage**

- Digital Assets Framework Act commences Apr 2027
- payment stablecoin reforms remain draft.

Evidence in the existing assessment. [Source 1](https://www.asic.gov.au/regulatory-resources/find-a-document/consultations/cp-392-digital-asset-law-reform-implementation-proposed-standards-and-guidance) · [Source 2](https://treasury.gov.au/policy-topics/banking-and-finance/payments-licensing-reforms) · [Source 3](https://www.legislation.gov.au/C2026A00038/asmade/2026-04-08/text/original/epub/OEBPS/document_1/document_1.html)

### BR

Assessment 24 · verified 23 Dec 2026 · published status `active`

**Headline**

Brazil regulates stablecoins through its FX regime alongside authorisation and conduct rules for virtual asset service providers.

**Overview**

- **Stablecoins:** The assessment identifies no standalone issuer reserve or redemption statute and reports that bill PL 4,308/2024 remained open.
- **Other VAs / VASPs:** Law 14,478/2022 and BCB Resolutions 519–521 cover VASP authorisation, governance and segregation. The resolutions took effect on 2 Feb 2026.
- **Watchpoint:** The assessment did not retrieve the official resolution texts. Secondary sources date the start of Resolution 521 reporting provisions to 4 May 2026.

**Effective stage**

- Resolutions 2 Feb 2026

Evidence in the existing assessment. [Source 1](https://www.bcb.gov.br/content/financialstability/Brazilian_Prudential_Financial_Regulation_Docs/ResolutionBCB277.pdf)

### CA

Assessment 27 · verified 23 Dec 2026 · published status `adopted`

**Headline**

Canada adopted registration, reserve and redemption requirements for certain fiat-backed stablecoin issuers.

**Overview**

- **Stablecoins:** Non-financial-institution issuers offering to Canadians must register and hold 1:1 high-quality liquid assets with qualified Canadian-incorporated custodians, segregated and bankruptcy-remote. Par redemption is due within three business days, fees are capped at 1%, and yield is prohibited.
- **Other VAs / VASPs:** The assessment lists provincial securities rules for trading platforms, RPAA and FINTRAC. Its final source line is truncated.
- **Watchpoint:** The assessment records draft regulations consulted from 24 Oct to 23 Dec 2026 and a target effective period of fall 2027.

**Effective stage**

- Assented Mar 2026
- intended fall 2027

Evidence in the existing assessment. [Source 1](https://gazette.gc.ca/rp-pr/p1/2026/2026-10-24/html/reg1-eng.html) · [Source 2](https://www.canada.ca/en/department-finance/programs/financial-sector-policy/canadas-stablecoin-framework.html)

### CH

Assessment 6 · verified 23 Dec 2026 · published status `developing`

**Headline**

Switzerland applies existing financial rules to stablecoins while considering a dedicated issuance framework.

**Overview**

- **Stablecoins:** Redemption claims can be deposits under existing law. FINMA Guidance 06/2024 covers the bank-guarantee model.
- **Other VAs / VASPs:** Existing banking, financial services and AML laws apply as relevant. The proposal would establish crypto-institutions and payment instrument institutions.
- **Watchpoint:** The consultation closed on 6 Feb 2026. The assessment did not identify a dispatch as of Dec 2026.

**Effective stage**

- Not enacted

Evidence in the existing assessment. [Source 1](https://www.finma.ch/en/news/2024/07/20240726-m-am-06-24-stablecoins) · [Source 2](https://www.sif.admin.ch/dam/it/sd-web/dUviLBIEgTjT/Faktenblatt%20Stablecoins%20EN.pdf) · [Source 3](https://www.sif.admin.ch/dam/it/sd-web/dUviLBIEgTjT/Faktenblatt%20Stablecoins%20EN.pdf)

### CN

Assessment 20 · verified 23 Dec 2026 · published status `restrictive`

**Headline**

Mainland China treats virtual currency businesses as illegal financial activity and expressly extends restrictions to stablecoins and real-world asset tokenisation.

**Overview**

- **Stablecoins:** Virtual currencies, including stablecoins, are not legal tender. The 2026 notice bars overseas issuance of RMB-pegged stablecoins without approval.
- **Other VAs / VASPs:** The 2026 notice replaces the 2021 notice and expressly covers real-world asset tokenisation. The assessment identifies e-CNY as the state alternative.
- **Key restriction:** Hong Kong’s regime does not apply in mainland China.

**Effective stage**

- 6 Feb 2026

Evidence in the existing assessment. [Source 1](https://www.pbc.gov.cn/en/3688110/3688172/2026/2026021316112965382/index.html)

### EU

Assessment 2 · verified 23 Dec 2026 · published status `active`

**Headline**

MiCA applies issuer and service-provider requirements across the European Union.

**Overview**

- **Stablecoins:** Single-currency e-money tokens may be issued only by credit or e-money institutions. Asset-referenced tokens require authorisation. MiCA also sets reserve, redemption and disclosure requirements.
- **Other VAs / VASPs:** Crypto-asset service providers require authorisation and may passport. Recital 22 excludes fully decentralised services without an intermediary. Identifiable controllers can qualify as service providers.
- **Watchpoint:** The assessment dates the end of the service-provider transition to 1 Jul 2026.

**Effective stage**

- EMT/ART 30 Jun 2024
- rest 30 Dec 2024

Evidence in the existing assessment. [Source 1](https://eur-lex.europa.eu/eli/reg/2023/1114)

### HK

Assessment 1 · verified 23 Dec 2026 · published status `active`

**Headline**

Hong Kong licenses fiat-referenced specified stablecoin issuers under the Stablecoins Ordinance.

**Overview**

- **Stablecoins:** The HKMA administers reserve, redemption, capital, disclosure and AML requirements. Retail offerings must use permitted offerors. The assessment records two initial issuer licences granted on 10 Apr 2026, with HKD-referenced tokens planned.
- **Other VAs / VASPs:** The SFC licenses virtual asset trading platforms under AMLO. The assessment identifies no standalone DeFi statute.
- **Watchpoint:** The bill gazetted on 20 Nov 2026 would extend SFC licensing to dealing, advisory, management and custody activities.

**Effective stage**

- 1 Aug 2025

Evidence in the existing assessment. [Source 1](https://www.hkma.gov.hk/eng/news-and-media/press-releases/2026/04/20260410-4) · [Source 2](https://www.info.gov.hk/gia/general/202611/20/P2026112000582.htm)

### ID

Assessment 16 · verified 23 Dec 2026 · published status `developing`

**Headline**

Indonesia supervises secondary trading while issuer rules for rupiah stablecoins remain pending.

**Overview**

- **Stablecoins:** The assessment categorises stablecoins as digital financial assets other than crypto assets. The statute establishes the issuance framework, with OJK rules pending. An IDR pilot ended in Jun 2026.
- **Other VAs / VASPs:** OJK supervises secondary trading. Use as a transaction instrument requires a crypto exchange recommendation and OJK approval. Bank Indonesia prohibits direct payment use.
- **Watchpoint:** The 11 Dec 2026 OJK roadmap targets Q1 2027 for rupiah-stablecoin issuer rules.

**Effective stage**

- OJK supervision 10 Jan 2025

Evidence in the existing assessment. [Source 1](https://ojk.go.id/en/berita-dan-kegiatan/siaran-pers/Pages/Bappebti-Transfers-Regulation-and-Supervision-Duties-on-Digital-Financial-Assets-Crypto-Assets-and-Derivatives-to-OJK-BI.aspx)

### IN

Assessment 28 · verified 23 Dec 2026 · published status `none`

**Headline**

India applies virtual digital asset tax and AML rules and has no identified dedicated stablecoin issuer regime.

**Overview**

- **Stablecoins:** The assessment identifies no dedicated stablecoin law, issuer regime or designated stablecoin regulator.
- **Other VAs / VASPs:** The assessment lists a 30% VDA tax, 1% tax deducted at source and PMLA/FIU registration.
- **Watchpoint:** The RBI opposed private stablecoins in its 12 Dec 2025 speech and promotes the e-rupee. The assessment records no published discussion paper as of late 2026 reporting.

**Effective stage**

- Unstated in the assessment

Evidence in the existing assessment. [Source 1](https://rbi.org.in/SCRIPTS/BS_SpeechesView.aspx?Id=1538)

### JP

Assessment 8 · verified 23 Dec 2026 · published status `active`

**Headline**

Japan regulates par-redeemable fiat-backed stablecoins as electronic payment instruments under the Payment Services Act.

**Overview**

- **Stablecoins:** Issuance is limited to banks, trust companies and registered funds-transfer providers. The 2025 amendment covers a new intermediary category and foreign trust-type stablecoins.
- **Other VAs / VASPs:** The Jul 2026 FIEA/PSA Act moves general crypto regulation to the FIEA. Stablecoins remain under the PSA.
- **Watchpoint:** The amendment took effect on 1 Jun 2026. The general crypto transfer commences by Cabinet Order within one year of 23 Jul 2026.

**Effective stage**

- 1 Jun 2023
- 2025 amendment 1 Jun 2026

Evidence in the existing assessment. [Source 1](https://www.fsa.go.jp/en/newsletter/weekly2026/690.html) · [Source 2](https://www.fsa.go.jp/en/newsletter/weekly2026/688.html)

### KR

Assessment 9 · verified 23 Dec 2026 · published status `developing`

**Headline**

South Korea applies virtual asset user protections and is considering a won-stablecoin issuer licensing regime.

**Overview**

- **Stablecoins:** There is no operative won-stablecoin issuer licence. The government bill proposes FSC authorisation, KRW 5bn capital, bank-majority consortia initially, issuance-plan approval, segregated 1:1 reserves, monthly disclosure, par redemption and no yield. It also proposes significant-token designation at KRW 1tn and a Korean branch and registration for foreign issuers.
- **Other VAs / VASPs:** VAUPA user protection and AML registration apply. The bill’s DeFi scope excludes non-intermediated smart-contract transactions and covers controlled arrangements.
- **Watchpoint:** The assessment has no verified bill introduction or hearing dates. The proposal would take effect one year after promulgation if enacted.

**Effective stage**

- VAUPA 19 Jul 2024
- bill not enacted

Evidence in the existing assessment. [Source 1](https://www.fsc.go.kr/eng/pr010101/88214)

### MY

Assessment 15 · verified 23 Dec 2026 · published status `developing`

**Headline**

Malaysia regulates many digital assets as securities and is consulting on ringgit stablecoins.

**Overview**

- **Stablecoins:** The BNM discussion paper proposes approval, 100% reserves, par redemption, a wholesale-first approach and no interest. The assessment identifies no BNM-regulated stablecoin yet.
- **Other VAs / VASPs:** The CMSA and 2019 Prescription Order underpin the SC digital asset exchange regime. Revised guidelines took effect on 20 May 2026.
- **Watchpoint:** The consultation seeks feedback by 14 Mar 2027. DAIH pilots test ringgit stablecoins and tokenised deposits.

**Effective stage**

- 15 Jan 2019

Evidence in the existing assessment. [Source 1](https://www.bnm.gov.my/news/discussion-paper-on-regulatory-approach-to-malaysian-ringgit-denominated-stablecoins/)

### NG

Assessment 26 · verified 23 Dec 2026 · published status `active`

**Headline**

Nigeria’s non-security virtual asset rules set capital, reserve and redemption requirements for stablecoin issuers.

**Overview**

- **Stablecoins:** CBN issuer capital is ₦10bn for Class 1 naira and ₦15bn for Class 2 foreign-currency issuers. Required reserves are at least 100% plus a 2% buffer, with Class 1 keeping at least 20% of reserves in a non-interest-bearing CBN deposit.
- **Other VAs / VASPs:** The SEC regulates security virtual assets under ISA 2025. The CBN rules specify ₦1bn in capital for other VASPs.
- **Key restriction:** Redemption is at par by the next business day with no standard fee. Algorithmic stablecoins are banned.

**Effective stage**

- CBN regs 5 Nov 2026

Evidence in the existing assessment. [Source 1](https://www.cbn.gov.ng/Out/2026/CCD/REGULATIONS%20FOR%20THE%20OPERATIONS%20OF%20NON-SECURITY%20VIRTUAL%20ASSETS%20IN%20NIGERIA.pdf)

### PH

Assessment 17 · verified 23 Dec 2026 · published status `active`

**Headline**

The Philippines licenses virtual asset service providers and has no dedicated stablecoin issuer statute identified in the assessment.

**Overview**

- **Stablecoins:** The assessment identifies no issuer licensing, reserve or redemption statute. BSP listing memo M-2026-023, reportedly signed on 5 Jun 2026, tightens reserve review for pegged tokens and bars privacy-coin listings.
- **Other VAs / VASPs:** BSP Circular 1108 applies to VASPs. SEC CASP rules took effect on 5 Jul 2025.
- **Watchpoint:** BSP Memorandum M-2025-031 continued the moratorium on new VASP licences from 1 Sep 2025, subject to reassessment.

**Effective stage**

- SEC rules 5 Jul 2025

Evidence in the existing assessment. [Source 1](https://www.bsp.gov.ph/Regulations/Issuances/2026/M-2026-023.pdf)

### SG

Assessment 7 · verified 23 Dec 2026 · published status `developing`

**Headline**

Singapore regulates stablecoins as digital payment tokens while legislation for its single-currency stablecoin framework remains pending.

**Overview**

- **Stablecoins:** MAS finalised the policy for SGD and G10 single-currency stablecoins, with reserves, par redemption and a regulated label. P015-2026 consulted on implementing amendments in Sep–Oct 2026.
- **Other VAs / VASPs:** FSMA Part 9 digital token service provider rules commenced on 30 Jun 2025. DeFi is assessed by function under existing law.
- **Watchpoint:** The assessment did not verify enactment or commencement of the implementing legislation.

**Effective stage**

- DPT in effect
- SCS law pending

Evidence in the existing assessment. [Source 1](https://www.mas.gov.sg/regulation/payments/stablecoin-framework) · [Source 2](https://www.mas.gov.sg/publications/consultations/2026/consultation-on-proposed-amendments-to-the-payment-services-act-for-stablecoin-regulation?ref=coinut.com)

### TH

Assessment 14 · verified 23 Dec 2026 · published status `developing`

**Headline**

Thailand licenses digital asset intermediaries and is considering rules for baht stablecoins and crypto transfers.

**Overview**

- **Stablecoins:** The BOT proposal would require fully backed bank deposits diversified across banks, par redemption within one business day and no yield or interest.
- **Other VAs / VASPs:** Exchanges and brokers are licensed under the 2018 decree. Facilitating crypto payments is prohibited.
- **Watchpoint:** The SEC proposes a THB 5 million daily inbound and outbound cap, counted separately, per customer per operator, plus self-wallet restrictions and Travel Rule compliance. The assessment records Parliamentary review in Dec 2026.

**Effective stage**

- 14 May 2018

Evidence in the existing assessment. [Source 1](https://www.sec.or.th/EN/Pages/News_Detail.aspx?Lang=EN&NewsNo=253&NewsYear=2026&SECID=13562)

### UK

Assessment 3 · verified 23 Dec 2026 · published status `adopted`

**Headline**

The UK adopted a cryptoasset framework covering qualifying stablecoin issuers and other cryptoasset activities.

**Overview**

- **Stablecoins:** The FCA authorises non-systemic qualifying stablecoin issuers. Systemic arrangements also involve the Bank of England.
- **Other VAs / VASPs:** Final FCA rules cover platforms, intermediaries, safeguarding, staking, lending, market abuse and prudential requirements. Identifiable DeFi controllers carrying on regulated activities are in scope.
- **Watchpoint:** The authorisation gateway opened on 30 Sep 2026. The assessment expects the main regime to start on 25 Oct 2027.

**Effective stage**

- 25 Oct 2027 expected

Evidence in the existing assessment. [Source 1](https://www.fca.org.uk/firms/new-regime-cryptoasset-regulation)

### US

Assessment 4 · verified 23 Dec 2026 · published status `adopted`

**Headline**

The GENIUS Act establishes federal and state supervision of permitted payment stablecoin issuers.

**Overview**

- **Stablecoins:** The Act specifies reserves, redemption, disclosure and AML and sanctions requirements and bars issuer yield. The assessment dates the OCC final rule to 21 Oct 2026 and applications from 14 Dec 2026.
- **Other VAs / VASPs:** The assessment identifies no enacted federal DeFi or market-structure law and reports the CLARITY Act stalled after a failed Senate cloture vote in Sep 2026.
- **Watchpoint:** The assessment dates the Act’s effect to 18 Jan 2027 and the non-permitted-issuer offering restriction to 18 Jul 2028.

**Effective stage**

- 18 Jan 2027

Evidence in the existing assessment. [Source 1](https://www.occ.gov/news-issuances/bulletins/2026/bulletin-2026-50.html) · [Source 2](https://www.congress.gov/bill/119th-congress/house-bill/3633/history)

### US-NY

Assessment 5 · verified 23 Dec 2026 · published status `active`

**Headline**

New York regulates virtual currency businesses and sets reserve and redemption expectations for USD-backed stablecoins.

**Overview**

- **Stablecoins:** DFS guidance requires full segregated backing, par redemption within two business days and monthly attestations.
- **Other VAs / VASPs:** BitLicense and limited-purpose trust charters are existing routes. The assessment identifies no separate DeFi statute.
- **Watchpoint:** Proposed Part 202 would align with GENIUS for federal state-regime certification. Comments closed on 21 Sep 2026. Final adoption was unconfirmed as of Dec 2026.

**Effective stage**

- 2015
- guidance 8 Jun 2022

Evidence in the existing assessment. [Source 1](https://www.dfs.ny.gov/industry_guidance/industry_letters/il20220608_issuance_stablecoins) · [Source 2](https://www.dfs.ny.gov/reports_and_publications/press_releases/pr20260609)

### VN

Assessment 18 · verified 23 Dec 2026 · published status `restrictive`

**Headline**

Vietnam’s crypto pilot restricts domestic fiat stablecoin issuance and prohibits crypto payments.

**Overview**

- **Stablecoins:** New domestic crypto must be backed by real assets other than securities or fiat, and may be offered only to foreigners.
- **Other VAs / VASPs:** The five-year pilot allows up to five licensed providers and requires VND settlement.
- **Watchpoint:** The assessment identified no pilot licence in its 9–21 Dec 2026 checks. The Circular 165/2026 licensing window runs to May 2027.

**Effective stage**

- Law 1 Jan 2026
- pilot 9 Sept 2025

Evidence in the existing assessment. [Source 1](https://en.baochinhphu.vn/print/law-on-digital-technology-industry-approved-111250614143640329.htm)

### ZA

Assessment 25 · verified 23 Dec 2026 · published status `none`

**Headline**

South Africa regulates crypto service providers and is assessing stablecoins without a dedicated issuer regime.

**Overview**

- **Stablecoins:** The assessment identifies no stablecoin issuer authorisation, reserve or redemption framework. Rand stablecoins are under analysis. Foreign-pegged stablecoins are considered unlikely for domestic payment.
- **Other VAs / VASPs:** Crypto assets are financial products under FAIS. Crypto-asset service providers require FSCA licensing.
- **Watchpoint:** The May 2026 SARB/FSCA communication says crypto is not money or funds for domestic payments under the NPS Act. Draft capital-flow and e-money reforms are not in force.

**Effective stage**

- 19 Oct 2022

Evidence in the existing assessment. [Source 1](https://www.resbank.co.za/content/dam/sarb/what-we-do/payments-and-settlements/pem/dialogues/2025/Authorisation%20Framework%20-%20%20for%20publication%20-%2014%20November%202025.pdf)
