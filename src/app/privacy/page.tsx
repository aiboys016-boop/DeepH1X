import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";

export const metadata: Metadata = {
  title: "Privacy Policy — DeepH1X",
  description:
    "How DeepH1X handles Google Sign-In details, pharmacy register data, offline storage, and user privacy.",
};

const UPDATED_DATE = "28 December 2026";
const SUPPORT_EMAIL = "anitadevi23736@gmail.com";

export default function PrivacyPolicyPage() {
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
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Privacy Policy</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">Last updated: {UPDATED_DATE}</p>

          <div className="mt-8 space-y-6 text-sm leading-relaxed text-muted-foreground">
            <section className="space-y-2">
              <h2 className="text-base font-semibold text-foreground">1. Overview</h2>
              <p>
                DeepH1X is a digital compliance register built for licensed medical stores and
                pharmacies in India to maintain Schedule H1 and Schedule X sale records (Drugs and
                Cosmetics Rules, 1945 — Rule 65) and an optional public store disclosure page.
                This policy explains what information we collect and how we protect it.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-semibold text-foreground">
                2. Information We Collect
              </h2>
              <ul className="list-disc space-y-1.5 pl-5">
                <li>
                  <strong className="text-foreground">Account &amp; Google Sign-In data:</strong>{" "}
                  When you sign in with Google or email/password, we receive only your basic profile
                  information (name, email address, and optional profile photo URL) via Supabase
                  Authentication. We do not request access to Gmail, Google Drive, Contacts, or
                  YouTube.
                </li>
                <li>
                  <strong className="text-foreground">Pharmacy profile:</strong> Store name, drug
                  licence number, licence holder name, registered pharmacist details, address, and
                  contact number that you enter in Settings or the Public Store editor.
                </li>
                <li>
                  <strong className="text-foreground">Register records:</strong> Schedule H1,
                  Schedule X, and custom register entries (drug name, manufacturer, batch, expiry,
                  quantity, prescriber details, and patient details) entered by authorised store
                  staff.
                </li>
              </ul>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-semibold text-foreground">
                3. How We Use Information
              </h2>
              <ul className="list-disc space-y-1.5 pl-5">
                <li>Authenticate you securely and associate you with your pharmacy workspace.</li>
                <li>Store, sync, search, and generate printable A4 PDF/CSV compliance registers.</li>
                <li>
                  Publish only the fields you explicitly enable on your optional public store page
                  (<code>/store/&lt;slug&gt;</code>). Private Schedule H1/X registers, patient
                  records, prescriber details, and account emails are never shown publicly.
                </li>
                <li>Provide technical support and respond to account requests.</li>
              </ul>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-semibold text-foreground">
                4. Data Storage, Security &amp; Backups
              </h2>
              <p>
                Cloud data is stored in Supabase (PostgreSQL, AWS Mumbai region) protected by TLS
                encryption in transit and per-pharmacy Row Level Security (RLS) so one store cannot
                read another store&apos;s private records. For offline resilience, a local copy may
                also be cached in your browser&apos;s storage. You can export full JSON/CSV backups
                directly to your own device from Settings at any time.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-semibold text-foreground">
                5. Google API User Data Policy
              </h2>
              <p>
                DeepH1X uses Google Sign-In strictly to authenticate your account using the{" "}
                <code>openid</code>, <code>email</code>, and <code>profile</code> scopes. We do not
                sell, rent, or use Google user data for advertising, profiling, or unrelated AI
                training. Our use complies with the Google API Services User Data Policy, including
                its Limited Use requirements.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-semibold text-foreground">
                6. Retention &amp; Deletion Requests
              </h2>
              <p>
                Statutory drug registers under Rule 65 are typically preserved by pharmacies for 3
                years (Schedule H1) or 2 years (Schedule X). We keep your workspace data while your
                account remains active. To export or permanently delete your account and associated
                cloud data, email{" "}
                <a
                  href={`mailto:${SUPPORT_EMAIL}`}
                  className="font-medium text-primary underline underline-offset-4"
                >
                  {SUPPORT_EMAIL}
                </a>{" "}
                from your registered address.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-semibold text-foreground">7. Third-Party Services</h2>
              <p>
                DeepH1X relies on Supabase (authentication &amp; database), Cloudflare Workers and
                Vercel (web hosting &amp; CDN), and Google Sign-In (optional OAuth authentication).
                These providers process data solely to operate the service.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-semibold text-foreground">8. Contact</h2>
              <p>
                For privacy questions or data deletion requests, contact us at{" "}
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
            <Link href="/terms" className="hover:text-foreground">
              Terms of Service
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
