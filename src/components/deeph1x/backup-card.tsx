"use client";

import { useEffect, useState } from "react";
import { Cloud, DatabaseBackup, Download, FolderDown, FileSpreadsheet } from "lucide-react";
import toast from "react-hot-toast";
import type { CurrentPharmacy } from "@/hooks/use-auth";
import { useLanguage } from "@/lib/i18n";
import { usePowerSync } from "@/lib/powersync/PowersyncProvider";
import { getSupabaseBrowserClient, isDirectSupabaseMode } from "@/lib/supabase/browser-client";
import { localIsoDate } from "@/lib/local-date";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface BackupCardProps {
  pharmacy: CurrentPharmacy | null;
}

interface FilePickerWindow extends Window {
  showSaveFilePicker?: (opts: {
    suggestedName?: string;
    types?: Array<{ description: string; accept: Record<string, string[]> }>;
  }) => Promise<{
    createWritable: () => Promise<{ write: (data: string) => Promise<void>; close: () => Promise<void> }>;
  }>;
}

function csvEscape(value: unknown): string {
  const s = String(value ?? "");
  return /[",\n\r]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
}

function toCsv(rows: Record<string, unknown>[]): string {
  if (rows.length === 0) return "";
  const headers = Object.keys(rows[0]);
  const lines = [
    headers.join(","),
    ...rows.map((r) => headers.map((h) => csvEscape(r[h])).join(",")),
  ];
  return lines.join("\n");
}

function triggerDownload(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function BackupCard({ pharmacy }: BackupCardProps) {
  const { t, lang } = useLanguage();
  const { db, isReady } = usePowerSync();
  const [busy, setBusy] = useState<string | null>(null);
  const [lastBackup, setLastBackup] = useState<string | null>(null);
  const [supportsFolderPicker, setSupportsFolderPicker] = useState(false);

  const metaKey = pharmacy?.id ? `deeph1x-last-backup-${pharmacy.id}` : null;
  const cloudMode = isDirectSupabaseMode();

  useEffect(() => {
    if (typeof window !== "undefined") {
      setSupportsFolderPicker(typeof (window as FilePickerWindow).showSaveFilePicker === "function");
    }
    if (!metaKey) return;
    try {
      const saved = window.localStorage.getItem(metaKey);
      if (saved) setLastBackup(saved);
    } catch {
      /* ignore storage errors */
    }
  }, [metaKey]);

  const markBackedUp = () => {
    const iso = new Date().toISOString();
    setLastBackup(iso);
    if (metaKey) {
      try {
        window.localStorage.setItem(metaKey, iso);
      } catch {
        /* ignore storage errors */
      }
    }
  };

  const fetchSnapshot = async () => {
    if (!pharmacy?.id) throw new Error("No pharmacy selected.");
    if (cloudMode) {
      const client = getSupabaseBrowserClient();
      const [phRes, h1Res, xRes, stockRes] = await Promise.all([
        client.from("pharmacies").select("*").eq("id", pharmacy.id).maybeSingle(),
        client.from("h1_entries").select("*").eq("pharmacy_id", pharmacy.id).order("supply_date", { ascending: true }),
        client.from("x_entries").select("*").eq("pharmacy_id", pharmacy.id).order("txn_date", { ascending: true }),
        client.from("public_stock_items").select("*").eq("pharmacy_id", pharmacy.id).order("brand_name", { ascending: true }),
      ]);
      if (phRes.error) throw new Error(phRes.error.message);
      if (h1Res.error) throw new Error(h1Res.error.message);
      if (xRes.error) throw new Error(xRes.error.message);
      return {
        exported_at: new Date().toISOString(),
        source: "supabase_cloud",
        pharmacy: phRes.data ?? pharmacy,
        h1_entries: (h1Res.data ?? []) as Record<string, unknown>[],
        x_entries: (xRes.data ?? []) as Record<string, unknown>[],
        public_stock_items: (stockRes.data ?? []) as Record<string, unknown>[],
      };
    }

    if (!isReady) throw new Error("Local database is still loading. Try again in a moment.");
    const [phRow, h1Rows, xRows] = await Promise.all([
      db.selectFrom("pharmacies").selectAll().where("id", "=", pharmacy.id).executeTakeFirst(),
      db.selectFrom("h1_entries").selectAll().where("pharmacy_id", "=", pharmacy.id).execute(),
      db.selectFrom("x_entries").selectAll().where("pharmacy_id", "=", pharmacy.id).execute(),
    ]);
    return {
      exported_at: new Date().toISOString(),
      source: "local_sqlite",
      pharmacy: phRow ?? pharmacy,
      h1_entries: h1Rows as unknown as Record<string, unknown>[],
      x_entries: xRows as unknown as Record<string, unknown>[],
      public_stock_items: [] as Record<string, unknown>[],
    };
  };

  const handleFullJson = async (useSavePicker = false) => {
    setBusy(useSavePicker ? "picker" : "json");
    try {
      const snap = await fetchSnapshot();
      const json = JSON.stringify(snap, null, 2);
      const filename = `deeph1x-backup-${localIsoDate()}.json`;
      if (useSavePicker && typeof window !== "undefined") {
        const picker = (window as FilePickerWindow).showSaveFilePicker;
        if (picker) {
          const handle = await picker({
            suggestedName: filename,
            types: [{ description: "DeepH1X JSON Backup", accept: { "application/json": [".json"] } }],
          });
          const writable = await handle.createWritable();
          await writable.write(json);
          await writable.close();
          markBackedUp();
          toast.success(t("bkDoneToast"));
          return;
        }
      }
      triggerDownload(json, filename, "application/json;charset=utf-8");
      markBackedUp();
      toast.success(t("bkDoneToast"));
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      toast.error(err instanceof Error ? err.message : t("bkErrorToast"));
    } finally {
      setBusy(null);
    }
  };

  const handleCsv = async (kind: "h1" | "x") => {
    setBusy(kind);
    try {
      const snap = await fetchSnapshot();
      const rows = kind === "h1" ? snap.h1_entries : snap.x_entries;
      if (rows.length === 0) {
        toast.error(kind === "h1" ? t("bkEmptyH1") : t("bkEmptyX"));
        return;
      }
      triggerDownload(
        toCsv(rows),
        `deeph1x-${kind}-register-${localIsoDate()}.csv`,
        "text/csv;charset=utf-8"
      );
      markBackedUp();
      toast.success(t("bkDoneToast"));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("bkErrorToast"));
    } finally {
      setBusy(null);
    }
  };

  const formattedLast = lastBackup
    ? new Intl.DateTimeFormat(lang === "hi" ? "hi-IN" : "en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(lastBackup))
    : null;

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <DatabaseBackup className="h-5 w-5 text-primary" />
            {t("bkTitle")}
          </CardTitle>
          <Badge variant="outline" className="gap-1 text-xs font-medium">
            <Cloud className="h-3 w-3 text-teal-600" />
            {cloudMode ? t("bkCloudOn") : t("bkLocalOnly")}
          </Badge>
        </div>
        <CardDescription>{t("bkDesc")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            disabled={Boolean(busy) || !pharmacy?.id}
            onClick={() => void handleFullJson(false)}
          >
            <Download className="mr-2 h-4 w-4" />
            {busy === "json" ? "…" : t("bkDownloadJson")}
          </Button>
          {supportsFolderPicker && (
            <Button
              type="button"
              variant="outline"
              disabled={Boolean(busy) || !pharmacy?.id}
              onClick={() => void handleFullJson(true)}
            >
              <FolderDown className="mr-2 h-4 w-4" />
              {busy === "picker" ? "…" : t("bkSaveToFolder")}
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            disabled={Boolean(busy) || !pharmacy?.id}
            onClick={() => void handleCsv("h1")}
          >
            <FileSpreadsheet className="mr-2 h-4 w-4" />
            {t("bkExportH1")}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={Boolean(busy) || !pharmacy?.id}
            onClick={() => void handleCsv("x")}
          >
            <FileSpreadsheet className="mr-2 h-4 w-4" />
            {t("bkExportX")}
          </Button>
        </div>

        <div className="rounded-xl border bg-muted/20 px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground">
          {formattedLast ? (
            <p className="mb-1 font-medium text-foreground">
              {t("bkLastLabel")}: {formattedLast}
            </p>
          ) : null}
          <p>{t("bkPhoneNote")}</p>
        </div>
      </CardContent>
    </Card>
  );
}
