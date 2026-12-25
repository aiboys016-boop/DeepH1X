// Role-based access for the pharmacy. Pure functions only (unit-tested).
//
// owner      — business owner / proprietor. Everything, incl. Owner check.
// pharmacist — Registered Pharmacist. Writes H1 and X register entries.
// cashier    — counter staff. Can view and print, cannot write statutory entries.
// none       — not a member of this pharmacy. Nothing.

export type Role = "owner" | "pharmacist" | "cashier" | "none";
export type Action = "view" | "print" | "register.write" | "owner.view";

const PERMISSIONS: Record<Role, readonly Action[]> = {
  owner: ["view", "print", "register.write", "owner.view"],
  pharmacist: ["view", "print", "register.write"],
  cashier: ["view", "print"],
  none: [],
};

export function can(role: Role | null | undefined, action: Action): boolean {
  if (!role) return false;
  return PERMISSIONS[role].includes(action);
}

/**
 * Resolve the effective role.
 * - The pharmacy's owner_id user is always "owner" (business owner), whatever
 *   their membership row says.
 * - Otherwise an active membership row decides.
 * - No row / inactive row = "none" (deny by default).
 */
export function resolveRole(input: {
  isPharmacyOwner: boolean;
  membershipRole?: string | null;
  membershipActive?: boolean | number | null;
}): Role {
  if (input.isPharmacyOwner) return "owner";
  const active = input.membershipActive === undefined || input.membershipActive === null
    ? false
    : Boolean(input.membershipActive);
  if (!active) return "none";
  const r = input.membershipRole;
  if (r === "owner" || r === "pharmacist" || r === "cashier") return r;
  return "none";
}

export const ROLE_LABEL: Record<Role, string> = {
  owner: "Owner",
  pharmacist: "Registered Pharmacist",
  cashier: "Cashier (view only)",
  none: "No access",
};
