// Pure helpers for classifying Supabase write errors during PowerSync upload.
// Kept dependency-free so they can be unit-tested outside the browser.

// SQLSTATEs are alphanumeric (e.g. 22P02), so match [0-9A-Z], not digits only.
// PostgREST / Postgres SQLSTATE classes that will never succeed on retry:
// 22 = data exception, 23 = integrity (incl. check/unique), 42 = syntax/RLS
// (42501 insufficient_privilege is what an RLS denial returns), PGRST = PostgREST.
export const FATAL_RESPONSE_CODES = [
  /^22[0-9A-Z]{3}$/,
  /^23[0-9A-Z]{3}$/,
  /^42[0-9A-Z]{3}$/,
  /^PGRST\d{3}$/,
];

export function isFatalSyncError(code: unknown): boolean {
  return typeof code === "string" && FATAL_RESPONSE_CODES.some((re) => re.test(code));
}
