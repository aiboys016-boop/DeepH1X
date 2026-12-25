/**
 * Pure email validation and common typo suggestions.
 * Note: format checks cannot prove an inbox exists — Supabase email verification
 * confirms ownership.
 */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const COMMON_DOMAIN_TYPOS: Record<string, string> = {
  "gmial.com": "gmail.com",
  "gmal.com": "gmail.com",
  "gamil.com": "gmail.com",
  "gnail.com": "gmail.com",
  "gmail.con": "gmail.com",
  "gmail.co": "gmail.com",
  "gmail.cm": "gmail.com",
  "yahooo.com": "yahoo.com",
  "yaho.com": "yahoo.com",
  "yahoo.con": "yahoo.com",
  "outlok.com": "outlook.com",
  "hotmial.com": "hotmail.com",
  "hotmal.com": "hotmail.com",
  "redifmail.com": "rediffmail.com",
  "rediffmial.com": "rediffmail.com",
};

export function normalizeEmail(input: string): string {
  return input.trim().toLowerCase();
}

export function emailProblem(input: string): string | null {
  const email = normalizeEmail(input);
  if (!email) return "Please enter your email address.";
  if (email.length > 254) return "Email address is too long.";
  if (!EMAIL_RE.test(email)) return "Please enter a valid email address (e.g. you@pharmacy.in).";
  const [local, domain] = email.split("@");
  if (!local || local.length > 64 || local.startsWith(".") || local.endsWith(".") || local.includes("..")) {
    return "Please enter a valid email address (e.g. you@pharmacy.in).";
  }
  if (!domain || domain.startsWith(".") || domain.endsWith(".") || domain.includes("..")) {
    return "Please enter a valid email domain.";
  }
  return null;
}

export function emailTypoSuggestion(input: string): string | null {
  const email = normalizeEmail(input);
  if (!EMAIL_RE.test(email)) return null;
  const [local, domain] = email.split("@");
  const fixed = COMMON_DOMAIN_TYPOS[domain];
  return fixed ? `${local}@${fixed}` : null;
}
