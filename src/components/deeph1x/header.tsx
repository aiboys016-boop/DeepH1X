"use client";

import React from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { useLanguage } from "@/lib/i18n";
import ConnectionStatusBadge from "@/components/deeph1x/connection-status-badge";

const LABELS: Record<string, string> = {
  entry: "navNewEntry",
  "h1-register": "navRegister",
  xstock: "navXStock",
  registers: "navCustomReg",
  print: "navPrint",
  owner: "navOwner",
  guide: "navGuide",
  settings: "navSettings",
};

export default function Header() {
  const pathname = usePathname();
  const { lang, setLang, t } = useLanguage();
  const paths = pathname.split("/").filter(Boolean);

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-slate-200/80 bg-white/90 px-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)] backdrop-blur-md supports-[backdrop-filter]:bg-white/80 md:px-5 print:hidden">
      <SidebarTrigger className="-ml-1" />
      <Separator orientation="vertical" className="mr-1 h-4" />
      <Breadcrumb className="min-w-0">
        <BreadcrumbList className="flex-nowrap">
          <BreadcrumbItem className="hidden sm:inline-flex">
            <BreadcrumbLink asChild>
              <Link href="/">{t("home")}</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          {paths.length > 0 && <BreadcrumbSeparator className="hidden sm:block" />}
          {paths.map((segment, index) => {
            const isLast = index === paths.length - 1;
            const key = LABELS[segment];
            const label = key ? t(key) : segment;
            const href = "/" + paths.slice(0, index + 1).join("/");
            return (
              <React.Fragment key={href}>
                <BreadcrumbItem className={index > 0 ? "hidden md:block" : "min-w-0"}>
                  {isLast ? (
                    <BreadcrumbPage className="truncate font-semibold">{label}</BreadcrumbPage>
                  ) : (
                    <BreadcrumbLink asChild>
                      <Link href={href}>{label}</Link>
                    </BreadcrumbLink>
                  )}
                </BreadcrumbItem>
                {!isLast && <BreadcrumbSeparator className="hidden md:block" />}
              </React.Fragment>
            );
          })}
        </BreadcrumbList>
      </Breadcrumb>
      <div className="ml-auto flex shrink-0 items-center gap-2">
        <div className="hidden sm:block">
          <ConnectionStatusBadge />
        </div>
        <div className="flex items-center gap-0.5 rounded-lg border bg-card p-0.5" role="group" aria-label="Language">
          <button
            type="button"
            onClick={() => setLang("en")}
            className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${lang === "en" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"}`}
          >
            EN
          </button>
          <button
            type="button"
            onClick={() => setLang("hi")}
            className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${lang === "hi" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"}`}
          >
            हिंदी
          </button>
        </div>
      </div>
    </header>
  );
}
