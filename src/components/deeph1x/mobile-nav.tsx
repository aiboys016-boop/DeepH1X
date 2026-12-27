"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpenCheck, Home, PlusCircle, Scale } from "lucide-react";
import { useLanguage } from "@/lib/i18n";

const ITEMS = [
  { href: "/", key: "mNavHome", icon: Home },
  { href: "/entry", key: "mNavAddH1", icon: PlusCircle },
  { href: "/h1-register", key: "mNavRegister", icon: BookOpenCheck },
  { href: "/xstock", key: "mNavXStock", icon: Scale },
];

export default function MobileNav() {
  const pathname = usePathname();
  const { t } = useLanguage();

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t bg-background/95 backdrop-blur md:hidden print:hidden"
    >
      {ITEMS.map((item) => {
        const active =
          pathname === item.href ||
          (item.href === "/h1-register" && pathname === "/print");
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
              active ? "text-primary" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <item.icon className={`h-5 w-5 ${active ? "stroke-[2.4]" : ""}`} />
            <span className="truncate">{t(item.key)}</span>
          </Link>
        );
      })}
    </nav>
  );
}
