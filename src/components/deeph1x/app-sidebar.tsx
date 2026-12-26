"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import {
  BarChart3,
  BookOpenCheck,
  HelpCircle,
  LogOut,
  AlertTriangle,
  Printer,
  PlusCircle,
  Scale,
  Settings,
  ShieldCheck,
} from "lucide-react";
import ConnectionStatusBadge from "@/components/deeph1x/connection-status-badge";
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

const DAILY_NAV = [
  { key: "navDashboard", url: "/", icon: BarChart3, color: "text-violet-600" },
  { key: "navNewEntry", url: "/entry", icon: PlusCircle, color: "text-teal-600" },
  { key: "navRegister", url: "/h1-register", icon: BookOpenCheck, color: "text-amber-600" },
  { key: "navPrint", url: "/print", icon: Printer, color: "text-orange-600" },
];

const MORE_NAV = [
  { key: "navXStock", url: "/xstock", icon: Scale, color: "text-rose-600" },
];

const OWNER_NAV = { url: "/owner", label: "Owner check", icon: AlertTriangle, color: "text-red-600" };

export function AppSidebar() {
  const pathname = usePathname();
  const { currentUser, currentPharmacy, role, logout } = useAuth();
  const { t } = useLanguage();
  const { setOpenMobile } = useSidebar();

  const isActive = (url: string) => pathname === url;
  const closeMobile = () => setOpenMobile(false);

  return (
    <Sidebar variant="inset" collapsible="icon">
      <SidebarHeader className="gap-2">
        <div className="flex items-center gap-2.5 px-2 py-1.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div className="group-data-[collapsible=icon]:hidden">
            <p className="text-base font-extrabold leading-tight tracking-tight">
              Deep<em className="not-italic text-primary">H1X</em>
            </p>
            <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
              {t("complianceRegister")}
            </p>
          </div>
        </div>
        {/* Pharmacy switcher -> edit in Settings */}
        <Link
          href="/settings"
          onClick={closeMobile}
          className="flex w-full items-center gap-2 rounded-lg border bg-background px-2.5 py-2 text-left shadow-sm transition-colors hover:border-primary/50 group-data-[collapsible=icon]:hidden"
          title={t("navSettings")}
        >
          <span className="h-2 w-2 shrink-0 rounded-full bg-green-600" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold">
              {currentPharmacy?.name ?? "My Pharmacy"}
            </span>
            <span className="block truncate text-xs text-muted-foreground">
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
                  <Settings className="h-4 w-4 text-slate-600" />
                  <span>{t("navSettings")}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton asChild isActive={isActive("/guide")} tooltip={t("navGuide")}>
                <Link href="/guide" onClick={closeMobile}>
                  <HelpCircle className="h-4 w-4 text-sky-600" />
                  <span>{t("navGuide")}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <SidebarSeparator />
        <div className="px-2 py-1 group-data-[collapsible=icon]:hidden">
          <ConnectionStatusBadge />
        </div>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              onClick={logout}
              tooltip={currentUser?.email ?? "Account"}
              className="hover:bg-sidebar-accent"
            >
              <Avatar className="h-8 w-8">
                <AvatarFallback className="bg-primary text-primary-foreground text-xs font-bold">
                  {(currentUser?.full_name ?? currentUser?.email ?? "D").slice(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <span className="min-w-0 flex-1 text-left group-data-[collapsible=icon]:hidden">
                <span className="block truncate text-sm font-medium">
                  {currentUser?.full_name ?? currentUser?.email ?? "Demo"}
                </span>
                <span className="block truncate text-xs text-muted-foreground">
                  {t("registeredPharmacist")}
                </span>
              </span>
              <LogOut className="h-4 w-4 group-data-[collapsible=icon]:hidden" />
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
