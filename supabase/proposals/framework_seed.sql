-- Local review only. Research snapshot dated 2026-12-23. No attestation or publication.
begin;
insert into public.jurisdictions(code,name,region,kind,is_published) values
 ('CH','Switzerland','Europe','country',false),('CA','Canada','Americas','country',false),
 ('AU','Australia','Asia-Pacific','country',false),('BR','Brazil','Americas','country',false),
 ('ZA','South Africa','Africa','country',false),('NG','Nigeria','Africa','country',false),
 ('IN','India','Asia-Pacific','country',false),('EA','Euro area','Europe','supranational',false)
on conflict(code) do nothing;
insert into public.jurisdictions(code,name,kind,parent_id,region,is_published)
select v.code,v.name,v.kind::public.jurisdiction_kind,j.id,'Middle East',false
from public.jurisdictions j cross join (values
 ('AE-ADGM','UAE — ADGM','financial_free_zone'),('AE-DIFC','UAE — DIFC','financial_free_zone'),
 ('AE-DUB','UAE — Dubai excluding DIFC','emirate')
) v(code,name,kind) where j.code='AE' on conflict(code) do nothing;
insert into tracker_private.framework_reviews(code,origin,proposal,warning)
select code,'baseline',tracker_private.check_framework(proposal),warning
from jsonb_to_recordset($baseline$
[
  {
    "code": "HK",
    "warning": "",
    "proposal": {
      "status": "active",
      "instruments": "Stablecoins Ordinance Cap.656",
      "effective": "2025-08-01",
      "regulator": "HKMA / SFC",
      "development": "First 2 issuer licences 2026-04-10; VA Services Bill gazetted 2026-11-20",
      "summary": "Dedicated licensing for fiat-referenced specified stablecoin issuers under Stablecoins Ordinance (Cap.656), effective 1 Aug 2025, HKMA-administered: reserve, redemption, capital, disclosure, AML; retail offering via permitted offerors. VATPs licensed by SFC under AMLO Cap.615. First two issuer licences granted 10 Apr 2026 (Anchorpoint, HSBC, HKD-referenced planned). Virtual Asset Services Legislation (Amendment) Bill 2026 gazetted 20 Nov 2026 would extend SFC licensing to dealing/advisory/management/custody. No standalone DeFi statute.",
      "sources": [
        "https://www.hkma.gov.hk/eng/news-and-media/press-releases/2026/04/20260410-4",
        "https://www.info.gov.hk/gia/general/202611/20/P2026112000582.htm"
      ]
    }
  },
  {
    "code": "EU",
    "warning": "",
    "proposal": {
      "status": "active",
      "instruments": "MiCA Reg (EU) 2023/1114",
      "effective": "EMT/ART 2024-06-30; rest 2024-12-30",
      "regulator": "NCAs, EBA, ESMA",
      "development": "CASP transition ended 2026-07-01",
      "summary": "MiCA Regulation (EU) 2023/1114: EMTs (single-currency) issuable only by credit/e-money institutions, ARTs need authorisation; CASP authorisation, passporting, reserve/redemption/white-paper/market-abuse rules. EMT/ART titles applied 30 Jun 2024, remainder 30 Dec 2024, CASP transition ended 1 Jul 2026. Fully decentralised services without intermediary outside MiCA (Recital 22); identifiable controllers can be CASPs. NCAs supervise, EBA for significant tokens, ESMA coordination.",
      "sources": [
        "https://eur-lex.europa.eu/eli/reg/2023/1114"
      ]
    }
  },
  {
    "code": "UK",
    "warning": "",
    "proposal": {
      "status": "adopted",
      "instruments": "FSMA Cryptoassets Regs 2026; FCA PS26/9-13",
      "effective": "2027-10-25 expected",
      "regulator": "FCA, BoE systemic",
      "development": "Final rules 2026-06-30; gateway opened 2026-09-30",
      "summary": "FSMA 2000 (Cryptoassets) Regulations 2026 made 4 Feb 2026; FCA final rules PS26/9–13 published 30 Jun 2026 (stablecoin issuance, platforms, intermediaries, safeguarding, staking, lending, market abuse, prudential). Non-systemic qualifying stablecoin issuers FCA-authorised; systemic arrangements also Bank of England. Authorisation gateway opened 30 Sep 2026; main regime expected 25 Oct 2027. No DeFi wholesale carve-out: identifiable controlling person carrying on regulated activity in scope.",
      "sources": [
        "https://www.fca.org.uk/firms/new-regime-cryptoasset-regulation"
      ]
    }
  },
  {
    "code": "US",
    "warning": "CLARITY stalled in the Senate after September 2026 cloture failed. Confirm procedural status against primary sources.",
    "proposal": {
      "status": "adopted",
      "instruments": "GENIUS Act PL 119-27",
      "effective": "2027-01-18",
      "regulator": "OCC/FDIC/Fed/NCUA/Treasury",
      "development": "OCC final rule 2026-10-21; applications 2026-12-14",
      "summary": "GENIUS Act (PL 119-27, 12 USC 5901 et seq), signed 18 Jul 2025, effective 18 Jan 2027: payment stablecoins only by permitted issuers, reserves, redemption, disclosure, AML/sanctions, no issuer yield; federal/state supervision split. OCC final rule 21 Oct 2026, applications from 14 Dec 2026. No federal DeFi/market-structure law enacted (CLARITY Act H.R.3633 stalled in the Senate after cloture failed in September 2026). Non-permitted-issuer offering restriction 18 Jul 2028.",
      "sources": [
        "https://www.occ.gov/news-issuances/bulletins/2026/bulletin-2026-50.html",
        "https://www.congress.gov/bill/119th-congress/house-bill/3633/history"
      ]
    }
  },
  {
    "code": "US-NY",
    "warning": "Part 202 remains proposed. Final adoption not confirmed as of December 2026.",
    "proposal": {
      "status": "active",
      "instruments": "23 NYCRR Part 200 BitLicense; DFS stablecoin guidance",
      "effective": "2015; guidance 2022-06-08",
      "regulator": "DFS",
      "development": "Proposed Part 202 GENIUS alignment 2026-06-09",
      "summary": "BitLicense (23 NYCRR Part 200, since 2015) + limited-purpose trust charters; DFS 8 Jun 2022 guidance: USD-backed stablecoins fully reserve-backed, segregated, par redemption within 2 business days, monthly attestations. Proposed 23 NYCRR Part 202 (9 Jun 2026) would codify/align with GENIUS for federal state-regime certification, intended 18 Jan 2027; published in the State Register 22 Jul 2026, with comments closed 21 Sep 2026; final adoption not confirmed Dec 2026. No separate DeFi statute.",
      "sources": [
        "https://www.dfs.ny.gov/industry_guidance/industry_letters/il20220608_issuance_stablecoins",
        "https://www.dfs.ny.gov/reports_and_publications/press_releases/pr20260609"
      ]
    }
  },
  {
    "code": "CH",
    "warning": "Dispatch not yet published, checked December 2026. Verify current position.",
    "proposal": {
      "status": "developing",
      "instruments": "Proposed FinIA amendment (payment instrument / crypto institutions)",
      "effective": "Not enacted",
      "regulator": "FINMA",
      "development": "Consultation closed 2026-02-06; dispatch not identified",
      "summary": "No dedicated stablecoin act in force; issuance assessed under banking/financial-services/AML law + FINMA Guidance 06/2024 (26 Jul 2024), redemption claims may be deposits, bank-guarantee model. Proposed Financial Institutions Act amendment creates payment instrument institutions (sole issuers of Swiss single-currency stable crypto payment instruments) and crypto-institutions; consultation 22 Oct 2025–6 Feb 2026, dispatch not yet published (checked Dec 2026).",
      "sources": [
        "https://www.finma.ch/en/news/2024/07/20240726-m-am-06-24-stablecoins",
        "https://www.sif.admin.ch/dam/it/sd-web/dUviLBIEgTjT/Faktenblatt%20Stablecoins%20EN.pdf",
        "https://www.sif.admin.ch/dam/it/sd-web/dUviLBIEgTjT/Faktenblatt%20Stablecoins%20EN.pdf"
      ]
    }
  },
  {
    "code": "SG",
    "warning": "Confirm legislation and commencement.",
    "proposal": {
      "status": "developing",
      "instruments": "Payment Services Act 2019 (DPT); MAS stablecoin framework 2023",
      "effective": "DPT in effect; SCS law pending",
      "regulator": "MAS",
      "development": "Draft PSA amendments consulted Sep-Oct 2026 (P015-2026)",
      "summary": "Stablecoins regulated as digital payment tokens under Payment Services Act 2019; MAS finalised single-currency stablecoin framework policy 15 Aug 2023 (SGD/G10, reserves, par redemption, \"MAS-regulated stablecoin\" label) but implementing legislation still consulted: P015-2026 draft PSA amendments 1 Sep–16 Oct 2026, no enactment/commencement verified. FSMA 2022 Part 9 DTSP regime commenced 30 Jun 2025. DeFi by function under existing law.",
      "sources": [
        "https://www.mas.gov.sg/regulation/payments/stablecoin-framework",
        "https://www.mas.gov.sg/publications/consultations/2026/consultation-on-proposed-amendments-to-the-payment-services-act-for-stablecoin-regulation?ref=coinut.com"
      ]
    }
  },
  {
    "code": "JP",
    "warning": "",
    "proposal": {
      "status": "active",
      "instruments": "Payment Services Act, electronic payment instruments",
      "effective": "2023-06-01; 2025 amendment 2026-06-01",
      "regulator": "FSA",
      "development": "FIEA transfer Act Jul 2026, stablecoins stay under PSA",
      "summary": "Fiat-backed par-redeemable stablecoins are electronic payment instruments under Payment Services Act (2022 amendments effective 1 Jun 2023); issuance limited to banks, trust companies, registered funds-transfer providers. 2025 PSA amendment regime effective 1 Jun 2026 (intermediary category, foreign trust-type stablecoins). Jul 2026 FIEA/PSA Act moves general crypto regulation to FIEA (commencement by Cabinet Order within 1 year of 23 Jul 2026); stablecoins remain under PSA. FSA regulator.",
      "sources": [
        "https://www.fsa.go.jp/en/newsletter/weekly2026/690.html",
        "https://www.fsa.go.jp/en/newsletter/weekly2026/688.html"
      ]
    }
  },
  {
    "code": "KR",
    "warning": "Official FSC release attached. Bill number, introduction date and hearing date remain secondary-only and are omitted.",
    "proposal": {
      "status": "developing",
      "instruments": "VAUPA (user protection); govt Digital Asset bill",
      "effective": "VAUPA 2024-07-19; bill not enacted",
      "regulator": "FSC/FSS/BOK",
      "development": "FSC Virtual Asset Committee press release 24 Nov 2026. Bill introduction and hearing dates remain unverified.",
      "summary": "No operative won-stablecoin issuer licence. VAUPA effective 19 Jul 2024 (user protection, no issuer licence); AML registration under Specified Financial Transaction Information Act. Government bill \"Act on Innovation in the Digital Asset Industry and User Protection\" announced 24 Nov 2026, not enacted: FSC authorisation, KRW 5bn capital, bank-majority consortia initially (fintech may be largest single shareholder), token issuance-plan approval, 1:1 segregated reserves, monthly disclosure, par redemption, no yield, significant-token designation at KRW 1tn, foreign issuers need Korean branch + registration. If enacted, in force 1 year after promulgation. DeFi: non-intermediated smart-contract transactions excluded, controlled arrangements in scope.",
      "sources": [
        "https://www.bkl.co.kr/newsLetter/itemUrl.do?itemNo=6880",
        "https://www.lawtimes.co.kr/news/articleView.html?idxno=230553",
        "https://www.fsc.go.kr/eng/pr010101/88214"
      ]
    }
  },
  {
    "code": "AE",
    "warning": "Verify reported decree commencement.",
    "proposal": {
      "status": "active",
      "instruments": "CBUAE Payment Token Services Regulation Circular 2/2024",
      "effective": "2024-08-31",
      "regulator": "CBUAE",
      "development": "Dirham tokens licensed; foreign tokens registered, payment use restricted",
      "summary": "CBUAE Payment Token Services Regulation (Circular 2/2024, in force 31 Aug 2024 per Rulebook): dirham payment tokens only by CBUAE-licensed issuers, issued only to UAE residents, usable for merchant payments; foreign payment tokens need CBUAE registration and may be used as payment only to buy virtual assets/derivatives, not goods/services. Algorithmic stablecoins and privacy tokens prohibited. Federal Decree-Law 6/2025 (effective 16 Sep 2025 reported) clarifies CBUAE perimeter.",
      "sources": [
        "https://rulebook.centralbank.ae/en/entiresection/5731",
        "https://rulebook.centralbank.ae/en/rulebook/article-12-restrictions-payment-tokens"
      ]
    }
  },
  {
    "code": "AE-ADGM",
    "warning": "",
    "proposal": {
      "status": "active",
      "instruments": "FSRA Fiat-Referenced Tokens framework",
      "effective": "Dec 2024; expanded 2026-01-01",
      "regulator": "FSRA",
      "development": "Accepted FRT list 2026-11-25; DeFi guidance consultation Oct 2026",
      "summary": "FSRA Fiat-Referenced Token regime: issuance Dec 2024, expanded 1 Jan 2026 to regulated activities involving FRTs and Accepted FRTs list (25 Nov 2026). Dirham-referenced issuance not permitted in ADGM (CBUAE matter); foreign-currency (USD/EUR) focus. ADGM acceptance does not authorise mainland payment use. DeFi risk-management guidance consulted Oct 2026.",
      "sources": [
        "https://www.adgm.com/media/announcements/adgm-fsra-finalises-regulatory-framework-for-regulated-activities-involving-fiat-referenced-tokens"
      ]
    }
  },
  {
    "code": "AE-DIFC",
    "warning": "Verify reported suitable tokens.",
    "proposal": {
      "status": "active",
      "instruments": "DFSA Crypto Token regime, Fiat Crypto Tokens",
      "effective": "2022; updated 2026-01-12",
      "regulator": "DFSA",
      "development": "Definitional amendments effective 2027-01-01",
      "summary": "DFSA Crypto Token regime (2022), Fiat Crypto Tokens subject to DFSA suitability approval for use in DIFC; updated framework 12 Jan 2026 (firm-led suitability for general crypto tokens). DFSA controls use by authorised firms, not CBUAE-style issuer licensing. Definitional amendments (reserves exclusively referenced currency/assets) effective 1 Jan 2027. Suitable tokens reported EURC/USDC/RLUSD (foreign currency); no dirham route.",
      "sources": [
        "https://www.dfsa.ae/news/dfsa-implements-major-updates-crypto-token-regulatory-framework-enhancing-market-integrity-and-supporting-innovation-difc",
        "https://www.dfsa.ae/news/dfsa-publishes-amendments-crypto-and-investment-token-definitions"
      ]
    }
  },
  {
    "code": "AE-DUB",
    "warning": "",
    "proposal": {
      "status": "active",
      "instruments": "Dubai Law No.4/2022; Issuance Rulebook Annex 1 FRVA",
      "effective": "FRVA Sep 2023; current 2025-06-19",
      "regulator": "VARA",
      "development": "Issuance guidance 2026-04-09",
      "summary": "Dubai Law No.4/2022; Virtual Asset Issuance Rulebook Annex 1: fiat-referenced virtual assets Category 1, VARA licence + token approval, non-dirham only (AED issuance sole CBUAE purview). Current rulebook effective 19 Jun 2025, guidance 9 Apr 2026. FRVA status does not override federal merchant-payment restriction. Identifiable DeFi operators licensable by activity.",
      "sources": [
        "https://rulebooks.vara.ae/rulebook/virtual-asset-issuance-rulebook",
        "https://www.vara.ae/en/news/vara-issues-updated-activity-rulebooks-to-strengthen-market-integrity-and-risk-oversight/"
      ]
    }
  },
  {
    "code": "TH",
    "warning": "BOT stablecoin paper is corroborated by secondary sources only. Obtain official BOT source.",
    "proposal": {
      "status": "developing",
      "instruments": "Emergency Decree on Digital Asset Businesses 2018",
      "effective": "2018-05-14",
      "regulator": "SEC, BOT",
      "development": "SEC stablecoin transfer consultation Nov 2026; BOT THB-stablecoin hearing Oct-Nov 2026",
      "summary": "Digital-asset businesses licensed under Emergency Decree 2018 (SEC/Ministry of Finance); crypto payment facilitation prohibited since 1 Apr 2022. Late 2026 parallel consultations: SEC stablecoin transfer controls (consultation 12 Nov 2026, THB 5m daily caps proposed) and BOT THB-stablecoin issuer/wallet principles (hearing 19 Oct–17 Nov 2026, 100% bank-deposit backing proposed; BOT official URL not retrieved, flag). Neither in force. Further details of the BOT proposal are corroborated by secondary sources only and await the official text.",
      "sources": [
        "https://www.sec.or.th/EN/Pages/News_Detail.aspx?Lang=EN&NewsNo=253&NewsYear=2026&SECID=13562"
      ]
    }
  },
  {
    "code": "MY",
    "warning": "",
    "proposal": {
      "status": "developing",
      "instruments": "CMSA 2007; Prescription Order 2019",
      "effective": "2019-01-15",
      "regulator": "SC, BNM",
      "development": "BNM ringgit-stablecoin discussion paper 2026-12-01",
      "summary": "Digital assets largely securities under CMSA 2007 / Prescription Order 2019 (SC DAX regime, revised guidelines effective 20 May 2026). No BNM-regulated stablecoin yet: BNM discussion paper on ringgit stablecoins 1 Dec 2026 proposes approval, 100% reserves, par redemption, wholesale-first, no interest; feedback by 14 Mar 2027. DAIH pilots testing ringgit stablecoins/tokenised deposits.",
      "sources": [
        "https://www.bnm.gov.my/news/discussion-paper-on-regulatory-approach-to-malaysian-ringgit-denominated-stablecoins/"
      ]
    }
  },
  {
    "code": "ID",
    "warning": "Law 4/2026 and related claims are corroborated by secondary sources only. Obtain official law.",
    "proposal": {
      "status": "developing",
      "instruments": "P2SK Law 4/2023; POJK 27/2024, 23/2025",
      "effective": "OJK supervision 2025-01-10",
      "regulator": "OJK, BI",
      "development": "Roadmap 2026-12-11; rupiah-stablecoin rules targeted Q1 2027",
      "summary": "OJK supervises crypto as digital financial assets since 10 Jan 2025 (P2SK Law, POJK 27/2024 as amended 23/2025); stablecoins tradable, not legal tender/payment. Rupiah-stablecoin issuer rules pending, targeted Q1 2027 per OJK roadmap reporting 11 Dec 2026. Law No.4/2026 stablecoin category secondary-only, flag. Reporting describes transaction use subject to exchange recommendation and OJK approval, with direct payment barred; official law text remains unverified.",
      "sources": [
        "https://ojk.go.id/en/berita-dan-kegiatan/siaran-pers/Pages/Bappebti-Transfers-Regulation-and-Supervision-Duties-on-Digital-Financial-Assets-Crypto-Assets-and-Derivatives-to-OJK-BI.aspx"
      ]
    }
  },
  {
    "code": "PH",
    "warning": "BSP memorandum M-2025-031 continues the VASP moratorium from 1 September 2025. Verify primary instrument before approval.",
    "proposal": {
      "status": "active",
      "instruments": "BSP Circular 1108 (2021); SEC MC 04/05-2025",
      "effective": "SEC rules 2025-07-05",
      "regulator": "BSP, SEC",
      "development": "BSP listing memo M-2026-023 Jun 2026",
      "summary": "BSP VASP licensing (Circular 1108, 2021) + SEC CASP rules MC 04/05-2025 effective 5 Jul 2025. No stablecoin issuer licensing/reserve/redemption statute. BSP listing memo M-2026-023 (reported signed 5 Jun 2026) tightens token listing incl. pegged-token reserve review, bans privacy-coin listing. BSP Memorandum M-2025-031 continued the moratorium on new VASP licences from 1 Sep 2025, subject to reassessment.",
      "sources": [
        "https://www.bsp.gov.ph/Regulations/Issuances/2026/M-2026-023.pdf"
      ]
    }
  },
  {
    "code": "VN",
    "warning": "No pilot licence announced as of December 2026 checks. Recheck current position before approval.",
    "proposal": {
      "status": "restrictive",
      "instruments": "Digital Technology Industry Law 71/2025; Resolution 05/2025 pilot",
      "effective": "Law 2026-01-01; pilot 2025-09-09",
      "regulator": "MoF, SBV",
      "development": "No pilot licence announced as of late 2026 checks",
      "summary": "Digital Technology Industry Law effective 1 Jan 2026; Resolution 05/2025 five-year crypto pilot effective 9 Sep 2025: max 5 licensed providers, VND settlement, new domestic crypto must be backed by real assets other than securities/fiat and offered only to foreigners — effectively barring domestic fiat stablecoin issuance; crypto not for payment. No pilot licence announced as of checks on 9–21 Dec 2026. Circular 165/2026 took effect 18 Dec 2026; the licensing completion window runs to May 2027.",
      "sources": [
        "https://en.baochinhphu.vn/print/law-on-digital-technology-industry-approved-111250614143640329.htm"
      ]
    }
  },
  {
    "code": "IN",
    "warning": "Recheck reported paper status.",
    "proposal": {
      "status": "none",
      "instruments": "VDA tax/AML only (Finance Act 2022; PMLA notification 2023)",
      "effective": "—",
      "regulator": "No designated regulator; RBI/FIU",
      "development": "RBI anti-stablecoin speech 2025-12-12",
      "summary": "No stablecoin law/issuer regime/designated regulator. VDA tax (30%/1% TDS) and PMLA/FIU registration apply. RBI opposed to private stablecoins (speech 12 Dec 2025), promotes e-rupee. Discussion paper unpublished as of late 2026 reporting.",
      "sources": [
        "https://rbi.org.in/SCRIPTS/BS_SpeechesView.aspx?Id=1538"
      ]
    }
  },
  {
    "code": "CN",
    "warning": "",
    "proposal": {
      "status": "restrictive",
      "instruments": "PBOC Yinfa [2026] No.42",
      "effective": "2026-02-06",
      "regulator": "PBOC + 7 agencies",
      "development": "Ban extended expressly to stablecoins/RWA tokenisation",
      "summary": "Virtual currencies incl. stablecoins not legal tender; related business illegal financial activity. PBOC Yinfa [2026] No.42 (6 Feb 2026, 8 agencies) replaces 2021 notice, expressly extends to stablecoins/RWA tokenisation: no RMB-pegged stablecoin issuance overseas without approval. e-CNY is state alternative. HK regime does not apply on mainland.",
      "sources": [
        "https://www.pbc.gov.cn/en/3688110/3688172/2026/2026021316112965382/index.html"
      ]
    }
  },
  {
    "code": "TW",
    "warning": "",
    "proposal": {
      "status": "adopted",
      "instruments": "Virtual Asset Service Act",
      "effective": "Promulgated 2026-07-22, commencement TBD (Q1 2027 earliest indicated)",
      "regulator": "FSC, CBC consent",
      "development": "Draft stablecoin issuance regs Nov 2026",
      "summary": "Virtual Asset Service Act passed 30 Jun 2026, promulgated 22 Jul 2026, commencement by Executive Yuan (FSC indicated Q1 2027 earliest): stablecoin issuance FSC permission + central bank consent, full reserves in trust, par redemption, no yield. Draft issuance regulations Nov 2026 (bank/FHC-linked issuers, NT$300m non-bank capital proposed). AML registration applies meanwhile.",
      "sources": [
        "https://www.fsc.gov.tw/en/home.jsp?id=54&parentpath=0&mcustomize=multimessage_view.jsp&dataserno=202611180001&dtable=News"
      ]
    }
  },
  {
    "code": "CA",
    "warning": "Assent day reported confirmed as 26 March 2026. Verify the official Act before approval.",
    "proposal": {
      "status": "adopted",
      "instruments": "Stablecoin Act (Bill C-15)",
      "effective": "Assented Mar 2026; intended fall 2027",
      "regulator": "Bank of Canada",
      "development": "Draft regulations consultation to 2026-12-23",
      "summary": "Stablecoin Act (Bill C-15) assented 26 Mar 2026, Bank of Canada registration for non-financial-institution fiat-backed issuers, 1:1 HQLA reserves, par redemption, no yield. Draft regulations consulted 24 Oct–23 Dec 2026; intended effect fall 2027.",
      "sources": [
        "https://gazette.gc.ca/rp-pr/p1/2026/2026-10-24/html/reg1-eng.html",
        "https://www.canada.ca/en/department-finance/programs/financial-sector-policy/canadas-stablecoin-framework.html"
      ]
    }
  },
  {
    "code": "AU",
    "warning": "Act gives commencement 8 April 2027. ASIC roadmap says 9 April 2027. Verify discrepancy before approval. Platform rules only.",
    "proposal": {
      "status": "adopted",
      "instruments": "Digital Assets Framework Act 2026; payments licensing reform",
      "effective": "Digital Assets Framework Act 8 Apr 2027 (ASIC roadmap says 9 Apr); payment stablecoin reforms remain draft.",
      "regulator": "ASIC, Treasury/APRA proposed",
      "development": "ASIC CP 392 Oct 2026",
      "summary": "Digital Assets Framework Act 2026: digital asset/tokenised custody platforms need AFSL, commences 8 Apr 2027 under the Act (ASIC roadmap says 9 Apr), licence applications by 7 Oct 2027. Payment stablecoins as tokenised stored-value facilities still in payments-licensing draft reform, not law. ASIC INFO 225: stablecoins may already be financial products.",
      "sources": [
        "https://www.asic.gov.au/regulatory-resources/find-a-document/consultations/cp-392-digital-asset-law-reform-implementation-proposed-standards-and-guidance",
        "https://treasury.gov.au/policy-topics/banking-and-finance/payments-licensing-reforms",
        "https://www.legislation.gov.au/C2026A00038/asmade/2026-04-08/text/original/epub/OEBPS/document_1/document_1.html"
      ]
    }
  },
  {
    "code": "BR",
    "warning": "Resolutions 519, 520 and 521 corroborated by secondary sources only. Obtain direct official texts.",
    "proposal": {
      "status": "active",
      "instruments": "Law 14,478/2022; BCB Resolutions 519-521",
      "effective": "Resolutions 2026-02-02",
      "regulator": "BCB, CVM",
      "development": "Incumbent filing deadline 2026-10-30",
      "summary": "Law 14,478/2022 + BCB Resolutions 519–521 in force 2 Feb 2026: VASP authorisation, governance/segregation, stablecoin/crypto in FX regime. No standalone issuer reserve/redemption statute identified; dedicated bill PL 4,308/2024 reported open. Official BCB resolution texts not retrieved, flag. Reporting parts of Resolution 521 commenced 4 May 2026, according to secondary sources.",
      "sources": [
        "https://www.bcb.gov.br/content/financialstability/Brazilian_Prudential_Financial_Regulation_Docs/ResolutionBCB277.pdf"
      ]
    }
  },
  {
    "code": "ZA",
    "warning": "",
    "proposal": {
      "status": "none",
      "instruments": "FAIS crypto asset declaration 2022",
      "effective": "2022-10-19",
      "regulator": "FSCA, SARB",
      "development": "SARB/FSCA joint communication May 2026",
      "summary": "Crypto assets FAIS financial products since 19 Oct 2022, FSCA CASP licensing; no stablecoin issuer authorisation/reserve/redemption regime. SARB/FSCA May 2026: crypto for domestic payments not money/funds under NPS Act, not legal tender; rand stablecoins under analysis, foreign-pegged unlikely for domestic payment. Draft capital-flow/e-money reforms not in force.",
      "sources": [
        "https://www.resbank.co.za/content/dam/sarb/what-we-do/payments-and-settlements/pem/dialogues/2025/Authorisation%20Framework%20-%20%20for%20publication%20-%2014%20November%202025.pdf"
      ]
    }
  },
  {
    "code": "NG",
    "warning": "CBN figures reported confirmed in the cited regulations. Verify primary text before approval.",
    "proposal": {
      "status": "active",
      "instruments": "ISA 2025; CBN Non-Security Virtual Assets Regulations",
      "effective": "CBN regs 2026-11-05",
      "regulator": "SEC, CBN",
      "development": "Class 1/2 stablecoin licensing; algorithmic banned",
      "summary": "SEC regulates security virtual assets under ISA 2025. CBN Non-Security Virtual Assets Regulations effective 5 Nov 2026 require Class 1 naira issuer capital of ₦10bn, Class 2 foreign-currency issuer capital of ₦15bn and other VASP capital of ₦1bn. Reserves are at least 100% plus a 2% buffer, with Class 1 holding at least 20% of reserves as a non-interest-bearing CBN deposit. Redemption is at par by the next business day with no standard fee. Algorithmic stablecoins are banned.",
      "sources": [
        "https://www.cbn.gov.ng/Out/2026/CCD/REGULATIONS%20FOR%20THE%20OPERATIONS%20OF%20NON-SECURITY%20VIRTUAL%20ASSETS%20IN%20NIGERIA.pdf"
      ]
    }
  }
]
$baseline$::jsonb) as f(code text,proposal jsonb,warning text)
on conflict do nothing;
commit;
