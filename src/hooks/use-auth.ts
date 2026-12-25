"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser-client";
import { usePowerSync } from "@/lib/powersync/PowersyncProvider";
import { resolveRole, type Role } from "@/lib/roles";

export interface CurrentUser {
  id: string;
  email: string;
  full_name: string | null;
}

export interface CurrentPharmacy {
  id: string;
  name: string;
  license_number: string | null;
  city: string | null;
}

/**
 * Auth + pharmacy session. Session lives in localStorage (deeph1x-auth),
 * so the client-side guard in (home)/layout works in top-level windows
 * and preview iframes alike. Pharmacy and role come from the local PowerSync DB.
 */
export default function useAuth() {
  const router = useRouter();
  const { db, isReady } = usePowerSync();
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);
  const [currentPharmacy, setCurrentPharmacy] = useState<CurrentPharmacy | null>(null);
  const [role, setRole] = useState<Role>("none");
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const client = getSupabaseBrowserClient();
    const {
      data: { session },
    } = await client.auth.getSession();
    if (!session?.user) {
      setCurrentUser(null);
      setCurrentPharmacy(null);
      setRole("none");
      setLoading(false);
      return;
    }
    setCurrentUser({
      id: session.user.id,
      email: session.user.email ?? "",
      full_name: (session.user.user_metadata as { full_name?: string } | undefined)?.full_name ?? null,
    });

    if (isReady) {
      try {
        const profile = await db
          .selectFrom("profiles")
          .selectAll()
          .where("id", "=", session.user.id)
          .executeTakeFirst();

        // Pharmacy: the user's default, else the first one (demo seed path).
        let pharmacy = profile?.default_pharmacy_id
          ? await db.selectFrom("pharmacies").selectAll().where("id", "=", profile.default_pharmacy_id).executeTakeFirst()
          : undefined;
        if (!pharmacy) {
          pharmacy = await db.selectFrom("pharmacies").selectAll().orderBy("created_at", "asc").executeTakeFirst();
        }

        if (pharmacy) {
          setCurrentPharmacy({
            id: pharmacy.id,
            name: pharmacy.name ?? "My Pharmacy",
            license_number: pharmacy.license_number,
            city: pharmacy.city,
          });

          const membership = await db
            .selectFrom("pharmacy_members")
            .selectAll()
            .where("pharmacy_id", "=", pharmacy.id)
            .where("user_id", "=", session.user.id)
            .executeTakeFirst();

          setRole(
            resolveRole({
              isPharmacyOwner: pharmacy.owner_id === session.user.id,
              membershipRole: membership?.role ?? null,
              membershipActive: membership?.is_active ?? null,
            })
          );
        } else {
          setCurrentPharmacy(null);
          setRole("none");
        }
      } catch (err) {
        console.warn("Pharmacy lookup failed:", err);
      }
    }
    setLoading(false);
  }, [db, isReady]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const logout = useCallback(async () => {
    await getSupabaseBrowserClient().auth.signOut();
    router.replace("/login");
  }, [router]);

  return { currentUser, currentPharmacy, role, loading, logout, refresh };
}
