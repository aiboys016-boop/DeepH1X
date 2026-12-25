"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw, Home } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/lib/i18n";

export default function HomeError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { t } = useLanguage();

  useEffect(() => {
    console.error("DeepH1X route error:", error);
  }, [error]);

  return (
    <main className="flex min-h-[60vh] items-center justify-center p-6">
      <div className="w-full max-w-md rounded-xl border bg-card p-6 text-center shadow-sm">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-700">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <h1 className="text-xl font-bold tracking-tight">{t("errTitle")}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{t("errDesc")}</p>
        {error.digest && (
          <p className="mt-2 font-mono text-xs text-muted-foreground">Ref: {error.digest}</p>
        )}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          <Button onClick={reset} size="sm">
            <RotateCcw className="mr-1.5 h-4 w-4" />
            {t("errRetry")}
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/">
              <Home className="mr-1.5 h-4 w-4" />
              {t("errHome")}
            </Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
