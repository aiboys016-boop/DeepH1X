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

    const {
      data: { subscription },
    } = supabaseConnector.client.auth.onAuthStateChange((_event, session) => {
      if (cancelled) return;
      if (session) {
        setAuthState("signed_in");
      } else {
        setAuthState("signed_out");
        if (pathname !== "/") router.replace("/login");
      }
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, [supabaseConnector, router, pathname]);

  // Prevent sidebar/dashboard flicker while checking session or redirecting to /login.
  if (authState === "checking" || (authState === "signed_out" && pathname !== "/")) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background text-muted-foreground">
        <div className="h-9 w-9 animate-spin rounded-full border-3 border-primary border-t-transparent" />
        <p className="text-sm font-medium tracking-tight text-foreground">DeepH1X</p>
      </div>
    );
  }

  // Show public landing page on "/" when not logged in.
  if (pathname === "/" && authState === "signed_out") {
    return <LandingPage />;
  }

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <Header />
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
