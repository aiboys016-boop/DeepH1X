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
  dashH1Entries: { en: "H1 Entries", hi: "H1 एंट्री" },
  dashSerialGap: { en: "Serial Gap", hi: "सीरियल गैप" },
  dashNoGaps: { en: "No serial gaps", hi: "कोई सीरियल गैप नहीं" },
  dashXEntries: { en: "X Entries · ledger total", hi: "X एंट्री · लेज़र कुल" },
  dashRetention: { en: "Retention expiring (30 days)", hi: "रिटेंशन समाप्त होने वाला (30 दिन)" },
  dashViewRegister: { en: "View Register", hi: "रजिस्टर देखें" },
  dashVerifyNow: { en: "Verify Now", hi: "अभी जाँचें" },
  dashOpenLedger: { en: "Open Ledger", hi: "लेज़र खोलें" },
  dashReviewRetention: { en: "Review Retention", hi: "रिटेंशन जाँचें" },
  dashQuickActions: { en: "Quick Actions", hi: "त्वरित कार्य" },
  qaNewEntry: { en: "New H1 Entry", hi: "नई H1 एंट्री" },
  qaNewEntryDesc: { en: "Rule 65(3)(1) — 60 seconds mein entry", hi: "नियम 65(3)(1) — 60 सेकंड में एंट्री" },
  qaX: { en: "Schedule X Stock", hi: "अनुसूची X स्टॉक" },
  qaXDesc: { en: "Opening + Received − Supplied, live", hi: "ओपनिंग + प्राप्त − सप्लाई, लाइव" },
  qaPrint: { en: "Print Register", hi: "रजिस्टर प्रिंट करें" },
  qaPrintDesc: { en: "A4 landscape · bound-register pages", hi: "A4 लैंडस्केप · बाउंड-रजिस्टर पेज" },
  qaGap: { en: "Serial Gap Audit", hi: "सीरियल गैप ऑडिट" },
  qaGapDesc: { en: "Gap-free check · audit trail", hi: "गैप-फ्री जाँच · ऑडिट ट्रेल" },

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
  regGapTitle: { en: "Serial gap detected", hi: "सीरियल गैप मिला" },
  regVerify: { en: "Verify →", hi: "जाँचें →" },
  regNoResults: { en: "Is filter mein koi entry nahi mili.", hi: "इस फ़िल्टर में कोई एंट्री नहीं मिली।" },
  regSynced: { en: "Synced", hi: "सिंक्ड" },

  // Print
  printTitle: { en: "Print Preview — A4 Landscape", hi: "प्रिंट प्रीव्यू — A4 लैंडस्केप" },
  printSubtitle: { en: "Columns Rule 65(3)(1)(a)–(g) ke order mein. Har page par pharmacy header, licence no. aur signature lines.", hi: "कॉलम नियम 65(3)(1)(a)–(g) के क्रम में। हर पेज पर फार्मेसी हेडर, लाइसेंस नं. और हस्ताक्षर लाइनें।" },
  saveAsPdf: { en: "Save as PDF", hi: "PDF के रूप में सहेजें" },
  printBtn: { en: "Print (Ctrl+P)", hi: "प्रिंट करें (Ctrl+P)" },
  printNoEntries: { en: "Is period mein koi entry nahi hai.", hi: "इस अवधि में कोई एंट्री नहीं है।" },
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
