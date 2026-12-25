"use client";

import Link from "next/link";
import { AlertTriangle, CheckCircle2, Lock } from "lucide-react";
import { can, ROLE_LABEL } from "@/lib/roles";
import useAuth from "@/hooks/use-auth";
import { useRegisters } from "@/hooks/useRegisters";
import { ownerIssues, type OwnerIssue } from "@/lib/register-checks";
import { localIsoDate } from "@/lib/local-date";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const LABELS: Record<OwnerIssue["id"], { title: string; fix: string }> = {
  missing_batch: {
    title: "Missing batch number",
    fix: "Batch number is required for inspection. Record corrections as a new audit note.",
  },
  missing_reg_no: {
    title: "Missing doctor reg. no.",
    fix: "Doctor registration number is mandatory on new entries. Verify older rows against the prescription.",
  },
  serial_gap: {
    title: "Missing serial number",
    fix: "A gap means a serial was skipped or deleted. Document the reason in your audit log.",
  },
  backdated: {
    title: "Backdated entries",
    fix: "Entries should be recorded on the same day as supply.",
  },
  retention_soon: {
    title: "3-year retention ending soon",
    fix: "Entries reaching the 3-year mark within 30 days. Review before archiving.",
  },
};

export default function OwnerPage() {
  const { currentPharmacy, role, loading } = useAuth();
  const registers = useRegisters(currentPharmacy?.id, role);
  if (!loading && !can(role, "owner.view")) {
    return (
      <main className="p-6">
        <Card>
          <CardContent className="flex items-start gap-3 py-6">
            <Lock className="mt-0.5 h-5 w-5 text-amber-700" />
            <div>
              <p className="font-semibold">Owner access required</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Your role: {ROLE_LABEL[role]}. Ask your pharmacy owner for access to this audit view.
              </p>
              <Button asChild variant="outline" className="mt-4"><Link href="/h1-register">Open H1 Register</Link></Button>
            </div>
          </CardContent>
        </Card>
      </main>
    );
  }
  const year = new Date().getFullYear();
  const issues = ownerIssues(registers.h1Entries, year);
  const total = issues.reduce((s, i) => s + i.count, 0);
  const todayCount = registers.h1Entries.filter(
    (e) => e.supply_date === localIsoDate()
  ).length;

  return (
    <main className="p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold tracking-tight">Owner Check — {year}</h1>
        <p className="mt-1 text-muted-foreground">
          Today: <strong>{todayCount}</strong> · Total H1 entries ({year}): <strong>{registers.h1Entries.filter((e) => e.serial_no.startsWith(`H1-${year}-`)).length}</strong>
        </p>
      </div>

      {total === 0 ? (
        <Card className="mb-6">
          <CardContent className="flex items-center gap-3 py-5">
            <CheckCircle2 className="h-6 w-6 text-green-700" />
            <p className="font-semibold">All clear — no compliance issues found.</p>
          </CardContent>
        </Card>
      ) : (
        <p className="mb-4 flex items-center gap-2 text-sm font-semibold text-amber-800">
          <AlertTriangle className="h-4 w-4" /> {total} issue(s) found — review below.
        </p>
      )}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {issues.map((issue) => {
          const meta = LABELS[issue.id];
          return (
            <Card key={issue.id} className={issue.count ? "border-amber-400" : ""}>
              <CardHeader>
                <CardTitle className="flex items-center justify-between gap-2 text-base">
                  {meta.title}
                  <Badge variant={issue.count ? "destructive" : "secondary"}>{issue.count}</Badge>
                </CardTitle>
                <CardDescription>{meta.fix}</CardDescription>
              </CardHeader>
              <CardContent>
                {issue.count === 0 ? (
                  <p className="text-sm text-green-700">Clear ✓</p>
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

      <div className="mt-6 flex gap-2">
        <Button asChild variant="outline"><Link href="/h1-register">Open H1 Register</Link></Button>
        <Button asChild><Link href="/entry">New H1 Entry</Link></Button>
      </div>
    </main>
  );
}
