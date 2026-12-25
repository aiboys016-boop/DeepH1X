"use client";

import { useEffect, useState } from "react";
import { Cloud, CloudOff, HardDrive, RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { usePowerSync } from "@/lib/powersync/PowersyncProvider";
import { hasPowerSyncServer, isSupabaseConfigured } from "@/lib/supabase/browser-client";
import { useLanguage } from "@/lib/i18n";

export default function ConnectionStatusBadge() {
  const { isConnected } = usePowerSync();
  const { t } = useLanguage();
  const [online, setOnline] = useState(true);

  useEffect(() => {
    setOnline(typeof navigator !== "undefined" ? navigator.onLine : true);
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  const configured = isSupabaseConfigured();
  const hasSyncUrl = hasPowerSyncServer();

  if (!online) {
    return (
      <Badge variant="secondary" className="gap-1 whitespace-nowrap bg-amber-100 text-amber-900">
        <CloudOff className="h-3.5 w-3.5" />
        {t("statusOffline")}
      </Badge>
    );
  }

  if (!configured) {
    return (
      <Badge variant="secondary" className="gap-1 whitespace-nowrap bg-slate-100 text-slate-700">
        <HardDrive className="h-3.5 w-3.5" />
        {t("statusLocal")}
      </Badge>
    );
  }

  if (!hasSyncUrl) {
    return (
      <Badge variant="secondary" className="gap-1 whitespace-nowrap bg-emerald-100 text-emerald-800">
        <Cloud className="h-3.5 w-3.5" />
        {t("statusCloud")}
      </Badge>
    );
  }

  if (isConnected) {
    return (
      <Badge variant="secondary" className="gap-1 whitespace-nowrap bg-emerald-100 text-emerald-800">
        <Cloud className="h-3.5 w-3.5" />
        {t("statusSynced")}
      </Badge>
    );
  }

  return (
    <Badge variant="secondary" className="gap-1 whitespace-nowrap bg-blue-100 text-blue-800">
      <RefreshCw className="h-3.5 w-3.5 animate-spin" />
      {t("statusSyncPending")}
    </Badge>
  );
}
