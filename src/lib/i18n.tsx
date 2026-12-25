"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type Language = "en" | "hi";

const DICT: Record<string, { en: string; hi: string }> = {
  statutoryBasis: { en: "Statutory basis:", hi: "वैधानिक आधार:" },
  statutoryBody: {
    en: "Rule 65(3)(1)(a)–(g) particulars · Rule 65(3)(h) separate H1 register, 3 years · Rule 65(2) Registered Pharmacist supervises supply · Rule 65(10) prescription contents · Rule 65(11) dispense once only. Serial number prescription par bhi likha jata hai.",
    hi: "नियम 65(3)(1)(a)–(g) विवरण · नियम 65(3)(h) अलग H1 रजिस्टर, 3 वर्ष · नियम 65(2) पंजीकृत फार्मासिस्ट आपूर्ति की निगरानी करता है · नियम 65(10) प्रिस्क्रिप्शन की विषय-वस्तु · नियम 65(11) केवल एक बार वितरण। सीरियल नंबर प्रिस्क्रिप्शन पर भी लिखा जाता है।",
  },
  entryDrugHint: {
    en: "Drug chunein — schedule auto-detect hoga (51 H1 + 16 X).",
    hi: "दवा चुनें — शेड्यूल स्वतः पहचाना जाएगा (51 H1 + 16 X)।",
  },
  entrySummary: { en: "Entry Summary", hi: "एंट्री सारांश" },
  serialAutoLabel: { en: "(a) Serial No. — auto, gap-free", hi: "(a) सीरियल नं. — ऑटो, गैप-फ्री" },
  gapFree: { en: "Gap-free", hi: "गैप-फ्री" },
  photoPickHint: { en: "Photo lein ya file choose karein", hi: "फोटो लें या फ़ाइल चुनें" },
  photoMetaHint: { en: "JPG / PNG · Max 10 MB · Offline bhi kaam karega", hi: "JPG / PNG · अधिकतम 10 MB · ऑफ़लाइन भी काम करेगा" },
  photoRetake: { en: "Tap to retake", hi: "बदलने के लिए टैप करें" },
  mfrMandatoryNote: {
    en: "Schedule C, H & H1 drugs ke liye mandatory.",
    hi: "अनुसूची C, H और H1 दवाओं के लिए अनिवार्य।",
  },
  signatureNote: {
    en: "Signature print par liya jayega — Rule 65(3)(1)(g).",
    hi: "हस्ताक्षर प्रिंट पर लिया जाएगा — नियम 65(3)(1)(g)।",
  },
  pharmacist: { en: "Dispensing Pharmacist", hi: "वितरण करने वाला फार्मासिस्ट" },
  retentionTitle: { en: "Retention Countdown", hi: "रिटेंशन काउंटडाउन" },
  retentionDesc: {
    en: "H1 = 3 saal (Rule 65(3)(h)) · X register ≥2 saal (65(7)) · X Rx copy 2 saal (65(9)(a)).",
    hi: "H1 = 3 वर्ष (नियम 65(3)(h)) · X रजिस्टर ≥2 वर्ष (65(7)) · X Rx कॉपी 2 वर्ष (65(9)(a))।",
  },
  xClosingTitle: { en: "Schedule X — Closing Balance", hi: "अनुसूची X — क्लोज़िंग बैलेंस" },
  xClosingDesc: { en: "Opening + Received − Supplied, automatic.", hi: "ओपनिंग + प्राप्त − सप्लाई, स्वतः।" },
  daysLeft: { en: "days left", hi: "दिन शेष" },
  entrySaveHint: { en: "Serial assign hoga save par", hi: "सहेजने पर सीरियल मिलेगा" },

  retentionRule: { en: "⏳ Retention: 3 years — Rule 65(3)(h)", hi: "⏳ रिटेंशन: 3 वर्ष — नियम 65(3)(h)" },
  retentionDeleteLock: {
    en: "Ye entry {d} tak delete nahi ho sakti.",
    hi: "यह एंट्री {d} तक डिलीट नहीं हो सकती।",
  },
  chkSerial: { en: "(a) Serial auto-assigned, gap-free", hi: "(a) सीरियल ऑटो-असाइन, गैप-फ्री" },
  chkDate: { en: "(b) Date of supply", hi: "(b) आपूर्ति की तिथि" },
  chkPrescriber: { en: "(c) Prescriber name & address", hi: "(c) प्रिस्क्राइबर का नाम और पता" },
  chkPatient: { en: "(d) Patient name & address", hi: "(d) मरीज़ का नाम और पता" },
  chkDrug: { en: "(e) Drug + quantity + unit", hi: "(e) दवा + मात्रा + इकाई" },
  chkMfr: { en: "(f) Manufacturer · Batch · Expiry", hi: "(f) निर्माता · बैच · एक्सपायरी" },
  chkPhotoOn: { en: "Prescription photo attached", hi: "प्रिस्क्रिप्शन फोटो संलग्न" },
  chkPhotoOff: { en: "Prescription photo — attach karein", hi: "प्रिस्क्रिप्शन फोटो — संलग्न करें" },
  chkSignature: { en: "(g) Pharmacist signature — print par", hi: "(g) फार्मासिस्ट हस्ताक्षर — प्रिंट पर" },
  serialPending: { en: "Serial assign hoga save par", hi: "सहेजने पर सीरियल मिलेगा" },
  serialStampedNote: {
    en: "Rule 65(3)(1): entry ka serial number prescription par bhi likhna hai.",
    hi: "नियम 65(3)(1): एंट्री का सीरियल नंबर प्रिस्क्रिप्शन पर भी लिखना है।",
  },
  ctrlEnterSave: { en: "to save", hi: "सहेजने के लिए" },
  // Sidebar / shell
  navRegisterGroup: { en: "Register", hi: "रजिस्टर" },
  navOverviewGroup: { en: "Overview", hi: "झलक" },
  navNewEntry: { en: "New Entry", hi: "नई एंट्री" },
  navRegister: { en: "Register", hi: "रजिस्टर" },
  navXStock: { en: "Schedule X Stock", hi: "अनुसूची X स्टॉक" },
  navPrint: { en: "Print Preview", hi: "प्रिंट प्रीव्यू" },
  navDashboard: { en: "Dashboard", hi: "डैशबोर्ड" },
  complianceRegister: { en: "Compliance Register", hi: "अनुपालन रजिस्टर" },
  offlineSynced: { en: "Offline-first · Synced", hi: "ऑफ़लाइन-फर्स्ट · सिंक्ड" },
  registeredPharmacist: { en: "Registered Pharmacist", hi: "पंजीकृत फार्मासिस्ट" },
  home: { en: "Home", hi: "होम" },

  // Dashboard
  dashTitle: { en: "Dashboard", hi: "डैशबोर्ड" },
  dashWelcome: { en: "Welcome to", hi: "स्वागत है" },
  dashLoading: { en: "Loading register…", hi: "रजिस्टर लोड हो रहा है…" },
  dashH1Entries: { en: "H1 entries this month", hi: "इस महीने की H1 एंट्री" },
  dashSerialGap: { en: "Missing serial number", hi: "छूटा हुआ सीरियल नंबर" },
  dashNoGaps: { en: "All serial numbers in order", hi: "सभी सीरियल नंबर क्रम में हैं" },
  dashXEntries: { en: "Schedule X movements", hi: "अनुसूची X स्टॉक रिकॉर्ड" },
  dashRetention: { en: "Records ending 3-year hold soon", hi: "3 वर्ष पूरे होने वाले रिकॉर्ड" },
  dashViewRegister: { en: "Open H1 Register", hi: "H1 रजिस्टर खोलें" },
  dashVerifyNow: { en: "Check Serials", hi: "सीरियल जाँचें" },
  dashOpenLedger: { en: "Open X Ledger", hi: "X लेज़र खोलें" },
  dashReviewRetention: { en: "Review Records", hi: "रिकॉर्ड देखें" },
  dashQuickActions: { en: "Daily Tasks", hi: "रोज़ के काम" },
  dashFlowTitle: { en: "How to use DeepH1X — 3 simple steps", hi: "DeepH1X कैसे चलाएँ — 3 आसान कदम" },
  dashStep1Title: { en: "1. Add H1 Entry", hi: "1. H1 एंट्री जोड़ें" },
  dashStep1Desc: { en: "Record drug, doctor, patient & prescription photo when selling.", hi: "दवा बेचते समय दवा, डॉक्टर, मरीज़ और पर्ची की फोटो दर्ज करें।" },
  dashStep2Title: { en: "2. Track X Stock", hi: "2. X स्टॉक देखें" },
  dashStep2Desc: { en: "Record received and sold Schedule X stock — never goes negative.", hi: "प्राप्त और बेचा गया शेड्यूल X स्टॉक दर्ज करें — स्टॉक माइनस नहीं होगा।" },
  dashStep3Title: { en: "3. Print & Sign Register", hi: "3. रजिस्टर प्रिंट और साइन करें" },
  dashStep3Desc: { en: "Save as A4 PDF or print for the Drug Inspector.", hi: "ड्रग इंस्पेक्टर के लिए A4 PDF सहेजें या प्रिंट निकालें।" },
  dashEmptyH1: { en: "No H1 entries yet — click 'Add H1 Entry' above to start.", hi: "अभी कोई H1 एंट्री नहीं है — शुरू करने के लिए ऊपर 'H1 एंट्री जोड़ें' पर क्लिक करें।" },
  dashEmptyX: { en: "No Schedule X stock entries yet.", hi: "अभी कोई शेड्यूल X स्टॉक एंट्री नहीं है।" },
  qaNewEntry: { en: "New H1 Entry", hi: "नई H1 एंट्री" },
  qaNewEntryDesc: { en: "Rule 65(3)(1) supply entry in under 1 minute", hi: "नियम 65(3)(1) के अनुसार 1 मिनट में एंट्री" },
  qaX: { en: "Schedule X Stock", hi: "अनुसूची X स्टॉक" },
  qaXDesc: { en: "Opening + Received − Supplied balance", hi: "ओपनिंग + प्राप्त − सप्लाई का लाइव बैलेंस" },
  qaPrint: { en: "Print Register", hi: "रजिस्टर प्रिंट करें" },
  qaPrintDesc: { en: "A4 landscape register & Save as PDF", hi: "A4 लैंडस्केप रजिस्टर और PDF डाउनलोड" },
  qaGap: { en: "H1 Register & Gaps", hi: "H1 रजिस्टर और गैप जाँच" },
  qaGapDesc: { en: "Search entries, export CSV & check serial order", hi: "एंट्री खोजें, CSV निर्यात और सीरियल क्रम जाँचें" },

  // Entry form
  entryTitle: { en: "New H1 Entry", hi: "नई H1 एंट्री" },
  entrySubtitle: { en: "Fields Rule 65(3)(1)(a)–(g) ke order mein — supply ke time hi entry karein.", hi: "फ़ील्ड नियम 65(3)(1)(a)–(g) के क्रम में — आपूर्ति के समय ही एंट्री करें।" },
  viewRegister: { en: "View Register", hi: "रजिस्टर देखें" },
  printRegister: { en: "Print Register", hi: "रजिस्टर प्रिंट करें" },
  secSerial: { en: "(a) Serial No. — auto, gap-free", hi: "(a) सीरियल नं. — ऑटो, गैप-फ्री" },
  secDate: { en: "(b) Date of Supply", hi: "(b) आपूर्ति की तिथि" },
  secPrescriber: { en: "(c) Prescriber", hi: "(c) प्रिस्क्राइबर" },
  secPatient: { en: "(d) Patient", hi: "(d) मरीज़" },
  secDrug: { en: "(e) Drug & Quantity", hi: "(e) दवा और मात्रा" },
  secMfr: { en: "(f) Manufacturer · Batch · Expiry", hi: "(f) निर्माता · बैच · एक्सपायरी" },
  secPhoto: { en: "(g) Pharmacist & Prescription Photo", hi: "(g) फार्मासिस्ट और प्रिस्क्रिप्शन फोटो" },
  lblDate: { en: "Date of supply", hi: "आपूर्ति की तिथि" },
  lblPrescriberName: { en: "Prescriber name", hi: "प्रिस्क्राइबर का नाम" },
  lblPrescriberAddress: { en: "Prescriber address", hi: "प्रिस्क्राइबर का पता" },
  lblPrescriberReg: { en: "Prescriber reg. no. (optional)", hi: "प्रिस्क्राइबर रजि. नं. (वैकल्पिक)" },
  lblPatientName: { en: "Patient name", hi: "मरीज़ का नाम" },
  lblPatientAddress: { en: "Patient address", hi: "मरीज़ का पता" },
  lblDrug: { en: "Drug name (brand)", hi: "दवा का नाम (ब्रांड)" },
  lblQty: { en: "Quantity", hi: "मात्रा" },
  lblUnit: { en: "Unit", hi: "इकाई" },
  lblManufacturer: { en: "Manufacturer", hi: "निर्माता" },
  lblBatch: { en: "Batch no.", hi: "बैच नं." },
  lblExpiry: { en: "Expiry (month–year)", hi: "एक्सपायरी (माह–वर्ष)" },
  lblBill: { en: "Bill no. (optional)", hi: "बिल नं. (वैकल्पिक)" },
  saveEntry: { en: "Save Entry", hi: "एंट्री सहेजें" },
  saveAndNew: { en: "Save & New", hi: "सहेजें और नई" },
  cancel: { en: "Cancel", hi: "रद्द करें" },
  rxPhotoTitle: { en: "Prescription Photo", hi: "प्रिस्क्रिप्शन फोटो" },
  rxPhotoDesc: { en: "Photo entry ke saath permanently attach hogi.", hi: "फोटो एंट्री के साथ स्थायी रूप से जुड़ जाएगी।" },
  serialStamped: { en: "Serial number prescription par likha gaya", hi: "सीरियल नंबर प्रिस्क्रिप्शन पर लिखा गया" },

  // X stock
  xTitle: { en: "Schedule X — Stock Ledger", hi: "अनुसूची X — स्टॉक लेज़र" },
  xSubtitle: { en: "Bound, serially page-numbered register. Har drug ke alag-alag page.", hi: "बाउंड, सीरियल पेज-नंबर वाला रजिस्टर। हर दवा का अलग पेज।" },
  xPrintPages: { en: "Print Drug Pages", hi: "ड्रग पेज प्रिंट करें" },
  xAddEntry: { en: "Add Entry", hi: "एंट्री जोड़ें" },
  xOpening: { en: "Opening Balance", hi: "ओपनिंग बैलेंस" },
  xReceived: { en: "+ Received (Purchases)", hi: "+ प्राप्त (खरीद)" },
  xSupplied: { en: "− Supplied (Sales)", hi: "− सप्लाई (बिक्री)" },
  xClosing: { en: "Closing Balance", hi: "क्लोज़िंग बैलेंस" },
  xFormTitle: { en: "Add Schedule X Entry — 10 Particulars", hi: "अनुसूची X एंट्री जोड़ें — 10 विवरण" },
  xReceivedBtn: { en: "Received (Purchase) — (ii)", hi: "प्राप्त (खरीद) — (ii)" },
  xSuppliedBtn: { en: "Supplied (Sale) — (iv)", hi: "सप्लाई (बिक्री) — (iv)" },
  xRetail: { en: "Retail — Prescription (65(9)(a))", hi: "रिटेल — प्रिस्क्रिप्शन (65(9)(a))" },
  xWrittenOrder: { en: "Institution — Written Order (65(9)(b))", hi: "संस्थान — लिखित आदेश (65(9)(b))" },
  xRecordEntry: { en: "Record Entry", hi: "एंट्री दर्ज करें" },
  xRecording: { en: "Recording…", hi: "दर्ज हो रहा है…" },
  xNoEntries: { en: "Abhi koi X entry nahi hai.", hi: "अभी कोई X एंट्री नहीं है।" },
  xDate: { en: "Date of Transaction", hi: "लेन-देन की तिथि" },
  xDrugName: { en: "Name of Drug", hi: "दवा का नाम" },
  xQtyRec: { en: "Quantity Received", hi: "प्राप्त मात्रा" },
  xQtySup: { en: "Quantity Supplied", hi: "सप्लाई मात्रा" },
  xSupplierName: { en: "Supplier Name", hi: "आपूर्तिकर्ता का नाम" },
  xSupplierAddr: { en: "Supplier Address", hi: "आपूर्तिकर्ता का पता" },
  xSupplierLic: { en: "Supplier Licence No.", hi: "आपूर्तिकर्ता लाइसेंस नं." },
  xPatientName: { en: "Patient / Purchaser Name", hi: "मरीज़ / खरीदार का नाम" },
  xPatientAddr: { en: "Patient / Purchaser Address", hi: "मरीज़ / खरीदार का पता" },
  xRxRef: { en: "Prescription Reference No.", hi: "प्रिस्क्रिप्शन संदर्भ नं." },
  xWoRef: { en: "Written Order Reference", hi: "लिखित आदेश संदर्भ" },
  xBatch: { en: "Batch No. / Lot No.", hi: "बैच नं. / लॉट नं." },
  xBill: { en: "Bill No.", hi: "बिल नं." },
  xBillDate: { en: "Bill Date", hi: "बिल तिथि" },

  // Register
  regTitle: { en: "Schedule H1 Register", hi: "अनुसूची H1 रजिस्टर" },
  regSubtitle: { en: "Date range, drug ya patient se filter karein — jo dikhega, wahi print hoga.", hi: "तिथि सीमा, दवा या मरीज़ से फ़िल्टर करें — जो दिखेगा, वही प्रिंट होगा।" },
  exportCSV: { en: "Export CSV", hi: "CSV निर्यात" },
  regFrom: { en: "From", hi: "से" },
  regTo: { en: "To", hi: "तक" },
  regDrug: { en: "Drug", hi: "दवा" },
  regSearch: { en: "Search", hi: "खोजें" },
  regAllDrugs: { en: "All drugs", hi: "सभी दवाएँ" },
  regShowing: { en: "Showing", hi: "दिखा रहे हैं" },
  regOf: { en: "of", hi: "में से" },
  regEntries: { en: "entries", hi: "एंट्री" },
  regGapTitle: { en: "Missing serial number found", hi: "सीरियल नंबर छूटा हुआ मिला" },
  regVerify: { en: "Check →", hi: "जाँचें →" },
  regNoResults: { en: "No entries found for this filter.", hi: "इस फ़िल्टर में कोई एंट्री नहीं मिली।" },
  regSynced: { en: "Synced", hi: "सिंक्ड" },

  // Print
  printTitle: { en: "Print Preview — A4 Landscape", hi: "प्रिंट प्रीव्यू — A4 लैंडस्केप" },
  printSubtitle: {
    en: "Official Schedule H1 register in Rule 65(3)(1)(a)–(g) column order. Every printed page includes your pharmacy header, licence no. and signature lines.",
    hi: "नियम 65(3)(1)(a)–(g) के क्रम में आधिकारिक अनुसूची H1 रजिस्टर। हर पेज पर फार्मेसी का नाम, लाइसेंस नंबर और हस्ताक्षर लाइनें शामिल हैं।",
  },
  saveAsPdf: { en: "Save as PDF", hi: "PDF के रूप में सहेजें" },
  printBtn: { en: "Print (Ctrl+P)", hi: "प्रिंट करें (Ctrl+P)" },
  printNoEntries: { en: "No entries in this date range.", hi: "इस तिथि सीमा में कोई एंट्री नहीं है।" },
  printPdfTip: {
    en: "Tip: After clicking Save as PDF, choose Destination → Save as PDF and Layout → Landscape.",
    hi: "टिप: 'PDF के रूप में सहेजें' पर क्लिक करके Destination में 'Save as PDF' और Layout में 'Landscape' चुनें।",
  },
  printThisMonth: { en: "This month", hi: "इस महीने" },
  printLast30: { en: "Last 30 days", hi: "पिछले 30 दिन" },
  printAll: { en: "All entries", hi: "सभी एंट्री" },
  printEntriesLabel: { en: "entries", hi: "एंट्री" },
  printMobileNote: {
    en: "Mobile card preview below. Tap Print or Save as PDF for the full A4 landscape register table.",
    hi: "नीचे मोबाइल कार्ड प्रीव्यू है। पूरी A4 लैंडस्केप रजिस्टर तालिका के लिए प्रिंट या PDF बटन दबाएँ।",
  },

  // Owner check & connection status
  navOwner: { en: "Owner check", hi: "मालिक जाँच" },
  navGuide: { en: "How to Use", hi: "कैसे इस्तेमाल करें" },
  guideBadge: { en: "User Guide · Rule 65", hi: "उपयोग गाइड · नियम 65" },
  guideTitle: { en: "How DeepH1X Works", hi: "DeepH1X कैसे काम करता है" },
  guideSubtitle: {
    en: "A simple visual guide for pharmacists and staff. Follow the 4 steps below — no technical knowledge needed.",
    hi: "फार्मासिस्ट और स्टाफ के लिए आसान विज़ुअल गाइड। नीचे दिए गए 4 कदम अपनाएँ — किसी तकनीकी जानकारी की ज़रूरत नहीं।",
  },
  guideFlowTitle: { en: "Daily Workflow (Step by Step)", hi: "रोज़ाना का काम (कदम दर कदम)" },
  guideStepLabel: { en: "Step", hi: "कदम" },
  guideS1Title: { en: "Add Medicine Sale", hi: "दवा की बिक्री जोड़ें" },
  guideS1Desc: {
    en: "Type the drug name — the app auto-detects Schedule H1 or X and creates the next gap-free serial number.",
    hi: "दवा का नाम लिखें — ऐप स्वतः H1 या X पहचान लेगा और अगला सीरियल नंबर बना देगा।",
  },
  guideS1Cta: { en: "Open New Entry", hi: "नई एंट्री खोलें" },
  guideS2Title: { en: "Attach Prescription Photo", hi: "पर्ची की फोटो लगाएँ" },
  guideS2Desc: {
    en: "Snap or upload the prescription photo. Even with no internet, it stays safely queued on this device.",
    hi: "पर्ची की फोटो लें या अपलोड करें। इंटरनेट न होने पर भी यह डिवाइस पर सुरक्षित सेव रहती है।",
  },
  guideS2Cta: { en: "Add with Photo", hi: "फोटो के साथ जोड़ें" },
  guideS3Title: { en: "Track Schedule X Stock", hi: "शेड्यूल X स्टॉक देखें" },
  guideS3Desc: {
    en: "Record stock received and supplied per drug. The app blocks any sale that would push stock below zero.",
    hi: "हर दवा का प्राप्त और बेचा गया स्टॉक दर्ज करें। स्टॉक शून्य से कम जाने पर ऐप एंट्री रोक देता है।",
  },
  guideS3Cta: { en: "Open X Stock", hi: "X स्टॉक खोलें" },
  guideS4Title: { en: "Print & Sign for Inspection", hi: "इंस्पेक्शन के लिए प्रिंट और साइन" },
  guideS4Desc: {
    en: "Select a date range, save as A4 landscape PDF or print, and sign each sheet for the Drug Inspector.",
    hi: "तिथि सीमा चुनें, A4 लैंडस्केप PDF सहेजें या प्रिंट निकालें, और इंस्पेक्टर के लिए हस्ताक्षर करें।",
  },
  guideS4Cta: { en: "Open Print Register", hi: "प्रिंट रजिस्टर खोलें" },
  guideH1Title: { en: "Schedule H1 (51 drugs)", hi: "अनुसूची H1 (51 दवाएँ)" },
  guideH1Desc: {
    en: "Strong antibiotics, painkillers, and sleep medicines kept in a separate register.",
    hi: "गंभीर एंटीबायोटिक्स, दर्द और नींद की दवाएँ जिनका अलग रजिस्टर रखा जाता है।",
  },
  guideXTitle: { en: "Schedule X (16 drugs)", hi: "अनुसूची X (16 दवाएँ)" },
  guideXDesc: {
    en: "Strictly controlled medicines requiring stock balance and lock-and-key storage.",
    hi: "अति-नियंत्रित दवाएँ जिनके लिए स्टॉक बैलेंस और ताले-चाबी में भंडारण अनिवार्य है।",
  },
  guideRetentionLabel: { en: "Keep record for", hi: "रिकॉर्ड रखने की अवधि" },
  guideExamplesLabel: { en: "Examples", hi: "उदाहरण" },
  guideRuleLabel: { en: "Key rule", hi: "मुख्य नियम" },
  guideH1Retention: { en: "3 years from supply date", hi: "आपूर्ति तिथि से 3 वर्ष" },
  guideH1SerialRule: { en: "Write the entry serial number on the prescription too.", hi: "एंट्री का सीरियल नंबर पर्ची पर भी लिखें।" },
  guideXRetention: { en: "2 years (register + Rx copy)", hi: "2 वर्ष (रजिस्टर + पर्ची की कॉपी)" },
  guideXStorageRule: { en: "Keep locked and never let closing stock go negative.", hi: "ताले में रखें और स्टॉक कभी माइनस न होने दें।" },
  guideBlockTitle: { en: "Mistakes the App Blocks Automatically", hi: "गलतियाँ जिन्हें ऐप खुद रोक देता है" },
  guideBlockSubtitle: {
    en: "To protect your pharmacy licence, saving is blocked when any of these rules fail.",
    hi: "आपकी फार्मेसी के लाइसेंस की सुरक्षा के लिए इन नियमों के उल्लंघन पर सेव ब्लॉक हो जाता है।",
  },
  guideBlk1Title: { en: "Selling more X stock than available", hi: "उपलब्ध X स्टॉक से ज़्यादा बिक्री" },
  guideBlk1Desc: { en: "A negative Schedule X balance is a red flag during inspection.", hi: "इंस्पेक्शन में नेगेटिव स्टॉक गंभीर उल्लंघन माना जाता है।" },
  guideBlk2Title: { en: "Repeat supply without approval", hi: "बिना अनुमति दोबारा दवा देना" },
  guideBlk2Desc: { en: "Schedule X prescriptions cannot be repeated unless the doctor authorized it.", hi: "डॉक्टर की अनुमति के बिना शेड्यूल X पर्ची दोहराई नहीं जा सकती।" },
  guideBlk3Title: { en: "Institutional supply without written order", hi: "लिखित ऑर्डर के बिना संस्थागत सप्लाई" },
  guideBlk3Desc: { en: "Supply to a hospital, clinic, or RMP requires a signed written order reference.", hi: "अस्पताल/क्लिनिक को सप्लाई के लिए लिखित ऑर्डर नंबर अनिवार्य है।" },
  guideOfflineTitle: { en: "How Offline Mode Works", hi: "ऑफ़लाइन मोड कैसे काम करता है" },
  guideOfflineSubtitle: { en: "Your counter never stops if the internet drops.", hi: "इंटरनेट जाने पर भी काउंटर का काम कभी नहीं रुकता।" },
  guideOff1Title: { en: "Save locally", hi: "लोकल सेव" },
  guideOff1Desc: { en: "Entry & photo save instantly on this device.", hi: "एंट्री और फोटो तुरंत इस डिवाइस पर सेव।" },
  guideOff2Title: { en: "Internet returns", hi: "इंटरनेट वापस" },
  guideOff2Desc: { en: "App detects connection automatically.", hi: "ऐप कनेक्शन को स्वतः पहचान लेता है।" },
  guideOff3Title: { en: "Cloud sync", hi: "क्लाउड सिंक" },
  guideOff3Desc: { en: "Pending records & photos upload safely.", hi: "पेंडिंग रिकॉर्ड और फोटो सुरक्षित अपलोड।" },
  guidePrintMapTitle: { en: "Printed Register Columns (Rule 65)", hi: "प्रिंट रजिस्टर कॉलम (नियम 65)" },
  guidePrintMapSubtitle: { en: "Every sheet follows this exact legal order.", hi: "हर पेज इसी वैधानिक क्रम में छपता है।" },
  guideOpenPrint: { en: "Preview A4 Print Register", hi: "A4 प्रिंट रजिस्टर देखें" },
  qaOwner: { en: "Owner check", hi: "मालिक जाँच" },
  qaOwnerDesc: { en: "Batch, reg. no., gaps, backdating", hi: "बैच, रजि. नं., गैप, बैकडेटिंग" },
  statusSynced: { en: "Online · Synced", hi: "ऑनलाइन · सिंक्ड" },
  statusCloud: { en: "Online · Cloud", hi: "ऑनलाइन · क्लाउड" },
  statusLocal: { en: "Local mode", hi: "लोकल मोड" },
  statusOffline: { en: "Offline · Saving locally", hi: "ऑफ़लाइन · लोकल सेव" },
  statusSyncPending: { en: "Connecting sync…", hi: "सिंक जुड़ रहा है…" },

  // Error boundary
  errTitle: { en: "Something went wrong", hi: "कुछ गलत हो गया" },
  errDesc: {
    en: "Your saved register entries are safe on this device. Please try again or go back to the dashboard.",
    hi: "आपकी सहेजी गई रजिस्टर एंट्री इस डिवाइस पर सुरक्षित हैं। कृपया फिर से कोशिश करें या डैशबोर्ड पर जाएँ।",
  },
  errRetry: { en: "Try again", hi: "फिर से कोशिश करें" },
  errHome: { en: "Go to dashboard", hi: "डैशबोर्ड पर जाएँ" },
};

interface LanguageContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>("en");

  useEffect(() => {
    const saved = window.localStorage.getItem("deeph1x-lang");
    if (saved === "hi" || saved === "en") setLangState(saved);
  }, []);

  const setLang = useCallback((next: Language) => {
    setLangState(next);
    try {
      window.localStorage.setItem("deeph1x-lang", next);
    } catch {
      /* storage unavailable */
    }
  }, []);

  const t = useCallback(
    (key: string) => DICT[key]?.[lang] ?? DICT[key]?.en ?? key,
    [lang]
  );

  const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLanguage must be used within LanguageProvider");
  return ctx;
}
