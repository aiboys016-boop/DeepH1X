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
    <div className="flex items-center gap-2 px-4 py-2">
      <SidebarTrigger className="-ml-1" />
      <Separator orientation="vertical" className="mr-2 h-4" />
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link href="/">{t("home")}</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          {paths.length > 0 && <BreadcrumbSeparator className="hidden md:block" />}
          {paths.map((segment, index) => {
            const isLast = index === paths.length - 1;
            const key = LABELS[segment];
            const label = key ? t(key) : segment;
            const href = "/" + paths.slice(0, index + 1).join("/");
            return (
              <React.Fragment key={href}>
                <BreadcrumbItem className={index > 0 ? "hidden md:block" : ""}>
                  {isLast ? (
                    <BreadcrumbPage>{label}</BreadcrumbPage>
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
      <div className="ml-auto flex items-center gap-2">
        <div className="hidden sm:block">
          <ConnectionStatusBadge />
        </div>
        <div className="flex items-center gap-1 rounded-lg border p-0.5" role="group" aria-label="Language">
        <button
          type="button"
          onClick={() => setLang("en")}
          className={`rounded-md px-2.5 py-1 text-xs font-semibold ${lang === "en" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"}`}
        >
          EN
        </button>
        <button
          type="button"
          onClick={() => setLang("hi")}
          className={`rounded-md px-2.5 py-1 text-xs font-semibold ${lang === "hi" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"}`}
        >
          हिंदी
        </button>
        </div>
      </div>
    </div>
  );
}
