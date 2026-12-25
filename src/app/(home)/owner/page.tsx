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
    title: "Batch number khali hai",
    fix: "Inspector ke liye batch zaroori hai. Entry edit nahi hoti — sahi batch ke saath nayi entry ka note audit log mein rakhein.",
  },
  missing_reg_no: {
    title: "Doctor reg. no. khali hai",
    fix: "Naye entries mein ab mandatory hai. Purani entries ka reg. no. prescription se bharein.",
  },
  serial_gap: {
    title: "Serial gap (missing serial)",
    fix: "Gap ka matlab koi entry delete hui ya skip hui. Kaaran dhoondhkar register mein note karein.",
  },
  backdated: {
    title: "Backdated entries (din baad mein likhi)",
    fix: "Entry us din ke andar likhi jaani chahiye. Inspector backdating jaldi pakad leta hai.",
  },
  retention_soon: {
    title: "3 saal ki retention jald khatam",
    fix: "30 din ke andar retention khatam hone wali entries. Delete/archive se pehle owner approval lein.",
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
              <p className="font-semibold">Yeh page sirf Owner ke liye hai.</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Aapka role: {ROLE_LABEL[role]}. Owner check mein batch, doctor reg. no. aur retention ki list hoti hai. Owner se access lein.
              </p>
              <Button asChild variant="outline" className="mt-4"><Link href="/h1-register">Register kholen</Link></Button>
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
        <h1 className="text-3xl font-bold tracking-tight">Owner check — {year}</h1>
        <p className="mt-1 text-muted-foreground">
          Inspection se pehle yeh list zero honi chahiye. Aaj ki entries: <strong>{todayCount}</strong> · Total H1 entries ({year}): <strong>{registers.h1Entries.filter((e) => e.serial_no.startsWith(`H1-${year}-`)).length}</strong>
        </p>
      </div>

      {total === 0 ? (
        <Card>
          <CardContent className="flex items-center gap-3 py-6">
            <CheckCircle2 className="h-6 w-6 text-green-700" />
            <p className="font-semibold">Koi issue nahi mila. Register inspection-ready hai.</p>
          </CardContent>
        </Card>
      ) : (
        <p className="mb-4 flex items-center gap-2 text-sm font-semibold text-amber-800">
          <AlertTriangle className="h-4 w-4" /> {total} issue(s) mile — neeche dekhein.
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
        <Button asChild variant="outline"><Link href="/h1-register">Register kholen</Link></Button>
        <Button asChild><Link href="/entry">Nayi entry</Link></Button>
      </div>
    </main>
  );
}
