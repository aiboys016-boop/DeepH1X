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
  statutoryBasis: { en: "Rule 65 basis:", hi: "नियम 65 आधार:" },
  statutoryBody: {
    en: "Columns follow Rule 65(3)(1)(a)–(g). Keep separate for 3 years and write the serial number on the prescription.",
    hi: "कॉलम नियम 65(3)(1)(a)–(g) के अनुसार हैं। 3 वर्ष तक अलग रखें और सीरियल नंबर पर्ची पर भी लिखें।",
  },
  entryDrugHint: {
    en: "Type a drug name — Schedule H1 or X is detected automatically.",
    hi: "दवा का नाम लिखें — शेड्यूल H1 या X अपने आप पहचाना जाएगा।",
  },
  entrySummary: { en: "Entry Summary", hi: "एंट्री सारांश" },
  serialAutoLabel: { en: "(a) Next Serial No.", hi: "(a) अगला सीरियल नं." },
  gapFree: { en: "Sequential", hi: "क्रमबद्ध" },
  photoPickHint: { en: "Take photo or upload file", hi: "फोटो लें या फ़ाइल चुनें" },
  photoMetaHint: { en: "JPG / PNG · Max 10 MB", hi: "JPG / PNG · अधिकतम 10 MB" },
  photoRetake: { en: "Click to replace", hi: "बदलने के लिए क्लिक करें" },
  mfrMandatoryNote: {
    en: "Required for Schedule H1 medicines.",
    hi: "अनुसूची H1 दवाओं के लिए अनिवार्य।",
  },
  signatureNote: {
    en: "Signed on the printed sheet (Rule 65(3)(1)(g)).",
    hi: "हस्ताक्षर प्रिंट पेज पर किए जाते हैं (नियम 65(3)(1)(g))।",
  },
  pharmacist: { en: "Dispensing Pharmacist", hi: "वितरण करने वाला फार्मासिस्ट" },
  retentionTitle: { en: "Retention Countdown", hi: "रिकॉर्ड अवधि" },
  retentionDesc: {
    en: "H1: 3 years · Schedule X: 2 years (register & Rx copy).",
    hi: "H1: 3 वर्ष · अनुसूची X: 2 वर्ष (रजिस्टर और पर्ची कॉपी)।",
  },
  xClosingTitle: { en: "Schedule X — Closing Balance", hi: "अनुसूची X — क्लोज़िंग बैलेंस" },
  xClosingDesc: { en: "Opening + Received − Supplied.", hi: "ओपनिंग + प्राप्त − सप्लाई।" },
  daysLeft: { en: "days left", hi: "दिन शेष" },
  entrySaveHint: { en: "Serial assigned on save", hi: "सेव पर सीरियल मिलेगा" },

  retentionRule: { en: "Retention: 3 years (Rule 65(3)(h))", hi: "अवधि: 3 वर्ष (नियम 65(3)(h))" },
  retentionDeleteLock: {
    en: "Retained until {d}.",
    hi: "{d} तक सुरक्षित रखना अनिवार्य।",
  },
  chkSerial: { en: "(a) Sequential serial number", hi: "(a) क्रमबद्ध सीरियल नंबर" },
  chkDate: { en: "(b) Date of supply", hi: "(b) आपूर्ति की तिथि" },
  chkPrescriber: { en: "(c) Doctor name, address & reg. no.", hi: "(c) डॉक्टर का नाम, पता और रजि. नं." },
  chkPatient: { en: "(d) Patient name & address", hi: "(d) मरीज़ का नाम और पता" },
  chkDrug: { en: "(e) Drug, quantity & unit", hi: "(e) दवा, मात्रा और इकाई" },
  chkMfr: { en: "(f) Manufacturer, batch & expiry", hi: "(f) निर्माता, बैच और एक्सपायरी" },
  chkPhotoOn: { en: "Prescription photo attached", hi: "पर्ची की फोटो जुड़ी है" },
  chkPhotoOff: { en: "Prescription photo (optional, recommended)", hi: "पर्ची की फोटो (वैकल्पिक, अनुशंसित)" },
  chkSignature: { en: "(g) Signature on printed sheet", hi: "(g) प्रिंट शीट पर हस्ताक्षर" },
  serialPending: { en: "Assigned on save", hi: "सेव पर आवंटित" },
  serialStampedNote: {
    en: "Write this serial number on the physical prescription as well.",
    hi: "यह सीरियल नंबर कागज़ की पर्ची पर भी लिखें।",
  },
  ctrlEnterSave: { en: "to save", hi: "सेव करने के लिए" },
  // Sidebar / shell
  navRegisterGroup: { en: "Daily Work", hi: "रोज़ का काम" },
  navMoreGroup: { en: "More", hi: "अन्य" },
  navOverviewGroup: { en: "Store", hi: "स्टोर" },
  navNewEntry: { en: "New H1 Entry", hi: "नई H1 एंट्री" },
  navRegister: { en: "H1 Register", hi: "H1 रजिस्टर" },
  navXStock: { en: "Schedule X Stock", hi: "अनुसूची X स्टॉक" },
  navCustomReg: { en: "Custom Registers", hi: "कस्टम रजिस्टर" },
  navPrint: { en: "Print H1 Register", hi: "H1 रजिस्टर प्रिंट" },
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
  dashStep1Desc: { en: "Record drug, doctor & patient when selling.", hi: "दवा बेचते समय दवा, डॉक्टर और मरीज़ की जानकारी दर्ज करें।" },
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
  entrySubtitle: { en: "Record a Schedule H1 sale in Rule 65(3)(1) order.", hi: "नियम 65(3)(1) के क्रम में अनुसूची H1 की बिक्री दर्ज करें।" },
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
  lblPrescriberName: { en: "Doctor name", hi: "डॉक्टर का नाम" },
  lblPrescriberAddress: { en: "Doctor / clinic address", hi: "डॉक्टर / क्लिनिक का पता" },
  lblPrescriberReg: { en: "Doctor reg. no.", hi: "डॉक्टर रजि. नं." },
  lblPatientName: { en: "Patient name", hi: "मरीज़ का नाम" },
  lblPatientAddress: { en: "Patient address", hi: "मरीज़ का पता" },
  lblDrug: { en: "Medicine name (brand)", hi: "दवा का नाम (ब्रांड)" },
  lblQty: { en: "Quantity", hi: "मात्रा" },
  lblUnit: { en: "Unit", hi: "इकाई" },
  lblManufacturer: { en: "Manufacturer", hi: "निर्माता" },
  lblBatch: { en: "Batch no.", hi: "बैच नं." },
  lblExpiry: { en: "Expiry (month–year)", hi: "एक्सपायरी (माह–वर्ष)" },
  lblBill: { en: "Bill no. (optional)", hi: "बिल नं. (वैकल्पिक)" },
  saveEntry: { en: "Save Entry", hi: "एंट्री सहेजें" },
  saveAndNew: { en: "Save & New", hi: "सहेजें और नई" },
  saveAndSameRx: { en: "Save & Same Rx", hi: "सेव + यही पर्ची" },
  saveAndNextPatient: { en: "Save & Next Patient (same batch)", hi: "सेव + अगला मरीज़ (वही बैच)" },
  entryStep1: { en: "1. Medicine", hi: "1. दवा" },
  entryStep2: { en: "2. Doctor & Patient", hi: "2. डॉक्टर और मरीज़" },
  entryStep3: { en: "3. Review & Save", hi: "3. जाँचें और सेव करें" },
  doctorCardTitle: { en: "Doctor", hi: "डॉक्टर" },
  patientCardTitle: { en: "Patient", hi: "मरीज़" },
  prevDoctorsHint: { en: "Previous doctors — tap to fill", hi: "पिछले डॉक्टर — भरने के लिए टैप करें" },
  prevPatientsHint: { en: "Previous patients — tap to fill", hi: "पिछले मरीज़ — भरने के लिए टैप करें" },
  backBtn: { en: "← Back", hi: "← वापस" },
  nextBtn: { en: "Next →", hi: "आगे →" },
  readyToSave: { en: "Ready to Save", hi: "सेव करने के लिए तैयार" },
  cancel: { en: "Cancel", hi: "रद्द करें" },
  rxPhotoTitle: { en: "Prescription Photo", hi: "प्रिस्क्रिप्शन फोटो" },
  rxPhotoDesc: { en: "Attach a photo of the prescription (saved securely).", hi: "पर्ची की फोटो संलग्न करें (सुरक्षित रूप से सेव होगी)।" },
  serialStamped: { en: "Serial number written on prescription", hi: "सीरियल नंबर पर्ची पर लिख दिया गया" },

  // X stock
  xTitle: { en: "Schedule X — Stock Ledger", hi: "अनुसूची X — स्टॉक लेज़र" },
  xSubtitle: { en: "Track received and supplied stock per drug.", hi: "हर दवा का प्राप्त और बेचा गया स्टॉक देखें।" },
  xPrintPages: { en: "Print Register", hi: "रजिस्टर प्रिंट करें" },
  xAddEntry: { en: "Add Entry", hi: "एंट्री जोड़ें" },
  xOpening: { en: "Opening Balance", hi: "ओपनिंग बैलेंस" },
  xReceived: { en: "+ Received", hi: "+ प्राप्त" },
  xSupplied: { en: "− Supplied", hi: "− सप्लाई" },
  xClosing: { en: "Closing Balance", hi: "क्लोज़िंग बैलेंस" },
  xFormTitle: { en: "Add Schedule X Entry", hi: "अनुसूची X एंट्री जोड़ें" },
  xReceivedBtn: { en: "Received (Purchase)", hi: "प्राप्त (खरीद)" },
  xSuppliedBtn: { en: "Supplied (Sale)", hi: "सप्लाई (बिक्री)" },
  xRetail: { en: "Retail — Prescription", hi: "रिटेल — प्रिस्क्रिप्शन" },
  xWrittenOrder: { en: "Hospital / Clinic — Written Order", hi: "अस्पताल / क्लिनिक — लिखित आदेश" },
  xRecordEntry: { en: "Save Entry", hi: "एंट्री सहेजें" },
  xRecording: { en: "Saving…", hi: "सहेजा जा रहा है…" },
  xNoEntries: { en: "No Schedule X entries yet.", hi: "अभी कोई शेड्यूल X एंट्री नहीं है।" },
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
  regSubtitle: { en: "Filter by date, drug, or patient — export CSV or print.", hi: "तिथि, दवा या मरीज़ से फ़िल्टर करें — CSV डाउनलोड या प्रिंट करें।" },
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
  printXSubtitle: {
    en: "Official Schedule X stock & sale register in Rule 65(21) column order with running balance and signature lines.",
    hi: "नियम 65(21) के क्रम में आधिकारिक अनुसूची X स्टॉक और बिक्री रजिस्टर — रनिंग बैलेंस और हस्ताक्षर लाइनों के साथ।",
  },
  printTabH1: { en: "Schedule H1", hi: "अनुसूची H1" },
  printTabX: { en: "Schedule X", hi: "अनुसूची X" },
  printXNoEntries: { en: "No Schedule X entries in this date range.", hi: "इस तिथि सीमा में कोई शेड्यूल X एंट्री नहीं है।" },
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
  navOwner: { en: "Inspection Check", hi: "इंस्पेक्शन जाँच" },
  navSettings: { en: "Pharmacy Settings", hi: "फार्मेसी सेटिंग्स" },
  navGuide: { en: "How to Use", hi: "कैसे इस्तेमाल करें" },
  guideBadge: { en: "Step-by-Step Guide", hi: "आसान गाइड" },
  guideTitle: { en: "How to Use DeepH1X", hi: "DeepH1X कैसे इस्तेमाल करें" },
  guideSubtitle: {
    en: "Simple step-by-step guide for Schedule H1 and Schedule X — in English or Hindi.",
    hi: "अंग्रेज़ी या हिंदी में अनुसूची H1 और अनुसूची X रजिस्टर चलाने की आसान गाइड।",
  },
  gAllStepsTitle: { en: "Complete Walkthrough — Every Feature", hi: "सभी फ़ीचर्स — कदम दर कदम" },
  guideH1Section: { en: "Part 1: Schedule H1 (Main Register · 51 Drugs)", hi: "भाग 1: अनुसूची H1 (मुख्य रजिस्टर · 51 दवाएँ)" },
  guideH1Sub: { en: "For heavy antibiotics, painkillers & sleep medicines. Keep for 3 years.", hi: "गंभीर एंटीबायोटिक्स, दर्द और नींद की दवाओं के लिए। 3 वर्ष सुरक्षित रखें।" },
  guideXSection: { en: "Part 2: Schedule X (Separate Stock Ledger · 16 Drugs)", hi: "भाग 2: अनुसूची X (अलग स्टॉक लेज़र · 16 दवाएँ)" },
  guideXSub: { en: "Strictly controlled medicines kept under lock & key. Keep for 2 years.", hi: "ताले-चाबी में रखी जाने वाली अति-नियंत्रित दवाएँ। 2 वर्ष सुरक्षित रखें।" },
  gxStep1Title: { en: "Record Stock Received (Purchase)", hi: "स्टॉक प्राप्ति (खरीद) दर्ज करें" },
  gxStep1Desc: { en: "When medicines arrive from your distributor, add quantity, supplier name, and licence no.", hi: "डिस्ट्रीब्यूटर से दवा आने पर मात्रा, सप्लायर का नाम और लाइसेंस नं. दर्ज करें।" },
  gxStep2Title: { en: "Record Stock Supplied (Sale)", hi: "स्टॉक सप्लाई (बिक्री) दर्ज करें" },
  gxStep2Desc: { en: "When selling, enter patient, Rx ref., and bill no. Negative stock and unapproved repeats are blocked.", hi: "बिक्री पर मरीज़, पर्ची नंबर और बिल नं. भरें। नेगेटिव स्टॉक और बिना अनुमति रिपीट रुक जाते हैं।" },
  gxStep3Title: { en: "Store Locked & Retain 2 Years", hi: "ताले में रखें और 2 वर्ष संभालें" },
  gxStep3Desc: { en: "Keep Schedule X stock locked and preserve duplicate prescriptions for 2 years.", hi: "शेड्यूल X दवाएँ ताले में रखें और पर्ची की कॉपी 2 वर्ष सुरक्षित रखें।" },
  guideOpenX: { en: "Open Schedule X Stock", hi: "अनुसूची X स्टॉक खोलें" },
  guideCheckOwner: { en: "Inspection Check", hi: "इंस्पेक्शन जाँच" },
  gStep1Title: { en: "Set Up Pharmacy Details", hi: "फार्मेसी की जानकारी भरें" },
  gStep1Desc: {
    en: "Enter your pharmacy name, Drug Licence No., and address once. They appear on every printed page.",
    hi: "अपनी दुकान का नाम, ड्रग लाइसेंस नं. और पता एक बार भरें — यह हर प्रिंट पेज पर आएगा।",
  },
  gStep2Title: { en: "Add Schedule H1 Sale", hi: "शेड्यूल H1 बिक्री दर्ज करें" },
  gStep2Desc: {
    en: "Type the drug name, doctor, patient, batch, and expiry. Serial numbers are created automatically.",
    hi: "दवा, डॉक्टर, मरीज़, बैच और एक्सपायरी भरें। सीरियल नंबर अपने आप बन जाएगा।",
  },
  gStep3Title: { en: "Search & Export H1 Register", hi: "H1 रजिस्टर खोजें और CSV लें" },
  gStep3Desc: {
    en: "Filter entries by date, drug, or patient, view the ruled register book, or download CSV backups.",
    hi: "तिथि, दवा या मरीज़ से एंट्री खोजें, लाइनों वाला रजिस्टर देखें, या CSV बैकअप डाउनलोड करें।",
  },
  gStep4Title: { en: "Track Schedule X Stock", hi: "शेड्यूल X स्टॉक का हिसाब" },
  gStep4Desc: {
    en: "Record stock purchased (Received) and sold (Supplied). Negative stock and unapproved repeat sales are blocked automatically.",
    hi: "खरीद (Received) और बिक्री (Supplied) दर्ज करें। स्टॉक से ज़्यादा बिक्री या बिना अनुमति रिपीट अपने आप रुक जाता है।",
  },
  gStep5Title: { en: "Run Inspection Check", hi: "इंस्पेक्शन जाँच चलाएँ" },
  gStep5Desc: {
    en: "Spot missing batch numbers, missing doctor reg. numbers, serial gaps, backdated entries, and expiring 3-year records before inspection.",
    hi: "इंस्पेक्शन से पहले छूटा हुआ बैच, डॉक्टर रजि. नं., सीरियल गैप, बैकडेटेड एंट्री और 3-साल की अवधि एक जगह देखें।",
  },
  gStep6Title: { en: "Print or Save A4 PDF", hi: "A4 PDF सहेजें या प्रिंट करें" },
  gStep6Desc: {
    en: "Choose a date range, click Save as PDF or Print (Ctrl+P), and sign each landscape sheet for the Drug Inspector.",
    hi: "तिथि चुनें, PDF सहेजें या प्रिंट (Ctrl+P) निकालें, और ड्रग इंस्पेक्टर के लिए हर पेज पर हस्ताक्षर करें।",
  },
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
  qaOwner: { en: "Inspection Check", hi: "इंस्पेक्शन जाँच" },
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

  // Mobile bottom nav
  mNavHome: { en: "Home", hi: "होम" },
  mNavAddH1: { en: "Add H1", hi: "H1 जोड़ें" },
  mNavRegister: { en: "Register", hi: "रजिस्टर" },
  mNavXStock: { en: "X Stock", hi: "X स्टॉक" },
  mNavPrint: { en: "Print", hi: "प्रिंट" },

  // Inspection Check (owner-only audit)
  ownerTitle: { en: "Inspection Check", hi: "इंस्पेक्शन जाँच" },
  ownerOnlyBadge: { en: "Owner only · Read-only", hi: "सिर्फ मालिक · रीड-ओनली" },
  ownerIntro: {
    en: "A 5-second self-audit before a Drug Inspector visits. Nothing needs to be typed here — we automatically flag these 5 issues in your H1 register.",
    hi: "ड्रग इंस्पेक्टर के आने से पहले 5 सेकंड की आसान जाँच। यहाँ कुछ भरना नहीं है — ऐप खुद आपके H1 रजिस्टर में ये 5 बातें ढूँढ़ता है।",
  },
  ownerToday: { en: "Today", hi: "आज" },
  ownerTotalYear: { en: "Total H1 entries", hi: "कुल H1 एंट्री" },
  ownerAllClear: { en: "All clear — your register looks inspection-ready.", hi: "सब सही है — आपका रजिस्टर इंस्पेक्शन के लिए तैयार है।" },
  ownerLoading: { en: "Checking your register…", hi: "रजिस्टर जाँचा जा रहा है…" },
  ownerOptionalNote: { en: "optional info", hi: "वैकल्पिक सूचना" },
  ownerIssuesFound: { en: "issue(s) found — check the highlighted cards below.", hi: "समस्याएँ मिलीं — नीचे हाइलाइट किए गए कार्ड देखें।" },
  ownerClearTick: { en: "Clear ✓", hi: "सही ✓" },
  ownerAccessRequired: { en: "Owner access required", hi: "मालिक की अनुमति आवश्यक है" },
  ownerAccessDesc: { en: "Only the store owner can open Inspection Check.", hi: "इंस्पेक्शन जाँच सिर्फ दुकान का मालिक देख सकता है।" },
  ownerYourRole: { en: "Your role", hi: "आपकी भूमिका" },
  ownerMissBatchTitle: { en: "Missing batch number", hi: "बैच नंबर खाली है" },
  ownerMissBatchFix: { en: "Entries without a batch number. Inspectors ask for this on every medicine.", hi: "जिन एंट्री में बैच नंबर छूट गया। इंस्पेक्टर हर दवा पर यह माँगते हैं।" },
  ownerMissRegTitle: { en: "Missing doctor reg. no.", hi: "डॉक्टर रजि. नं. खाली है" },
  ownerMissRegFix: { en: "Older entries without a doctor registration number. Match them with the paper prescription.", hi: "पुरानी एंट्री जिनमें डॉक्टर का रजि. नं. नहीं है। कागज़ की पर्ची से मिला लें।" },
  ownerGapTitle: { en: "Skipped serial number", hi: "सीरियल नंबर छूटा है" },
  ownerGapFix: { en: "A missing number in sequence (e.g. 1037 → 1039). Keep a note explaining why.", hi: "क्रम में छूटा हुआ नंबर (जैसे 1037 → 1039)। कारण लिखकर रखें।" },
  ownerBackdatedTitle: { en: "Entered on a later day", hi: "बाद की तारीख में दर्ज" },
  ownerBackdatedFix: { en: "Sales saved after the supply date. Try to enter sales on the same day.", hi: "बिक्री की तारीख के बाद दर्ज की गई एंट्री। कोशिश करें कि उसी दिन दर्ज हो।" },
  ownerRetentionTitle: { en: "3-year hold ending soon", hi: "3 साल पूरे होने वाले हैं" },
  ownerRetentionFix: { en: "Records completing 3 years in the next 30 days. Review before archiving.", hi: "अगले 30 दिनों में 3 साल पूरे करने वाले रिकॉर्ड। हटाने से पहले देख लें।" },

  // Settings
  setTitle: { en: "Pharmacy Settings", hi: "फार्मेसी सेटिंग्स" },
  setSubtitle: { en: "These details appear in your sidebar, dashboard, and printed A4 register header.", hi: "यह जानकारी साइडबार, डैशबोर्ड और प्रिंट A4 रजिस्टर के हेडर पर दिखती है।" },
  setLoading: { en: "Loading pharmacy settings…", hi: "फार्मेसी सेटिंग्स लोड हो रही हैं…" },
  setOwnerOnly: { en: "Only the pharmacy owner can edit store details.", hi: "स्टोर की जानकारी सिर्फ फार्मेसी मालिक बदल सकता है।" },
  setCardTitle: { en: "Store & Licence Details", hi: "दुकान और लाइसेंस जानकारी" },
  setCardDesc: { en: "Keep your Drug Licence No. accurate for inspection printouts.", hi: "इंस्पेक्शन प्रिंट के लिए अपना ड्रग लाइसेंस नंबर सही रखें।" },
  setName: { en: "Pharmacy name", hi: "फार्मेसी का नाम" },
  setLic: { en: "Drug Licence No.", hi: "ड्रग लाइसेंस नंबर" },
  setGst: { en: "GST Number (optional)", hi: "GST नंबर (वैकल्पिक)" },
  setAddr: { en: "Street address", hi: "दुकान का पता" },
  setCity: { en: "City", hi: "शहर" },
  setState: { en: "State", hi: "राज्य" },
  setPin: { en: "Pincode", hi: "पिनकोड" },
  setPhone: { en: "Phone", hi: "फ़ोन नंबर" },
  setSave: { en: "Save changes", hi: "बदलाव सहेजें" },
  setSaving: { en: "Saving…", hi: "सहेजा जा रहा है…" },
  setSavedToast: { en: "Pharmacy details saved.", hi: "फार्मेसी की जानकारी सहेज ली गई।" },
  setNameRequired: { en: "Pharmacy name is required.", hi: "फार्मेसी का नाम अनिवार्य है।" },
  setSecTitle: { en: "Account Security", hi: "अकाउंट सुरक्षा" },
  setSecDesc: { en: "Sign out all other phones, tablets, or browsers using your account while keeping this device signed in.", hi: "इस डिवाइस को लॉगिन रखते हुए बाकी सभी फ़ोन, टैबलेट या ब्राउज़र से लॉगआउट करें।" },
  setLogoutOthers: { en: "Log out all other devices", hi: "अन्य सभी डिवाइस से लॉगआउट करें" },
  setLogoutOthersBusy: { en: "Signing out other devices…", hi: "अन्य डिवाइस से लॉगआउट हो रहा है…" },
  setLogoutOthersOk: { en: "Signed out all other devices.", hi: "अन्य सभी डिवाइस से लॉगआउट हो गया।" },
  entryDraftRestored: { en: "Unsaved draft restored from this session.", hi: "इस सत्र का अधूरा ड्राफ्ट वापस लाया गया।" },
  entryDiscardDraft: { en: "Discard draft", hi: "ड्राफ्ट हटाएँ" },

  // Custom Registers
  cRegTitle: { en: "Custom Registers", hi: "कस्टम रजिस्टर" },
  cRegSubtitle: { en: "Create your own ruled notebooks for daily store logs (separate from official Rule 65 H1 & X registers).", hi: "दुकान के रोज़ाना हिसाब के लिए अपनी खुद की रजिस्टर बुक बनाएँ (सरकारी H1 और X से अलग)।" },
  cRegNewBtn: { en: "New Register", hi: "नया रजिस्टर" },
  cRegCreateTitle: { en: "Create Custom Register", hi: "नया कस्टम रजिस्टर बनाएँ" },
  cRegCreateDesc: { en: "Give your notebook a name and choose the columns you want.", hi: "रजिस्टर का नाम लिखें और अपने कॉलम चुनें।" },
  cRegNameLbl: { en: "Register name", hi: "रजिस्टर का नाम" },
  cRegDescLbl: { en: "Short note (optional)", hi: "छोटा नोट (वैकल्पिक)" },
  cRegColsLbl: { en: "Columns (max 20)", hi: "कॉलम (अधिकतम 20)" },
  cRegCreateSubmit: { en: "Create Register", hi: "रजिस्टर बनाएँ" },
  cRegYourBooks: { en: "Your Register Books", hi: "आपकी रजिस्टर बुक" },
  cRegTemplates: { en: "Start from a Ready Template", hi: "रेडी टेम्पलेट से शुरू करें" },
  cRegOpen: { en: "Open Book", hi: "बुक खोलें" },
  cRegBack: { en: "All Custom Registers", hi: "सभी कस्टम रजिस्टर" },
  cRegBadge: { en: "Custom Book", hi: "कस्टम बुक" },
  cRegDelete: { en: "Delete", hi: "हटाएँ" },
  cRegAddEntry: { en: "Add Entry", hi: "एंट्री जोड़ें" },
  cRegSaveEntry: { en: "Save to Book", hi: "बुक में सहेजें" },
  cRegNoEntries: { en: "No entries yet — use the form above to write your first line.", hi: "अभी कोई एंट्री नहीं है — पहली लाइन लिखने के लिए ऊपर फ़ॉर्म भरें।" },
  cRegLocalNote: { en: "Note: Custom registers are separate from official Rule 65 Schedule H1 & X registers and sync to your account when online.", hi: "नोट: कस्टम रजिस्टर सरकारी Rule 65 H1 व X रजिस्टर से अलग हैं और ऑनलाइन होने पर आपके अकाउंट में सिंक होते हैं।" },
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
