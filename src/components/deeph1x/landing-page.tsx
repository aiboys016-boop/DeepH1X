"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpenCheck,
  Building2,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  Download,
  Globe2,
  KeyRound,
  Lock,
  Printer,
  QrCode,
  Scale,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FREE_TRIAL_PLAN, TRIAL_DAYS } from "@/lib/trial";

type Lang = "en" | "hi";
type PreviewTab = "h1" | "store" | "pin";

const COPY = {
  en: {
    navFeatures: "Platform",
    navStore: "Public Store",
    navSecurity: "Security",
    navPricing: "Trial",
    signIn: "Sign in",
    eyebrow: "Rule 65 Compliance · Public Store QR · Quick PIN",
    heroTitleA: "More than an H1 & X register.",
    heroTitleB: "Your pharmacy's complete digital desk.",
    heroDesc:
      "Built for medical stores & pharmacists in every city across India: separate per-drug Schedule H1 & X registers with auto stock deduction, a shareable Public Store & Counter QR page (includes UP FSDA disclosure format), Google Sign-In with 4-digit Quick Lock PIN, and 1-click backups.",
    ctaPrimary: `Start ${TRIAL_DAYS}-Day Free Trial`,
    ctaSecondary: "Sign in with Google / Email",
    trustItems: [
      "English & हिंदी",
      "1-time Google login + 4-digit PIN",
      "Phone & Windows installable app",
      "No card required",
    ],
    tabH1: "H1 Register",
    tabH1Short: "H1",
    tabStore: "Public Store + QR",
    tabStoreShort: "Store QR",
    tabPin: "Quick Lock PIN",
    tabPinShort: "PIN",
    pillarsEyebrow: "Two systems. One calm workspace.",
    pillarsTitle: "Strict private compliance meets a clean public storefront.",
    privateLabel: "Private Vault · Owner & Staff Only",
    privateTitle: "Statutory Rule 65 Registers",
    privateDesc:
      "Protected by Row-Level Security so no other pharmacy or customer can ever read your records.",
    privatePoints: [
      "Schedule H1 (51 drugs) with personal per-drug PDFs",
      "Auto Old → New stock deduction on every sale",
      "Schedule X Stock Ledger (16 drugs) with negative-stock guard",
      "Custom registers, serial gap alerts & Owner Audit Check",
    ],
    publicLabel: "Public Storefront · Counter QR Ready",
    publicTitle: "Shareable Store & Weekly Stock Page",
    publicDesc:
      "Give every customer and inspector a fast mobile link — zero private register or patient data exposed.",
    publicPoints: [
      "Clean /store/your-pharmacy link + printable A4 Counter QR Standee",
      "Drug Licence, Registered Pharmacist details & compressed photo",
      "Searchable weekly stock CSV with 50/page pagination",
      "Retail & Hospital PTR / PTC margin disclosure modes",
    ],
    featuresEyebrow: "Everything shipped today",
    featuresTitle: "Built for every city's medical store & pharmacist",
    featuresSub:
      "Every module sits neatly inside one fast bilingual interface — no bulky ERP menus or hidden add-ons.",
    stepsEyebrow: "Ready in 5 minutes",
    stepsTitle: "From counter book to live digital store",
    securityEyebrow: "Privacy & Reliability",
    securityTitle: "Your pharmacy data stays strictly yours.",
    securitySub:
      "Designed so counter staff move fast while statutory records remain isolated, hashed, and exportable.",
    trialTitle: `Start with a ${TRIAL_DAYS}-day free trial`,
    trialSub:
      "Explore every H1/X register, Public Store QR, Quick PIN, and backup tool free. No card required.",
    trialNote:
      "Your saved registers stay safe, exportable, and printable even after the trial (Rule 65 retention).",
    faqTitle: "Common questions from medical stores",
    footerTag: "Rule 65 Register & Public Store Platform",
  },
  hi: {
    navFeatures: "फ़ीचर्स",
    navStore: "पब्लिक स्टोर",
    navSecurity: "सुरक्षा",
    navPricing: "ट्रायल",
    signIn: "लॉगिन",
    eyebrow: "Rule 65 रजिस्टर · पब्लिक स्टोर QR · Quick PIN",
    heroTitleA: "अब सिर्फ H1 और X रजिस्टर नहीं।",
    heroTitleB: "आपके मेडिकल स्टोर का पूरा डिजिटल डेस्क।",
    heroDesc:
      "भारत के हर शहर व राज्य के मेडिकल स्टोर्स और फ़ार्मासिस्ट्स के लिए: हर दवा का अलग H1/X रजिस्टर (auto Old → New स्टॉक घटाव), पब्लिक स्टोर व काउंटर QR स्टैंडी (UP FSDA फ़ॉर्मेट सहित), Google लॉगिन + 4-Digit Quick Lock PIN, और 1-क्लिक बैकअप।",
    ctaPrimary: `${TRIAL_DAYS} दिन का फ्री ट्रायल शुरू करें`,
    ctaSecondary: "Google / Email से लॉगिन",
    trustItems: [
      "English व हिंदी",
      "1 बार Google लॉगिन + 4-Digit PIN",
      "फोन व Windows पर Installable ऐप",
      "कोई कार्ड नहीं चाहिए",
    ],
    tabH1: "H1 रजिस्टर",
    tabH1Short: "H1",
    tabStore: "पब्लिक स्टोर + QR",
    tabStoreShort: "QR स्टोर",
    tabPin: "Quick PIN",
    tabPinShort: "PIN",
    pillarsEyebrow: "दो सिस्टम। एक सिंपल डैशबोर्ड।",
    pillarsTitle: "गोपनीय Rule 65 रजिस्टर और ग्राहकों के लिए पब्लिक स्टोर पेज।",
    privateLabel: "प्राइवेट वॉल्ट · सिर्फ मालिक व स्टाफ",
    privateTitle: "गोपनीय Rule 65 रजिस्टर",
    privateDesc:
      "Row-Level Security से लॉक — कोई दूसरा स्टोर या ग्राहक आपका रजिस्टर कभी नहीं देख सकता।",
    privatePoints: [
      "Schedule H1 (51 दवाएँ) — हर दवा की अलग clean PDF",
      "हर सेल डालते ही Old → New स्टॉक अपने-आप माइनस",
      "Schedule X स्टॉक लेज़र (16 दवाएँ) + नेगेटिव स्टॉक ब्लॉक",
      "कस्टम रजिस्टर, सीरियल गैप अलर्ट और Owner Audit Check",
    ],
    publicLabel: "पब्लिक स्टोरफ्रंट · काउंटर QR के साथ",
    publicTitle: "शेयर करने योग्य स्टोर व साप्ताहिक स्टॉक पेज",
    publicDesc:
      "ग्राहकों और इंस्पेक्टर के लिए तेज़ मोबाइल लिंक — कोई निजी रजिस्टर या मरीज़ डेटा कभी सार्वजनिक नहीं।",
    publicPoints: [
      "साफ़ /store/your-pharmacy लिंक + प्रिंट-रेडी A4 QR स्टैंडी",
      "ड्रग लाइसेंस, पंजीकृत फ़ार्मासिस्ट विवरण व फ़ोटो अपलोड",
      "50/पेज पेजिनेशन के साथ खोजने योग्य साप्ताहिक स्टॉक CSV",
      "रिटेल व हॉस्पिटल PTR / PTC मार्जिन डिस्प्ले मोड",
    ],
    featuresEyebrow: "आज सब कुछ लाइव है",
    featuresTitle: "हर शहर के मेडिकल स्टोर व फ़ार्मासिस्ट के लिए",
    featuresSub: "हर ज़रूरी टूल एक तेज़, द्विभाषी स्क्रीन में — बिना भारी-भरकम ERP झंझट के।",
    stepsEyebrow: "5 मिनट में तैयार",
    stepsTitle: "हाथ के रजिस्टर से लाइव डिजिटल स्टोर तक",
    securityEyebrow: "गोपनीयता व सुरक्षा",
    securityTitle: "आपका डेटा पूरी तरह आपका रहता है।",
    securitySub: "काउंटर पर तेज़ काम, और कानूनी रिकॉर्ड पूरी तरह सुरक्षित, hashed व exportable।",
    trialTitle: `${TRIAL_DAYS} दिन का फ्री ट्रायल शुरू करें`,
    trialSub:
      "H1/X रजिस्टर, पब्लिक स्टोर QR, Quick PIN और बैकअप टूल फ्री में आज़माएँ। कार्ड की ज़रूरत नहीं।",
    trialNote:
      "ट्रायल के बाद भी आपके सेव किए हुए रजिस्टर सुरक्षित, प्रिंटेबल और एक्सपोर्ट के लिए उपलब्ध रहते हैं।",
    faqTitle: "मेडिकल स्टोर ओनर्स के आम सवाल",
    footerTag: "Rule 65 रजिस्टर व पब्लिक स्टोर प्लेटफ़ॉर्म",
  },
} as const;

const FEATURES = [
  {
    icon: BookOpenCheck,
    tone: "bg-teal-50 text-teal-700 border-teal-200/70",
    enTitle: "Schedule H1 Register (51 Drugs)",
    hiTitle: "Schedule H1 रजिस्टर (51 दवाएँ)",
    enDesc:
      "Each medicine gets its own clean PDF page with automatic Old → New stock deduction, Rule 65(3)(1)(a)–(g) columns, and 3-year retention tracking.",
    hiDesc:
      "हर दवा का अलग PDF पेज, अपने-आप Old → New स्टॉक घटाव, Rule 65 कॉलम और 3 साल का रिकॉर्ड ट्रैकिंग।",
    tag: "Per-Drug PDF",
  },
  {
    icon: Scale,
    tone: "bg-rose-50 text-rose-700 border-rose-200/70",
    enTitle: "Schedule X Stock Ledger (16 Drugs)",
    hiTitle: "Schedule X स्टॉक लेज़र (16 दवाएँ)",
    enDesc:
      "Track stock received and supplied per controlled drug. Guards block negative balances, missing written orders, and repeat-dispensing errors.",
    hiDesc:
      "हर नियंत्रित दवा का प्राप्त व बेचा गया स्टॉक ट्रैक करें। नेगेटिव स्टॉक और गलत रिपीट एंट्री ब्लॉक होती है।",
    tag: "Stock Guard",
  },
  {
    icon: QrCode,
    tone: "bg-cyan-50 text-cyan-700 border-cyan-200/70",
    enTitle: "Public Store & Counter QR Standee",
    hiTitle: "पब्लिक स्टोर व काउंटर QR स्टैंडी",
    enDesc:
      "Launch /store/your-name in 30 seconds for any city in India — Drug Licence, pharmacist photo (<25 KB), weekly CSV stock (50/page), Retail & Hospital PTR/PTC modes (UP FSDA ready), and A4 QR print.",
    hiDesc:
      "भारत के किसी भी शहर के लिए 30 सेकंड में /store/your-name लाइव करें: ड्रग लाइसेंस, फ़ार्मासिस्ट फ़ोटो, साप्ताहिक स्टॉक CSV, PTR/PTC मोड (UP FSDA ready) और A4 QR स्टैंडी प्रिंट।",
    tag: "Pan-India + UP FSDA",
  },
  {
    icon: KeyRound,
    tone: "bg-amber-50 text-amber-700 border-amber-200/70",
    enTitle: "Google Sign-In + 4-Digit Quick PIN",
    hiTitle: "Google लॉगिन + 4-Digit Quick PIN",
    enDesc:
      "Sign in once and stay signed in. Set a 4-digit PIN for instant counter unlock — only a salted PBKDF2 hash syncs to your account so new phones remember it.",
    hiDesc:
      "एक बार लॉगिन करें और बार-बार पासवर्ड न डालें। 4-अंकों के PIN से instant unlock — सिर्फ salted PBKDF2 hash क्लाउड में सिंक होता है।",
    tag: "New · 0 Unlock Calls",
  },
  {
    icon: Smartphone,
    tone: "bg-emerald-50 text-emerald-700 border-emerald-200/70",
    enTitle: "Installable App & Local Backups",
    hiTitle: "Installable ऐप व पूरा बैकअप",
    enDesc:
      "Install straight to Windows, Android, or iPhone home screen. Export full JSON backups to your PC folder or download H1 & X CSV sheets anytime.",
    hiDesc:
      "Windows, Android या iPhone पर सीधे ऐप की तरह इंस्टॉल करें। पूरा JSON बैकअप या H1/X CSV कभी भी डाउनलोड करें।",
    tag: "PWA + Export",
  },
  {
    icon: ClipboardCheck,
    tone: "bg-slate-100 text-slate-700 border-slate-200",
    enTitle: "Audit Check, Roles & A4 Print",
    hiTitle: "ऑडिट चेक, स्टाफ रोल व A4 प्रिंट",
    enDesc:
      "Owner, Pharmacist & Cashier roles keep staff scoped safely. Inspection Check flags missing batches, serial gaps, and expiring holds before a visit.",
    hiDesc:
      "Owner, Pharmacist और Cashier रोल से सुरक्षित पहुँच। इंस्पेक्शन से पहले सीरियल गैप और अधूरी एंट्री तुरंत दिखें।",
    tag: "Inspection Ready",
  },
];

const STEPS = [
  {
    num: "01",
    enTitle: "Sign in with Google or Email",
    hiTitle: "Google या Email से लॉगिन करें",
    enDesc: "Create your pharmacy workspace in seconds and add your Drug Licence No. in Settings.",
    hiDesc: "कुछ सेकंड में अपना स्टोर बनाएँ और Settings में Drug Licence No. जोड़ें।",
  },
  {
    num: "02",
    enTitle: "Record H1/X & enable Public Store",
    hiTitle: "H1/X एंट्री और पब्लिक स्टोर चालू करें",
    enDesc: "Log sales with auto stock deduction, set a 4-digit Quick PIN, and upload your weekly stock CSV.",
    hiDesc: "Auto स्टॉक घटाव के साथ एंट्री करें, 4-Digit PIN सेट करें और साप्ताहिक स्टॉक CSV डालें।",
  },
  {
    num: "03",
    enTitle: "Print A4 sheets & Counter QR",
    hiTitle: "A4 रजिस्टर व काउंटर QR प्रिंट करें",
    enDesc: "Download clean per-drug PDFs for inspection, place your QR standee on the counter, and export backups.",
    hiDesc: "इंस्पेक्शन के लिए अलग-अलग PDF प्रिंट करें, काउंटर पर QR स्टैंडी लगाएँ और बैकअप सेव रखें।",
  },
];

const FAQS = [
  {
    enQ: "Will my private H1 / X register show on my Public Store QR page?",
    hiQ: "क्या मेरा निजी H1/X रजिस्टर पब्लिक स्टोर QR पेज पर दिखेगा?",
    enA: "Never. Your public page only reads explicitly enabled fields (licence, pharmacist, and weekly stock list) through a read-only database function. H1/X entries, patient details, prescribers, and emails stay 100% private.",
    hiA: "बिलकुल नहीं। पब्लिक पेज पर सिर्फ वही जानकारी दिखती है जो आप खुद ON करते हैं (लाइसेंस, फ़ार्मासिस्ट और साप्ताहिक स्टॉक)। H1/X रजिस्टर, मरीज़ और डॉक्टर डेटा हमेशा गोपनीय रहता है।",
  },
  {
    enQ: "Do I have to type my email and password every day at the counter?",
    hiQ: "क्या रोज़ काउंटर पर ईमेल और पासवर्ड डालना पड़ेगा?",
    enA: "No. Sign in once with Google or Email and your session stays saved on the device. Turn on the optional 4-digit Quick Lock PIN in Settings to lock and unlock the counter in a second with zero extra login calls.",
    hiA: "नहीं। एक बार Google या Email से लॉगिन करने के बाद सेशन डिवाइस पर सेव रहता है। Settings में 4-Digit Quick Lock PIN चालू करके 1 सेकंड में अनलॉक करें।",
  },
  {
    enQ: "Can I use DeepH1X on both my phone and laptop?",
    hiQ: "क्या DeepH1X फोन और लैपटॉप दोनों पर चलेगा?",
    enA: "Yes. Entries, Settings, Public Store data, and your salted PIN hash sync through the cloud across phone and laptop — and you can install DeepH1X like an app on Windows, Android, or iPhone.",
    hiA: "हाँ। आपकी एंट्री, सेटिंग्स, पब्लिक स्टोर और PIN hash फोन व लैपटॉप दोनों पर सिंक रहते हैं, और आप इसे Windows/Android/iPhone पर ऐप की तरह इंस्टॉल कर सकते हैं।",
  },
  {
    enQ: "What happens to my records after the 7-day free trial?",
    hiQ: "7 दिन के फ्री ट्रायल के बाद मेरे डेटा का क्या होगा?",
    enA: "Your saved registers remain safe, readable, printable, and exportable as JSON or CSV backups anytime. We will clearly announce future plans before any billing starts.",
    hiA: "आपके सेव किए गए रिकॉर्ड सुरक्षित, प्रिंटेबल और JSON/CSV बैकअप के रूप में एक्सपोर्ट के लिए हमेशा उपलब्ध रहेंगे।",
  },
  {
    enQ: "Does DeepH1X work outside Uttar Pradesh?",
    hiQ: "क्या DeepH1X उत्तर प्रदेश (UP) के बाहर भी चलता है?",
    enA: "Yes. Schedule H1 & X (Rule 65) apply nationwide across India — pharmacies in Uttarakhand, UP, Delhi, Maharashtra, Rajasthan, Bihar, MP, and every other state can use it. The Public Store & Counter QR page also supports UP FSDA disclosure rules.",
    hiA: "हाँ। Schedule H1 और X (Rule 65) पूरे भारत में लागू होते हैं — उत्तराखंड, UP, दिल्ली, महाराष्ट्र, राजस्थान, बिहार, MP सहित हर राज्य के मेडिकल स्टोर इसे इस्तेमाल कर सकते हैं। UP FSDA डिस्क्लोज़र फ़ॉर्मेट भी इसमें तैयार है।",
  },
];

export default function LandingPage() {
  const [lang, setLang] = useState<Lang>("en");
  const [tab, setTab] = useState<PreviewTab>("h1");
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const c = COPY[lang];

  return (
    <div className="min-h-screen overflow-x-hidden bg-background text-foreground">
      {/* Top navigation */}
      <header className="sticky top-0 z-30 border-b border-border/80 bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 md:px-6">
          <Link href="/" className="flex shrink-0 items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <span className="text-lg font-extrabold tracking-tight">
              Deep<em className="not-italic text-primary">H1X</em>
            </span>
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-medium text-muted-foreground lg:flex">
            <a href="#features" className="transition-colors hover:text-foreground">
              {c.navFeatures}
            </a>
            <a href="#pillars" className="transition-colors hover:text-foreground">
              {c.navStore}
            </a>
            <a href="#security" className="transition-colors hover:text-foreground">
              {c.navSecurity}
            </a>
            <a href="#pricing" className="transition-colors hover:text-foreground">
              {c.navPricing}
            </a>
          </nav>

          <div className="flex items-center gap-2">
            {/* Bilingual toggle */}
            <div
              className="inline-flex items-center rounded-lg border bg-card p-0.5 text-[11px] font-semibold"
              role="group"
              aria-label="Language toggle"
            >
              <button
                type="button"
                onClick={() => setLang("en")}
                className={`rounded-md px-2 py-1 transition-colors ${
                  lang === "en"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLang("hi")}
                className={`rounded-md px-2 py-1 transition-colors ${
                  lang === "hi"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                हिंदी
              </button>
            </div>

            <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
              <Link href="/login">{c.signIn}</Link>
            </Button>
            <Button asChild size="sm" className="whitespace-nowrap">
              <Link href="/register">
                <span className="hidden sm:inline">{c.ctaPrimary}</span>
                <span className="sm:hidden">{lang === "hi" ? "शुरू करें" : "Start Free"}</span>
                <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Hero with interactive 3-tab product preview */}
      <section className="relative border-b bg-[radial-gradient(ellipse_at_top_right,oklch(0.92_0.04_178/0.55),transparent_55%)]">
        <div className="mx-auto grid max-w-6xl items-center gap-7 px-4 py-8 md:px-6 md:py-16 lg:grid-cols-[1.08fr_0.92fr] lg:gap-12">
          <div className="space-y-4">
            <Badge
              variant="outline"
              className="gap-1.5 border-primary/25 bg-card/80 px-3 py-1 text-[11px] font-semibold text-foreground"
            >
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              {c.eyebrow}
            </Badge>

            <h1 className="text-3xl font-extrabold leading-[1.12] tracking-tight sm:text-4xl lg:text-[2.95rem]">
              {c.heroTitleA}{" "}
              <span className="text-primary">{c.heroTitleB}</span>
            </h1>

            <p className="max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base md:text-[1.05rem]">
              <span className="hidden sm:inline">{c.heroDesc}</span>
              <span className="sm:hidden">
                {lang === "hi"
                  ? "हर शहर के मेडिकल स्टोर के लिए: H1/X रजिस्टर (auto स्टॉक घटाव), पब्लिक स्टोर QR, Google लॉगिन + Quick PIN और 1-क्लिक बैकअप।"
                  : "For medical stores across India: H1/X registers (auto stock minus), Public Store QR, Google Sign-In + Quick PIN, and 1-click backups."}
              </span>
            </p>

            <div className="flex flex-wrap gap-2.5 pt-0.5 sm:gap-3 sm:pt-1">
              <Button asChild size="lg" className="h-10 flex-1 px-4 sm:h-11 sm:flex-none sm:px-6">
                <Link href="/register">
                  {c.ctaPrimary}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                size="lg"
                className="h-10 flex-1 bg-card px-4 sm:h-11 sm:flex-none sm:px-5"
              >
                <Link href="/login">{lang === "hi" ? "लॉगिन" : "Sign in"}</Link>
              </Button>
            </div>

            <div className="hidden grid-cols-2 gap-2 pt-2 text-xs text-muted-foreground sm:grid">
              {c.trustItems.map((item) => (
                <span key={item} className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-primary" />
                  <span>{item}</span>
                </span>
              ))}
            </div>
          </div>

          {/* Interactive 3-tab product preview */}
          <div className="min-w-0">
            <div className="mb-2.5 grid grid-cols-3 gap-1 rounded-xl border bg-card p-1 shadow-xs">
              {(
                [
                  { id: "h1", label: c.tabH1, shortLabel: c.tabH1Short, icon: BookOpenCheck },
                  { id: "store", label: c.tabStore, shortLabel: c.tabStoreShort, icon: QrCode },
                  { id: "pin", label: c.tabPin, shortLabel: c.tabPinShort, icon: KeyRound },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={`flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-2 py-2 text-xs font-semibold transition-all ${
                      active
                        ? "bg-sidebar text-sidebar-foreground shadow-xs"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="hidden sm:inline">{item.label}</span>
                    <span className="sm:hidden">{item.shortLabel}</span>
                  </button>
                );
              })}
            </div>

            <div className="overflow-hidden rounded-2xl border bg-card shadow-lg">
              {tab === "h1" && (
                <div className="bg-white text-slate-900">
                  <div className="flex items-center justify-between gap-2 border-b-2 border-double border-slate-800 px-4 py-3.5">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-primary">
                        Personal Drug PDF · A4
                      </p>
                      <p className="mt-0.5 text-sm font-bold">
                        Schedule H1 — Cefixime 200mg
                      </p>
                    </div>
                    <Badge variant="outline" className="border-slate-300 font-mono text-[10px] text-slate-700">
                      Rule 65(3)(1)
                    </Badge>
                  </div>
                  <div className="overflow-x-auto p-3.5 text-[11px]">
                    <table className="w-full min-w-[300px] border-collapse">
                      <thead>
                        <tr className="bg-slate-100 text-slate-700">
                          <th className="border border-slate-300 px-2 py-1.5 text-left font-bold">S.No</th>
                          <th className="border border-slate-300 px-2 py-1.5 text-left font-bold">Date</th>
                          <th className="border border-slate-300 px-2 py-1.5 text-right font-bold">Old</th>
                          <th className="border border-slate-300 px-2 py-1.5 text-right font-bold">Sold</th>
                          <th className="border border-slate-300 px-2 py-1.5 text-right font-bold">New</th>
                        </tr>
                      </thead>
                      <tbody className="font-mono">
                        <tr>
                          <td className="border border-slate-300 px-2 py-2">0001</td>
                          <td className="border border-slate-300 px-2 py-2">27/12/26</td>
                          <td className="border border-slate-300 px-2 py-2 text-right">1,000</td>
                          <td className="border border-slate-300 px-2 py-2 text-right text-rose-700">-100</td>
                          <td className="border border-slate-300 px-2 py-2 text-right font-bold text-teal-700">900</td>
                        </tr>
                        <tr className="bg-slate-50">
                          <td className="border border-slate-300 px-2 py-2">0002</td>
                          <td className="border border-slate-300 px-2 py-2">28/12/26</td>
                          <td className="border border-slate-300 px-2 py-2 text-right">900</td>
                          <td className="border border-slate-300 px-2 py-2 text-right text-rose-700">-50</td>
                          <td className="border border-slate-300 px-2 py-2 text-right font-bold text-teal-700">850</td>
                        </tr>
                      </tbody>
                    </table>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-2.5 text-[10px] text-slate-500">
                      <span>No medicine mix-up · 3-year retention</span>
                      <span className="inline-flex items-center gap-1 font-semibold text-primary">
                        <Printer className="h-3 w-3" /> 1-click print
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {tab === "store" && (
                <div className="space-y-4 p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <span className="inline-flex items-center gap-1 rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-[10px] font-semibold text-teal-800">
                        <Globe2 className="h-3 w-3" /> Public Store Disclosure
                      </span>
                      <h3 className="mt-2 truncate text-base font-bold">
                        Shree Ganesh Medical
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        DL: 20B-44120 · Any Indian City
                      </p>
                    </div>
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border-2 border-dashed border-primary/40 bg-primary/5 text-primary">
                      <QrCode className="h-8 w-8" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div className="rounded-lg border bg-muted/40 p-2.5">
                      <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                        Pharmacist
                      </p>
                      <p className="mt-0.5 font-semibold">R. K. Sharma</p>
                      <p className="font-mono text-[10px] text-muted-foreground">State Reg. #18492</p>
                    </div>
                    <div className="rounded-lg border bg-muted/40 p-2.5">
                      <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                        Mode &amp; Stock
                      </p>
                      <p className="mt-0.5 font-semibold">Hospital PTR/PTC</p>
                      <p className="text-[10px] font-medium text-teal-700">Updated today · 50/pg</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between rounded-lg border bg-background px-3 py-2 text-[11px]">
                    <span className="truncate font-mono text-muted-foreground">
                      /store/shree-ganesh-medical
                    </span>
                    <span className="shrink-0 font-semibold text-primary">QR A4 Ready</span>
                  </div>
                </div>
              )}

              {tab === "pin" && (
                <div className="flex flex-col items-center p-6 text-center">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <p className="mt-3 text-base font-bold">Unlock DeepH1X</p>
                  <p className="text-[11px] text-muted-foreground">
                    Logged in once via Google · instant counter lock
                  </p>
                  <div className="mt-4 flex items-center gap-3.5">
                    <span className="h-3 w-3 rounded-full bg-primary" />
                    <span className="h-3 w-3 rounded-full bg-primary" />
                    <span className="h-3 w-3 rounded-full bg-primary" />
                    <span className="h-3 w-3 rounded-full border-2 border-muted-foreground/40" />
                  </div>
                  <div className="mt-4 grid w-full max-w-[210px] grid-cols-3 gap-1.5 font-mono text-sm font-semibold">
                    {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((n) => (
                      <div
                        key={n}
                        className="flex h-9 items-center justify-center rounded-lg border bg-muted/40"
                      >
                        {n}
                      </div>
                    ))}
                  </div>
                  <p className="mt-3.5 inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-[10px] font-semibold text-teal-800">
                    <Lock className="h-3 w-3" /> PBKDF2-SHA256 hash · 0 unlock API calls
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Deep pine 2-pillar architectural split + compact comparison */}
      <section id="pillars" className="border-b bg-sidebar text-sidebar-foreground">
        <div className="mx-auto max-w-6xl px-4 py-10 md:px-6 md:py-18">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-sidebar-primary">
              {c.pillarsEyebrow}
            </p>
            <h2 className="mt-1.5 text-xl font-bold tracking-tight text-white sm:text-2xl md:text-3xl">
              {c.pillarsTitle}
            </h2>
          </div>

          <div className="mt-6 grid gap-3.5 sm:gap-5 md:grid-cols-2">
            {/* Private Compliance Vault */}
            <div className="rounded-2xl border border-white/12 bg-white/5 p-4 backdrop-blur-sm sm:p-6">
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                <Lock className="h-3.5 w-3.5" />
                {c.privateLabel}
              </div>
              <h3 className="mt-2 text-lg font-bold text-white sm:text-xl">{c.privateTitle}</h3>
              <p className="mt-1 hidden text-sm leading-relaxed text-sidebar-foreground/75 sm:block">
                {c.privateDesc}
              </p>
              <ul className="mt-3.5 space-y-2 text-xs text-sidebar-foreground/90 sm:mt-5 sm:space-y-2.5 sm:text-sm">
                {c.privatePoints.map((pt) => (
                  <li key={pt} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sidebar-primary sm:h-4 sm:w-4" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Public Storefront */}
            <div className="rounded-2xl border border-sidebar-primary/35 bg-sidebar-primary/10 p-4 backdrop-blur-sm sm:p-6">
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-sidebar-primary">
                <Globe2 className="h-3.5 w-3.5" />
                {c.publicLabel}
              </div>
              <h3 className="mt-2 text-lg font-bold text-white sm:text-xl">{c.publicTitle}</h3>
              <p className="mt-1 hidden text-sm leading-relaxed text-sidebar-foreground/75 sm:block">
                {c.publicDesc}
              </p>
              <ul className="mt-3.5 space-y-2 text-xs text-sidebar-foreground/90 sm:mt-5 sm:space-y-2.5 sm:text-sm">
                {c.publicPoints.map((pt) => (
                  <li key={pt} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sidebar-primary sm:h-4 sm:w-4" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Honest comparison strip: Basic QR Sites vs DeepH1X */}
          <div className="mt-6 overflow-hidden rounded-2xl border border-white/12 bg-black/20">
            <div className="grid grid-cols-[1.4fr_0.8fr_0.8fr] border-b border-white/10 px-4 py-2.5 text-[10px] font-bold uppercase tracking-wider text-sidebar-foreground/70 sm:text-xs">
              <span>{lang === "hi" ? "क्या मिलता है" : "Capability"}</span>
              <span className="text-center">{lang === "hi" ? "आम QR साइट" : "Basic QR Site"}</span>
              <span className="text-center text-sidebar-primary">DeepH1X</span>
            </div>
            {[
              {
                en: "Public Store + Counter QR + Stock CSV",
                hi: "पब्लिक स्टोर + QR + स्टॉक CSV",
                basic: true,
                deep: true,
              },
              {
                en: "Hospital PTR / PTC & Pharmacist Photo",
                hi: "PTR/PTC + फ़ार्मासिस्ट फ़ोटो",
                basic: true,
                deep: true,
              },
              {
                en: "Schedule H1 (51) & X (16) Rule 65 Register",
                hi: "Schedule H1 व X रजिस्टर (Rule 65)",
                basic: false,
                deep: true,
              },
              {
                en: "Auto Old → New Stock & Per-Drug PDF",
                hi: "Auto स्टॉक घटाव + अलग दवा PDF",
                basic: false,
                deep: true,
              },
              {
                en: "Google Login, 4-Digit PIN & Cloud RLS",
                hi: "Google लॉगिन, 4-Digit PIN व RLS",
                basic: false,
                deep: true,
              },
            ].map((row) => (
              <div
                key={row.en}
                className="grid grid-cols-[1.4fr_0.8fr_0.8fr] items-center border-b border-white/8 px-4 py-2.5 text-xs last:border-b-0 sm:text-sm"
              >
                <span className="text-sidebar-foreground/90">
                  {lang === "hi" ? row.hi : row.en}
                </span>
                <span className="text-center text-sidebar-foreground/50">
                  {row.basic ? "✓" : "—"}
                </span>
                <span className="text-center font-bold text-sidebar-primary">
                  {row.deep ? "✓" : "—"}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Feature grid (compact on mobile so scroll stays short) */}
      <section id="features" className="mx-auto max-w-6xl px-4 py-10 md:px-6 md:py-18">
        <div className="flex flex-col justify-between gap-3 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">
              {c.featuresEyebrow}
            </p>
            <h2 className="mt-1.5 text-xl font-bold tracking-tight sm:text-2xl md:text-3xl">
              {c.featuresTitle}
            </h2>
            <p className="mt-1.5 hidden text-sm text-muted-foreground sm:block md:text-base">
              {c.featuresSub}
            </p>
          </div>
          <Button asChild variant="outline" size="sm" className="hidden w-fit bg-card sm:inline-flex">
            <Link href="/register">
              {c.ctaPrimary}
              <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:mt-9 sm:gap-4 lg:grid-cols-3">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.enTitle}
                className="group flex flex-col rounded-2xl border bg-card p-3.5 shadow-xs transition-all hover:-translate-y-0.5 hover:border-primary/35 hover:shadow-md sm:p-5"
              >
                <div className="flex items-start justify-between gap-2">
                  <span
                    className={`flex h-8 w-8 items-center justify-center rounded-lg border sm:h-10 sm:w-10 sm:rounded-xl ${f.tone}`}
                  >
                    <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                  </span>
                  <span className="hidden rounded-full bg-muted px-2.5 py-0.5 text-[10px] font-semibold text-muted-foreground sm:inline-flex">
                    {f.tag}
                  </span>
                </div>
                <h3 className="mt-2.5 text-xs font-bold leading-snug tracking-tight sm:mt-4 sm:text-base">
                  {lang === "hi" ? f.hiTitle : f.enTitle}
                </h3>
                <p className="mt-1.5 hidden text-sm leading-relaxed text-muted-foreground sm:block">
                  {lang === "hi" ? f.hiDesc : f.enDesc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Security strip */}
      <section id="security" className="border-y bg-card">
        <div className="mx-auto grid max-w-6xl items-center gap-6 px-4 py-9 md:px-6 md:py-12 lg:grid-cols-[1fr_1.15fr]">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">
              {c.securityEyebrow}
            </p>
            <h2 className="mt-1.5 text-xl font-bold tracking-tight sm:text-2xl md:text-3xl">
              {c.securityTitle}
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground sm:text-sm md:text-base">
              {c.securitySub}
            </p>
            <div className="mt-3 flex flex-wrap gap-4 text-xs font-semibold">
              <Link href="/privacy" className="text-primary underline underline-offset-4">
                Privacy Policy
              </Link>
              <Link href="/terms" className="text-primary underline underline-offset-4">
                Terms of Service
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
            {[
              {
                icon: ShieldCheck,
                title: "Row-Level Security",
                desc: "Every table is isolated per pharmacy & user. No cross-store leaks.",
              },
              {
                icon: KeyRound,
                title: "PBKDF2 PIN Hash",
                desc: "100,000 SHA-256 rounds. Plain PINs are never saved anywhere.",
              },
              {
                icon: Download,
                title: "Own Your Backups",
                desc: "Download full JSON & H1/X CSV backups directly to your PC folder.",
              },
              {
                icon: Building2,
                title: "Zero Public Leaks",
                desc: "/store/<slug> serves read-only public fields only — H1/X stay sealed.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="rounded-xl border bg-background p-3 sm:p-4">
                  <Icon className="h-4 w-4 text-primary" />
                  <p className="mt-1.5 text-xs font-semibold sm:mt-2 sm:text-sm">{item.title}</p>
                  <p className="mt-1 hidden text-xs leading-relaxed text-muted-foreground sm:block">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-6xl px-4 py-10 md:px-6 md:py-16">
        <div className="max-w-xl">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">
            {c.stepsEyebrow}
          </p>
          <h2 className="mt-1.5 text-xl font-bold tracking-tight sm:text-2xl md:text-3xl">
            {c.stepsTitle}
          </h2>
        </div>

        <div className="mt-5 grid gap-3 sm:mt-8 md:grid-cols-3 md:gap-4">
          {STEPS.map((s) => (
            <div key={s.num} className="flex items-start gap-3 rounded-2xl border bg-card p-4 shadow-xs sm:block sm:p-6">
              <span className="shrink-0 font-mono text-xs font-extrabold tracking-widest text-primary">
                {s.num}
              </span>
              <div className="min-w-0 sm:mt-2">
                <h3 className="text-sm font-bold sm:text-base">
                  {lang === "hi" ? s.hiTitle : s.enTitle}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                  {lang === "hi" ? s.hiDesc : s.enDesc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Single focused 7-Day Free Trial (paid plans parked in docs/FUTURE_PRICING_PLANS.md) */}
      <section id="pricing" className="border-t bg-muted/40">
        <div className="mx-auto max-w-6xl px-4 py-14 md:px-6 md:py-20">
          <div className="mx-auto max-w-xl text-center">
            <h2 className="text-2xl font-bold tracking-tight md:text-3xl">{c.trialTitle}</h2>
            <p className="mt-2 text-sm text-muted-foreground md:text-base">{c.trialSub}</p>
          </div>

          <div className="mx-auto mt-8 max-w-lg rounded-2xl border-2 border-primary bg-card p-6 shadow-md sm:p-8">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-lg font-bold">{FREE_TRIAL_PLAN.name}</h3>
              <Badge>{FREE_TRIAL_PLAN.badge}</Badge>
            </div>
            <p className="mt-3 text-4xl font-extrabold tracking-tight">
              {FREE_TRIAL_PLAN.price}
              <span className="text-sm font-medium text-muted-foreground">
                {" "}
                {FREE_TRIAL_PLAN.cadence}
              </span>
            </p>
            <ul className="mt-6 grid gap-2.5 text-sm text-muted-foreground sm:grid-cols-2">
              {FREE_TRIAL_PLAN.features.map((feat) => (
                <li key={feat.en} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <span>{lang === "hi" ? feat.hi : feat.en}</span>
                </li>
              ))}
            </ul>
            <Button asChild size="lg" className="mt-7 h-11 w-full">
              <Link href="/register">
                {lang === "hi" ? c.ctaPrimary : FREE_TRIAL_PLAN.cta}
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
            <p className="mt-3 text-center text-xs text-muted-foreground">{c.trialNote}</p>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-3xl px-4 py-14 md:px-6 md:py-18">
        <h2 className="text-center text-2xl font-bold tracking-tight md:text-3xl">{c.faqTitle}</h2>
        <div className="mt-8 space-y-2.5">
          {FAQS.map((f, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={f.enQ} className="overflow-hidden rounded-xl border bg-card">
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold hover:bg-muted/40"
                >
                  <span>{lang === "hi" ? f.hiQ : f.enQ}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className="border-t px-5 py-3.5 text-sm leading-relaxed text-muted-foreground">
                    {lang === "hi" ? f.hiA : f.enA}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t bg-card">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-8 text-xs text-muted-foreground md:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <ShieldCheck className="h-4 w-4" />
            </span>
            <span className="font-bold text-foreground">DeepH1X</span>
            <span>· {c.footerTag}</span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/privacy" className="hover:text-foreground">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:text-foreground">
              Terms
            </Link>
            <Link href="/login" className="hover:text-foreground">
              Sign in
            </Link>
            <Link href="/register" className="hover:text-foreground">
              Create account
            </Link>
            <Link href="/forgot-password" className="hover:text-foreground">
              Forgot password
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
