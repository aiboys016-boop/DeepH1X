"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Copy, Download, Printer, ShieldCheck } from "lucide-react";
import toast from "react-hot-toast";
import { useLanguage } from "@/lib/i18n";
import { formatUpdatedDate, type PublicStoreProfile } from "@/lib/public-store";
import { Button } from "@/components/ui/button";

interface QrStandeeProps {
  profile: PublicStoreProfile;
  publicUrl: string;
}

export default function QrStandee({ profile, publicUrl }: QrStandeeProps) {
  const { t, lang } = useLanguage();
  const [qrSvgUrl, setQrSvgUrl] = useState<string>("");
  const [qrPngUrl, setQrPngUrl] = useState<string>("");

  useEffect(() => {
    let active = true;
    if (!publicUrl) return;
    Promise.all([
      QRCode.toString(publicUrl, {
        type: "svg",
        margin: 1,
        width: 320,
        color: { dark: "#0F1C19", light: "#FFFFFF" },
      }),
      QRCode.toDataURL(publicUrl, {
        width: 800,
        margin: 2,
        color: { dark: "#0F1C19", light: "#FFFFFF" },
      }),
    ])
      .then(([svg, png]) => {
        if (!active) return;
        setQrSvgUrl(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`);
        setQrPngUrl(png);
      })
      .catch(() => {
        if (!active) return;
        setQrSvgUrl("");
        setQrPngUrl("");
      });
    return () => {
      active = false;
    };
  }, [publicUrl]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      toast.success(t("pubCopied"));
    } catch {
      toast.error(t("pubCopyFailed"));
    }
  };

  const downloadPng = () => {
    if (!qrPngUrl) return;
    const a = document.createElement("a");
    a.href = qrPngUrl;
    a.download = `${profile.slug || "store"}-qr.png`;
    a.click();
  };

  const triggerPrint = () => {
    window.print();
  };

  const addressLine = [profile.address, profile.city, profile.state, profile.pincode]
    .filter(Boolean)
    .join(", ");

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 print:hidden">
        <Button onClick={triggerPrint} size="sm" className="gap-1.5">
          <Printer className="h-4 w-4" />
          {t("pubPrintStandee")}
        </Button>
        <Button onClick={downloadPng} variant="outline" size="sm" className="gap-1.5" disabled={!qrPngUrl}>
          <Download className="h-4 w-4" />
          {t("pubDownloadQr")}
        </Button>
        <Button onClick={copyLink} variant="outline" size="sm" className="gap-1.5">
          <Copy className="h-4 w-4" />
          {t("pubCopyLink")}
        </Button>
      </div>

      {/* Printable A4 Portrait Counter Standee */}
      <div
        id="print-qr-sheet"
        className="mx-auto max-w-[460px] overflow-hidden rounded-2xl border-2 border-primary bg-white text-slate-900 shadow-md"
      >
        <div className="bg-[#0F766E] px-6 py-5 text-center text-white">
          <div className="mx-auto mb-2 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em]">
            <ShieldCheck className="h-3.5 w-3.5" />
            {t("pubStandeeBadge")}
          </div>
          <h2 className="text-xl font-extrabold leading-tight tracking-tight">
            {profile.store_name || "Medical Store"}
          </h2>
          {addressLine && (
            <p className="mt-1 text-xs text-teal-50/90">{addressLine}</p>
          )}
        </div>

        <div className="px-6 py-6 text-center">
          <p className="text-sm font-bold text-slate-900">
            Scan to verify Drug Licence, Pharmacist &amp; Weekly Stock
          </p>
          <p className="mt-0.5 text-xs font-medium text-slate-600">
            ड्रग लाइसेंस, फ़ार्मासिस्ट और साप्ताहिक स्टॉक देखने के लिए स्कैन करें
          </p>

          <div className="mx-auto mt-4 flex h-[220px] w-[220px] items-center justify-center rounded-xl border-2 border-slate-200 bg-white p-3">
            {qrSvgUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={qrSvgUrl}
                alt={`QR code for ${profile.store_name}`}
                className="h-full w-full object-contain"
              />
            ) : (
              <span className="text-xs text-slate-400">Generating QR…</span>
            )}
          </div>

          <p className="mt-3 break-all rounded-lg bg-slate-100 px-3 py-1.5 font-mono text-[11px] text-slate-700">
            {publicUrl}
          </p>

          <div className="mt-4 grid grid-cols-2 gap-2.5 text-left text-xs">
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Drug Licence No.
              </p>
              <p className="mt-0.5 font-mono font-semibold text-slate-900">
                {profile.license_number || "—"}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Pharmacist Reg.
              </p>
              <p className="mt-0.5 font-mono font-semibold text-slate-900">
                {profile.pharmacist_reg_no || "—"}
              </p>
            </div>
          </div>

          {(profile.pharmacist_name || profile.license_holder_name) && (
            <p className="mt-3 text-xs text-slate-700">
              {profile.pharmacist_name ? (
                <>
                  <strong>Pharmacist:</strong> {profile.pharmacist_name}
                </>
              ) : null}
              {profile.pharmacist_name && profile.license_holder_name ? " · " : ""}
              {profile.license_holder_name ? (
                <>
                  <strong>Licence Holder:</strong> {profile.license_holder_name}
                </>
              ) : null}
            </p>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-6 py-2.5 text-[10px] text-slate-500">
          <span>
            {profile.mode === "hospital"
              ? "Hospital Pharmacy · PTR / PTC"
              : "Retail Medical Store"}
          </span>
          <span>Stock updated: {formatUpdatedDate(profile.stock_updated_at, lang)}</span>
        </div>
      </div>
    </div>
  );
}
