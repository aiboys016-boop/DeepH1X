/** Client-side password rule. Supabase Auth must also be set to a minimum of 8. */
export function passwordProblem(pw: string): string | null {
  if (pw.length < 8) return "Password kam se kam 8 characters ka hona chahiye.";
  if (!/[A-Za-z]/.test(pw) || !/[0-9]/.test(pw)) return "Password mein letter aur number dono hon.";
  return null;
}
