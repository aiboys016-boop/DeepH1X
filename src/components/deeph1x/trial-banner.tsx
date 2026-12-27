"use client";

import { Clock, ShieldCheck } from "lucide-react";
import type { CurrentPharmacy } from "@/hooks/use-auth";
import { useLanguage } from "@/lib/i18n";
import { formatTrialDate, getTrialState, TRIAL_DAYS } from "@/lib/trial";
import { Badge } from "@/components/ui/badge";

interface TrialBannerProps {
  pharmacy: CurrentPharmacy | null;
}

export default function TrialBanner({ pharmacy }: TrialBannerProps) {
  const { t, lang } = useLanguage();
  const state = getTrialState(pharmacy);
  const endsLabel = formatTrialDate(state.endsAt, lang);

  if (state.status === "active") {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-teal-200 bg-teal-50/60 px-4 py-2.5 text-sm">
        <span className="flex items-center gap-2 font-medium text-teal-900">
          <ShieldCheck className="h-4 w-4 text-teal-700" />
          {t("trialActivePlan")} · {state.planKey.toUpperCase()}
        </span>
        {endsLabel && (
          <span className="text-xs text-teal-800/80">
            {t("trialEndsPrefix")}: {endsLabel}
          </span>
        )}
      </div>
    );
  }

  const isExpired = state.status === "expired";
  const isUrgent = !isExpired && state.daysLeft <= 2;

  const wrapperCls = isExpired
    ? "border-amber-300 bg-amber-50/80 text-amber-950"
    : isUrgent
      ? "border-amber-200 bg-amber-50/50 text-foreground"
      : "border-teal-200 bg-teal-50/50 text-foreground";

  const iconCls = isExpired || isUrgent
    ? "bg-amber-100 text-amber-700"
    : "bg-teal-100 text-teal-700";

  const barCls = isExpired || isUrgent ? "bg-amber-500" : "bg-primary";

  const badgeLabel = isExpired
    ? `0 / ${TRIAL_DAYS}`
    : `${state.daysLeft} ${state.daysLeft === 1 ? t("trialDayLeft") : t("trialDaysLeft")}`;

  return (
    <div className={`rounded-2xl border p-4 shadow-xs transition-colors ${wrapperCls}`}>
      <div className="flex min-w-0 items-start gap-3">
        <span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${iconCls}`}>
          <Clock className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-semibold">
              {isExpired ? t("trialExpiredTitle") : t("trialTitle")}
            </p>
            <Badge
              variant={isExpired || isUrgent ? "outline" : "secondary"}
              className={
                isExpired || isUrgent
                  ? "border-amber-400 bg-amber-100/80 text-amber-900"
                  : "bg-teal-100 text-teal-800"
              }
            >
              {badgeLabel}
            </Badge>
            {endsLabel && !isExpired && (
              <span className="text-xs text-muted-foreground">
                · {t("trialEndsPrefix")} {endsLabel}
              </span>
            )}
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">
            {isExpired ? t("trialExpiredDesc") : t("trialDesc")}
          </p>
          <div className="h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-black/10">
            <div
              className={`h-full rounded-full transition-all ${barCls}`}
              style={{ width: `${state.progressPct}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
