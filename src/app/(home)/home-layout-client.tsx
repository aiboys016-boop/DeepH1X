"use client";

import { useEffect, useRef, useState } from "react";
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
  const pathnameRef = useRef(pathname);
  pathnameRef.current = pathname;
  const [authState, setAuthState] = useState<"checking" | "signed_in" | "signed_out">("checking");

  // Client-side auth guard (session is in localStorage — see browser-client.ts).
  // Subscribes once per mount and reads latest pathname via ref to avoid re-binding on every route change.
  useEffect(() => {
    let cancelled = false;
    const redirectIfProtected = () => {
      if (pathnameRef.current !== "/") router.replace("/login");
    };
    supabaseConnector.client.auth
      .getSession()
      .then(({ data: { session } }) => {
        if (cancelled) return;
        if (session) {
          setAuthState("signed_in");
        } else {
          setAuthState("signed_out");
          redirectIfProtected();
        }
      })
      .catch(() => {
        if (cancelled) return;
        setAuthState("signed_out");
        redirectIfProtected();
      });

    const {
      data: { subscription },
    } = supabaseConnector.client.auth.onAuthStateChange((_event, session) => {
      if (cancelled) return;
      if (session) {
        setAuthState("signed_in");
      } else {
        setAuthState("signed_out");
        redirectIfProtected();
      }
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, [supabaseConnector, router]);

  useEffect(() => {
    if (authState === "signed_out" && pathname !== "/") {
      router.replace("/login");
    }
  }, [authState, pathname, router]);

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
