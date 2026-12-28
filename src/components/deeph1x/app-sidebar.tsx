"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import {
  BarChart3,
  BookOpenCheck,
  HelpCircle,
  Lock,
  LogOut,
  NotebookPen,
  AlertTriangle,
  PlusCircle,
  QrCode,
  Scale,
  Settings,
  ShieldCheck,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarSeparator,
  useSidebar,
} from "@/components/ui/sidebar";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import useAuth from "@/hooks/use-auth";
import { useLanguage } from "@/lib/i18n";
import { can } from "@/lib/roles";
import InstallAppButton from "@/components/deeph1x/install-app-button";
import { PIN_CHANGED_EVENT, lockPinSession, readLocalPin } from "@/lib/app-pin";

const DAILY_NAV = [
  { key: "navDashboard", url: "/", icon: BarChart3, color: "text-sky-300" },
  { key: "navNewEntry", url: "/entry", icon: PlusCircle, color: "text-teal-300" },
  { key: "navRegister", url: "/h1-register", icon: BookOpenCheck, color: "text-amber-300" },
];

const MORE_NAV = [
  { key: "navXStock", url: "/xstock", icon: Scale, color: "text-rose-300" },
  { key: "navCustomReg", url: "/registers", icon: NotebookPen, color: "text-emerald-300" },
  { key: "navPublicPage", url: "/public-page", icon: QrCode, color: "text-cyan-300" },
];

const OWNER_NAV = { url: "/owner", label: "Inspection Check", icon: AlertTriangle, color: "text-red-300" };

export function AppSidebar() {
  const pathname = usePathname();
  const { currentUser, currentPharmacy, role, logout } = useAuth();
  const { t, lang } = useLanguage();
  const { setOpenMobile } = useSidebar();
  const [pinEnabled, setPinEnabled] = useState(false);

  useEffect(() => {
    const uid = currentUser?.id;
    if (!uid) {
      setPinEnabled(false);
      return;
    }
    const sync = () => setPinEnabled(readLocalPin(uid).enabled);
    sync();
    window.addEventListener(PIN_CHANGED_EVENT, sync);
    return () => window.removeEventListener(PIN_CHANGED_EVENT, sync);
  }, [currentUser?.id]);

  const isActive = (url: string) =>
    pathname === url || (url === "/h1-register" && pathname === "/print");
  const closeMobile = () => setOpenMobile(false);

  return (
    <Sidebar variant="inset" collapsible="icon">
      <SidebarHeader className="gap-2.5 pt-3">
        <div className="flex items-center gap-2.5 px-2 py-1">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-500 text-slate-950 shadow-sm shadow-teal-500/30">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div className="group-data-[collapsible=icon]:hidden">
            <p className="text-base font-extrabold leading-tight tracking-tight text-white">
              Deep<em className="not-italic text-teal-300">H1X</em>
            </p>
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-teal-100/60">
              {t("complianceRegister")}
            </p>
          </div>
        </div>
        {/* Pharmacy switcher -> edit in Settings */}
        <Link
          href="/settings"
          onClick={closeMobile}
          className="flex w-full items-center gap-2.5 rounded-xl border border-white/12 bg-white/[0.06] px-2.5 py-2 text-left transition-colors hover:border-teal-400/50 hover:bg-white/[0.1] group-data-[collapsible=icon]:hidden"
          title={t("navSettings")}
        >
          <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.75)]" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold text-white">
              {currentPharmacy?.name ?? "My Pharmacy"}
            </span>
            <span className="block truncate text-[11px] text-teal-100/65">
              {currentPharmacy?.license_number ?? "Add licence no."}
              {currentPharmacy?.city ? ` · ${currentPharmacy.city}` : ""}
            </span>
          </span>
        </Link>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>{t("navRegisterGroup")}</SidebarGroupLabel>
          <SidebarMenu>
            {DAILY_NAV.map((item) => (
              <SidebarMenuItem key={item.url}>
                <SidebarMenuButton
                  asChild
                  isActive={isActive(item.url)}
                  tooltip={t(item.key)}
                >
                  <Link href={item.url} onClick={closeMobile}>
                    <item.icon className={`h-4 w-4 ${item.color}`} />
                    <span>{t(item.key)}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>{t("navMoreGroup")}</SidebarGroupLabel>
          <SidebarMenu>
            {MORE_NAV.map((item) => (
              <SidebarMenuItem key={item.url}>
                <SidebarMenuButton
                  asChild
                  isActive={isActive(item.url)}
                  tooltip={t(item.key)}
                >
                  <Link href={item.url} onClick={closeMobile}>
                    <item.icon className={`h-4 w-4 ${item.color}`} />
                    <span>{t(item.key)}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
            {can(role, "owner.view") && (
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={isActive(OWNER_NAV.url)} tooltip={t("navOwner")}>
                  <Link href={OWNER_NAV.url} onClick={closeMobile}>
                    <OWNER_NAV.icon className={`h-4 w-4 ${OWNER_NAV.color}`} />
                    <span>{t("navOwner")}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            )}
          </SidebarMenu>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>{t("navOverviewGroup")}</SidebarGroupLabel>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton asChild isActive={isActive("/settings")} tooltip={t("navSettings")}>
                <Link href="/settings" onClick={closeMobile}>
                  <Settings className="h-4 w-4 text-slate-300" />
                  <span>{t("navSettings")}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton asChild isActive={isActive("/guide")} tooltip={t("navGuide")}>
                <Link href="/guide" onClick={closeMobile}>
                  <HelpCircle className="h-4 w-4 text-sky-300" />
                  <span>{t("navGuide")}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        {pinEnabled && currentUser?.id && (
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                onClick={() => {
                  closeMobile();
                  lockPinSession(currentUser.id);
                }}
                tooltip={lang === "hi" ? "PIN से लॉक करें" : "Lock App"}
                className="text-amber-200 hover:bg-sidebar-accent hover:text-amber-100"
              >
                <Lock className="h-4 w-4" />
                <span>{lang === "hi" ? "ऐप लॉक करें" : "Lock App"}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        )}
        <InstallAppButton variant="sidebar" />
        <SidebarSeparator />
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              onClick={logout}
              tooltip={currentUser?.email ?? "Account"}
              className="hover:bg-sidebar-accent"
            >
              <Avatar className="h-8 w-8 ring-1 ring-white/20">
                <AvatarFallback className="bg-teal-500/25 text-teal-200 text-xs font-bold">
                  {(currentUser?.full_name ?? currentUser?.email ?? "D").slice(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <span className="min-w-0 flex-1 text-left group-data-[collapsible=icon]:hidden">
                <span className="block truncate text-sm font-medium text-white">
                  {currentUser?.full_name ?? currentUser?.email ?? "Demo"}
                </span>
                <span className="block truncate text-[11px] text-teal-100/60">
                  {t("registeredPharmacist")}
                </span>
              </span>
              <LogOut className="h-4 w-4 text-teal-100/60 group-data-[collapsible=icon]:hidden" />
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
