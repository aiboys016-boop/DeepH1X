"use client";

import Link from "next/link";
import { AlertTriangle, CheckCircle2, Lock } from "lucide-react";
import { can, ROLE_LABEL } from "@/lib/roles";
import useAuth from "@/hooks/use-auth";
import { useLanguage } from "@/lib/i18n";
import { useRegisters } from "@/hooks/useRegisters";
import { ownerIssues, type OwnerIssue } from "@/lib/register-checks";
import { localIsoDate } from "@/lib/local-date";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const LABEL_KEYS: Record<OwnerIssue["id"], { title: string; fix: string }> = {
  missing_batch: { title: "ownerMissBatchTitle", fix: "ownerMissBatchFix" },
  missing_reg_no: { title: "ownerMissRegTitle", fix: "ownerMissRegFix" },
  serial_gap: { title: "ownerGapTitle", fix: "ownerGapFix" },
  backdated: { title: "ownerBackdatedTitle", fix: "ownerBackdatedFix" },
  retention_soon: { title: "ownerRetentionTitle", fix: "ownerRetentionFix" },
};

export default function OwnerPage() {
  const { currentPharmacy, role, loading } = useAuth();
  const { t } = useLanguage();
  const canView = !loading && can(role, "owner.view");
  const registers = useRegisters(canView ? currentPharmacy?.id : undefined, role);

  if (loading || (canView && registers.loading)) {
    return (
      <main className="p-4 md:p-6">
        <Card>
          <CardContent className="flex items-center gap-3 py-6 text-sm text-muted-foreground">
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            <p>{t("ownerLoading")}</p>
          </CardContent>
        </Card>
      </main>
    );
  }

  if (!canView) {
    return (
      <main className="p-4 md:p-6">
        <Card>
          <CardContent className="flex items-start gap-3 py-6">
            <Lock className="mt-0.5 h-5 w-5 text-amber-700" />
            <div>
              <p className="font-semibold">{t("ownerAccessRequired")}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {t("ownerYourRole")}: {ROLE_LABEL[role]}. {t("ownerAccessDesc")}
              </p>
              <Button asChild variant="outline" className="mt-4"><Link href="/h1-register">{t("dashViewRegister")}</Link></Button>
            </div>
          </CardContent>
        </Card>
      </main>
    );
  }
  const year = new Date().getFullYear();
  const issues = ownerIssues(registers.h1Entries, year);
  const total = issues
    .filter((i) => i.id !== "missing_reg_no")
    .reduce((s, i) => s + i.count, 0);
  const todayCount = registers.h1Entries.filter(
    (e) => e.supply_date === localIsoDate()
  ).length;

  return (
    <main className="p-4 md:p-6">
      <div className="mb-6 max-w-2xl">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl">{t("ownerTitle")} — {year}</h1>
          <Badge variant="outline" className="text-xs font-medium">
            {t("ownerOnlyBadge")}
          </Badge>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">{t("ownerIntro")}</p>
        <p className="mt-2 text-xs text-muted-foreground">
          {t("ownerToday")}: <strong className="text-foreground">{todayCount}</strong> · {t("ownerTotalYear")} ({year}): <strong className="text-foreground">{registers.h1Entries.filter((e) => e.serial_no.startsWith(`H1-${year}-`)).length}</strong>
        </p>
      </div>

      {total === 0 ? (
        <Card className="mb-6">
          <CardContent className="flex items-center gap-3 py-5">
            <CheckCircle2 className="h-6 w-6 text-green-700" />
            <p className="font-semibold">{t("ownerAllClear")}</p>
          </CardContent>
        </Card>
      ) : (
        <p className="mb-4 flex items-center gap-2 text-sm font-semibold text-amber-800">
          <AlertTriangle className="h-4 w-4" /> {total} {t("ownerIssuesFound")}
        </p>
      )}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {issues.map((issue) => {
          const keys = LABEL_KEYS[issue.id];
          const isOptional = issue.id === "missing_reg_no";
          return (
            <Card key={issue.id} className={!isOptional && issue.count ? "border-amber-400" : ""}>
              <CardHeader>
                <CardTitle className="flex items-center justify-between gap-2 text-base">
                  <span className="min-w-0">
                    {t(keys.title)}
                  </span>
                  <Badge variant={!isOptional && issue.count ? "destructive" : "secondary"} className="shrink-0">
                    {issue.count}
                  </Badge>
                </CardTitle>
                {isOptional && (
                  <p className="text-[11px] font-medium text-muted-foreground">
                    {t("ownerOptionalNote")}
                  </p>
                )}
                <CardDescription>{t(keys.fix)}</CardDescription>
              </CardHeader>
              <CardContent>
                {issue.count === 0 ? (
                  <p className="text-sm text-green-700">{t("ownerClearTick")}</p>
                ) : (
                  <p className="break-words font-mono text-xs text-muted-foreground">
                    {issue.serials.slice(0, 30).join(", ")}
                    {issue.serials.length > 30 ? " …" : ""}
                  </p>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        <Button asChild variant="outline"><Link href="/h1-register">{t("dashViewRegister")}</Link></Button>
        <Button asChild variant="outline"><Link href="/registers">{t("cRegTitle")}</Link></Button>
        <Button asChild variant="outline"><Link href="/print">{t("mNavPrint")}</Link></Button>
        <Button asChild><Link href="/entry">{t("navNewEntry")}</Link></Button>
      </div>
    </main>
  );
}
