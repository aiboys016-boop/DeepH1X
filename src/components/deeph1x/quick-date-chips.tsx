"use client";

import { localIsoDate } from "@/lib/local-date";
import { useLanguage } from "@/lib/i18n";

function offsetIsoDate(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return localIsoDate(d);
}

interface QuickDateChipsProps {
  value: string;
  onChange: (iso: string) => void;
  className?: string;
}

export default function QuickDateChips({ value, onChange, className = "" }: QuickDateChipsProps) {
  const { lang } = useLanguage();
  const today = localIsoDate();
  const yesterday = offsetIsoDate(-1);

  const btn = (active: boolean) =>
    `rounded-full border px-2 py-0.5 text-[10px] font-semibold transition-colors ${
      active
        ? "border-primary bg-primary text-primary-foreground"
        : "border-slate-300 bg-background text-muted-foreground hover:border-teal-400 hover:text-foreground"
    }`;

  return (
    <div className={`mt-1.5 flex flex-wrap gap-1.5 ${className}`}>
      <button type="button" className={btn(value === today)} onClick={() => onChange(today)}>
        {lang === "hi" ? "आज" : "Today"}
      </button>
      <button type="button" className={btn(value === yesterday)} onClick={() => onChange(yesterday)}>
        {lang === "hi" ? "कल" : "Yesterday"}
      </button>
    </div>
  );
}
