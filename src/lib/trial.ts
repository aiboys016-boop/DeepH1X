export const TRIAL_DAYS = 7;
const DAY_MS = 24 * 60 * 60 * 1000;

export interface PlanDefinition {
  id: "trial";
  name: string;
  nameHi: string;
  badge: string;
  badgeHi: string;
  price: string;
  cadence: string;
  cadenceHi: string;
  cta: string;
  ctaHi: string;
  features: Array<{ en: string; hi: string }>;
}

/**
 * Single source of truth for the active DeepH1X offer.
 * Paid plans (Store Plan, Multi-Store) are parked in docs/FUTURE_PRICING_PLANS.md.
 */
export const FREE_TRIAL_PLAN: PlanDefinition = {
  id: "trial",
  name: "7-Day Free Trial",
  nameHi: "7 दिन का फ़्री ट्रायल",
  badge: "Available now",
  badgeHi: "अभी उपलब्ध",
  price: "₹0",
  cadence: "for 7 days",
  cadenceHi: "7 दिनों के लिए",
  cta: "Start 7-Day Free Trial",
  ctaHi: "7 दिन का फ़्री ट्रायल शुरू करें",
  features: [
    { en: "Schedule H1 register (51 drugs)", hi: "अनुसूची H1 रजिस्टर (51 दवाएँ)" },
    { en: "Schedule X stock ledger (16 drugs)", hi: "अनुसूची X स्टॉक लेज़र (16 दवाएँ)" },
    { en: "Per-medicine Stock Book & A4 PDF", hi: "हर दवा की अलग स्टॉक बुक और A4 PDF" },
    { en: "Inspection Check & private Rx photos", hi: "इंस्पेक्शन जाँच और प्राइवेट पर्ची फ़ोटो" },
    { en: "Cloud sync across phone & laptop", hi: "फ़ोन और लैपटॉप पर क्लाउड सिंक" },
    { en: "English / हिंदी toggle · Offline ready", hi: "अंग्रेज़ी / हिंदी · ऑफ़लाइन तैयार" },
  ],
};

export type TrialStatus = "active" | "trial" | "expired";

export interface TrialState {
  status: TrialStatus;
  daysLeft: number;
  daysUsed: number;
  progressPct: number;
  endsAt: Date | null;
  planKey: string;
}

const PAID_PLANS = new Set(["pro", "store", "multi", "active", "paid"]);

export function getTrialState(
  pharmacy:
    | {
        subscription_plan?: string | null;
        subscription_expires_at?: string | null;
        created_at?: string | null;
      }
    | null
    | undefined,
  nowMs: number = Date.now()
): TrialState {
  const planKey = (pharmacy?.subscription_plan ?? "trial").toLowerCase().trim();
  if (PAID_PLANS.has(planKey)) {
    return {
      status: "active",
      daysLeft: 0,
      daysUsed: TRIAL_DAYS,
      progressPct: 100,
      endsAt: pharmacy?.subscription_expires_at ? new Date(pharmacy.subscription_expires_at) : null,
      planKey,
    };
  }

  let endMs: number | null = null;
  if (pharmacy?.subscription_expires_at) {
    const parsed = Date.parse(pharmacy.subscription_expires_at);
    if (Number.isFinite(parsed)) endMs = parsed;
  }
  if (endMs === null && pharmacy?.created_at) {
    const created = Date.parse(pharmacy.created_at);
    if (Number.isFinite(created)) endMs = created + TRIAL_DAYS * DAY_MS;
  }

  if (endMs === null) {
    return {
      status: "trial",
      daysLeft: TRIAL_DAYS,
      daysUsed: 0,
      progressPct: 14,
      endsAt: new Date(nowMs + TRIAL_DAYS * DAY_MS),
      planKey: "trial",
    };
  }

  const remainingMs = endMs - nowMs;
  if (remainingMs <= 0) {
    return {
      status: "expired",
      daysLeft: 0,
      daysUsed: TRIAL_DAYS,
      progressPct: 100,
      endsAt: new Date(endMs),
      planKey,
    };
  }

  const daysLeft = Math.min(TRIAL_DAYS, Math.max(1, Math.ceil(remainingMs / DAY_MS)));
  const daysUsed = Math.max(0, TRIAL_DAYS - daysLeft);
  const progressPct = Math.min(100, Math.max(14, Math.round((daysUsed / TRIAL_DAYS) * 100)));

  return {
    status: "trial",
    daysLeft,
    daysUsed,
    progressPct,
    endsAt: new Date(endMs),
    planKey,
  };
}

export function formatTrialDate(date: Date | null, lang: "en" | "hi"): string {
  if (!date) return "";
  try {
    return new Intl.DateTimeFormat(lang === "hi" ? "hi-IN" : "en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}
