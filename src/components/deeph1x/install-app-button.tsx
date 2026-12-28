"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Download, Laptop, Smartphone } from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

interface InstallAppButtonProps {
  variant?: "card" | "sidebar";
}

function detectStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia?.("(display-mode: standalone)").matches === true ||
    nav.standalone === true
  );
}

export default function InstallAppButton({ variant = "card" }: InstallAppButtonProps) {
  const { t, lang } = useLanguage();
  const [promptEvent, setPromptEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [showSteps, setShowSteps] = useState(false);
  const [installing, setInstalling] = useState(false);

  useEffect(() => {
    setInstalled(detectStandalone());

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setPromptEvent(e as BeforeInstallPromptEvent);
    };
    const onAppInstalled = () => {
      setInstalled(true);
      setPromptEvent(null);
      setShowSteps(false);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onAppInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onAppInstalled);
    };
  }, []);

  const handleInstall = async () => {
    if (promptEvent) {
      setInstalling(true);
      try {
        await promptEvent.prompt();
        const choice = await promptEvent.userChoice;
        if (choice.outcome === "accepted") {
          setInstalled(true);
          setShowSteps(false);
        }
        setPromptEvent(null);
      } finally {
        setInstalling(false);
      }
      return;
    }
    setShowSteps((prev) => !prev);
  };

  if (variant === "sidebar") {
    if (installed) {
      return (
        <div className="mx-2 mb-1 flex items-center gap-2 rounded-lg border border-emerald-400/25 bg-emerald-500/10 px-2.5 py-2 text-xs font-medium text-emerald-200 group-data-[collapsible=icon]:hidden">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{t("pwaInstalledShort")}</span>
        </div>
      );
    }
    return (
      <div className="mx-2 mb-1 space-y-1.5 group-data-[collapsible=icon]:hidden">
        <button
          type="button"
          onClick={() => void handleInstall()}
          disabled={installing}
          className="flex w-full items-center gap-2 rounded-lg border border-teal-400/35 bg-teal-500/15 px-2.5 py-2 text-left text-xs font-semibold text-teal-100 transition-colors hover:border-teal-300/60 hover:bg-teal-500/25"
        >
          <Download className="h-3.5 w-3.5 shrink-0 text-teal-300" />
          <span className="truncate">{t("pwaInstallBtn")}</span>
        </button>
        {showSteps && (
          <div className="rounded-lg border border-white/15 bg-black/25 p-2.5 text-[11px] leading-relaxed text-teal-100/85">
            {lang === "hi"
              ? "Windows Chrome/Edge: ऊपर address bar में Install आइकन दबाएँ (या ⋮ → Install DeepH1X)। iPhone Safari: Share → Add to Home Screen।"
              : "Windows Chrome/Edge: click the Install icon in the address bar (or ⋮ → Install DeepH1X). iPhone Safari: Share → Add to Home Screen."}
          </div>
        )}
      </div>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <Laptop className="h-5 w-5 text-primary" />
            {t("pwaCardTitle")}
          </CardTitle>
          <Badge variant={installed ? "default" : "outline"}>
            {installed ? t("pwaInstalledShort") : t("pwaReadyBadge")}
          </Badge>
        </div>
        <CardDescription>{t("pwaCardDesc")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border bg-muted/20 p-3.5 text-xs">
            <p className="flex items-center gap-1.5 font-semibold text-foreground">
              <Laptop className="h-4 w-4 text-primary" />
              {t("pwaWinTitle")}
            </p>
            <p className="mt-1 leading-relaxed text-muted-foreground">{t("pwaWinDesc")}</p>
          </div>
          <div className="rounded-xl border bg-muted/20 p-3.5 text-xs">
            <p className="flex items-center gap-1.5 font-semibold text-foreground">
              <Smartphone className="h-4 w-4 text-primary" />
              {t("pwaPhoneTitle")}
            </p>
            <p className="mt-1 leading-relaxed text-muted-foreground">{t("pwaPhoneDesc")}</p>
          </div>
        </div>

        {installed ? (
          <p className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {t("pwaInstalledNote")}
          </p>
        ) : (
          <div className="space-y-3">
            <Button
              type="button"
              onClick={() => void handleInstall()}
              disabled={installing}
              className="w-full sm:w-auto"
            >
              <Download className="mr-2 h-4 w-4" />
              {installing ? "…" : promptEvent ? t("pwaInstallNow") : t("pwaInstallBtn")}
            </Button>
            {showSteps && (
              <div className="rounded-xl border border-teal-200 bg-teal-50/50 p-3.5 text-xs leading-relaxed text-slate-800">
                <p className="font-semibold text-teal-900">{t("pwaManualTitle")}</p>
                <ul className="mt-1.5 list-disc space-y-1 pl-4 text-slate-700">
                  <li>{t("pwaManualWin")}</li>
                  <li>{t("pwaManualAndroid")}</li>
                  <li>{t("pwaManualIos")}</li>
                </ul>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
