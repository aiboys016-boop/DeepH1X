import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";

export const metadata: Metadata = {
  title: "Terms of Service — DeepH1X",
  description: "Terms governing use of the DeepH1X pharmacy compliance register web application.",
};

const UPDATED_DATE = "28 December 2026";
const SUPPORT_EMAIL = "anitadevi23736@gmail.com";

export default function TermsOfServicePage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between gap-4 px-4 md:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <span className="text-lg font-extrabold tracking-tight">
              Deep<em className="not-italic text-primary">H1X</em>
            </span>
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-10 md:px-6 md:py-14">
        <div className="rounded-xl border bg-card p-6 shadow-sm md:p-8">
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Terms of Service</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">Last updated: {UPDATED_DATE}</p>

          <div className="mt-8 space-y-6 text-sm leading-relaxed text-muted-foreground">
            <section className="space-y-2">
              <h2 className="text-base font-semibold text-foreground">1. Acceptance of Terms</h2>
              <p>
                By creating an account or using DeepH1X, you agree to these Terms of Service and our{" "}
                <Link
                  href="/privacy"
                  className="font-medium text-primary underline underline-offset-4"
                >
                  Privacy Policy
                </Link>
                .
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-semibold text-foreground">2. Service Scope</h2>
              <p>
                DeepH1X provides software tools to help licensed pharmacies maintain digital
                Schedule H1, Schedule X, and custom registers, print A4 compliance sheets, export
                backups, and optionally publish a public pharmacy disclosure page. DeepH1X is a
                record-keeping tool and does not constitute legal or regulatory advice.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-semibold text-foreground">
                3. Pharmacy Responsibilities
              </h2>
              <ul className="list-disc space-y-1.5 pl-5">
                <li>
                  Ensure your pharmacy holds valid Drug Licences and enters accurate drug, batch,
                  prescriber, patient, and stock information.
                </li>
                <li>
                  Review, print, physically sign where required, and keep independent backups of
                  statutory registers (including JSON/CSV exports from Settings).
                </li>
                <li>
                  Keep your account credentials secure and restrict access to authorised staff.
                </li>
              </ul>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-semibold text-foreground">4. Free Trial &amp; Plans</h2>
              <p>
                New workspaces receive a 7-day free trial with no credit card required. If paid
                subscription plans are introduced later, pricing and renewal terms will be clearly
                communicated before any charge applies. Existing saved registers remain exportable
                and printable.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-semibold text-foreground">5. Acceptable Use</h2>
              <p>
                You agree not to misuse the service, attempt to access another pharmacy&apos;s data,
                upload unlawful or malicious content, or disrupt platform availability.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-semibold text-foreground">
                6. Availability &amp; Liability
              </h2>
              <p>
                We strive for reliable uptime, but the service is provided &ldquo;as is&rdquo;
                without warranties of uninterrupted availability. To the maximum extent permitted by
                applicable law, DeepH1X is not liable for regulatory penalties, lost business, or
                indirect damages arising from inaccurate entries or failure to maintain backups.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-semibold text-foreground">7. Governing Law &amp; Contact</h2>
              <p>
                These terms are governed by the laws of India. Questions may be sent to{" "}
                <a
                  href={`mailto:${SUPPORT_EMAIL}`}
                  className="font-medium text-primary underline underline-offset-4"
                >
                  {SUPPORT_EMAIL}
                </a>
                .
              </p>
            </section>
          </div>
        </div>
      </main>

      <footer className="border-t bg-muted/20">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-4 px-4 py-6 text-xs text-muted-foreground md:px-6">
          <span>DeepH1X · Rule 65 Compliance Register</span>
          <div className="flex items-center gap-4">
            <Link href="/privacy" className="hover:text-foreground">
              Privacy Policy
            </Link>
            <Link href="/login" className="hover:text-foreground">
              Sign in
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
