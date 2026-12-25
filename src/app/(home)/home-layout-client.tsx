"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { PowerSyncProvider, usePowerSync } from "@/lib/powersync/PowersyncProvider";
import { Toaster } from "react-hot-toast";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/deeph1x/app-sidebar";
import Header from "@/components/deeph1x/header";
import MobileNav from "@/components/deeph1x/mobile-nav";
import LandingPage from "@/components/deeph1x/landing-page";
import { LanguageProvider } from "@/lib/i18n";
import PrescriptionSync from "@/components/deeph1x/prescription-sync";
import SyncRejectionsBanner from "@/components/deeph1x/sync-rejections-banner";

function LayoutContent({ children }: { children: React.ReactNode }) {
  const { supabaseConnector } = usePowerSync();
  const router = useRouter();
  const pathname = usePathname();
  const [authState, setAuthState] = useState<"checking" | "signed_in" | "signed_out">("checking");

  // Client-side auth guard (session is in localStorage — see browser-client.ts).
  useEffect(() => {
    let cancelled = false;
    supabaseConnector.client.auth
      .getSession()
      .then(({ data: { session } }) => {
        if (cancelled) return;
        if (session) {
          setAuthState("signed_in");
        } else {
          setAuthState("signed_out");
          if (pathname !== "/") router.replace("/login");
        }
      })
      .catch(() => {
        if (cancelled) return;
        setAuthState("signed_out");
        if (pathname !== "/") router.replace("/login");
      });
    return () => {
      cancelled = true;
    };
  }, [supabaseConnector, router, pathname]);

  // Show public landing page on "/" when not logged in.
  if (pathname === "/" && authState === "signed_out") {
    return <LandingPage />;
  }

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <Header />
        <PrescriptionSync />
        <SyncRejectionsBanner />
        <div className="flex-1 pb-20 md:pb-0">{children}</div>
        <MobileNav />
        <Toaster position="top-right" />
      </SidebarInset>
    </SidebarProvider>
  );
}

export default function HomeLayout({ children }: { children: React.ReactNode }) {
  return (
    <PowerSyncProvider>
      <LanguageProvider>
        <LayoutContent>{children}</LayoutContent>
      </LanguageProvider>
    </PowerSyncProvider>
  );
}
