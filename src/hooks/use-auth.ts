"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabaseBrowserClient, isDirectSupabaseMode, isSupabaseConfigured } from "@/lib/supabase/browser-client";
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

    // Real Supabase without PowerSync: read directly from Supabase without waiting for local SQLite.
    if (isDirectSupabaseMode()) {
      try {
        const { data: supaMember } = await client
          .from("pharmacy_members")
          .select("pharmacy_id, role, is_active")
          .eq("user_id", session.user.id)
          .eq("is_active", 1)
          .limit(1)
          .maybeSingle();

        const targetPharmacyId = supaMember?.pharmacy_id as string | undefined;
        const { data: supaPharmacy } = targetPharmacyId
          ? await client
              .from("pharmacies")
              .select("id, name, license_number, city, owner_id")
              .eq("id", targetPharmacyId)
              .maybeSingle()
          : await client
              .from("pharmacies")
              .select("id, name, license_number, city, owner_id")
              .eq("owner_id", session.user.id)
              .limit(1)
              .maybeSingle();

        if (supaPharmacy) {
          setCurrentPharmacy({
            id: supaPharmacy.id,
            name: supaPharmacy.name ?? "My Pharmacy",
            license_number: supaPharmacy.license_number,
            city: supaPharmacy.city,
          });
          setRole(
            resolveRole({
              isPharmacyOwner: supaPharmacy.owner_id === session.user.id,
              membershipRole: supaMember?.role ?? null,
              membershipActive: supaMember?.is_active ?? null,
            })
          );
        } else {
          setCurrentPharmacy(null);
          setRole("none");
        }
      } catch (err) {
        console.warn("Supabase pharmacy lookup failed:", err);
      }
      setLoading(false);
      return;
    }

    if (isReady) {
      try {
        const profile = await db
          .selectFrom("profiles")
          .selectAll()
          .where("id", "=", session.user.id)
          .executeTakeFirst();

        // Pharmacy: user's default, else any pharmacy matching their membership/ownership locally.
        let pharmacy = profile?.default_pharmacy_id
          ? await db.selectFrom("pharmacies").selectAll().where("id", "=", profile.default_pharmacy_id).executeTakeFirst()
          : undefined;

        let membership = pharmacy
          ? await db
              .selectFrom("pharmacy_members")
              .selectAll()
              .where("pharmacy_id", "=", pharmacy.id)
              .where("user_id", "=", session.user.id)
              .executeTakeFirst()
          : undefined;

        if (!pharmacy) {
          const ownMember = await db
            .selectFrom("pharmacy_members")
            .selectAll()
            .where("user_id", "=", session.user.id)
            .where("is_active", "=", 1)
            .executeTakeFirst();
          if (ownMember) {
            membership = ownMember;
            pharmacy = await db
              .selectFrom("pharmacies")
              .selectAll()
              .where("id", "=", ownMember.pharmacy_id)
              .executeTakeFirst();
          }
        }

        // Real Supabase mode without PowerSync: fetch the signed-in user's own
        // pharmacy & role directly from Supabase so they never fall onto demo seed.
        if (!pharmacy && isSupabaseConfigured()) {
          const { data: supaMember } = await client
            .from("pharmacy_members")
            .select("pharmacy_id, role, is_active")
            .eq("user_id", session.user.id)
            .eq("is_active", 1)
            .limit(1)
            .maybeSingle();

          const targetPharmacyId = supaMember?.pharmacy_id as string | undefined;
          const { data: supaPharmacy } = targetPharmacyId
            ? await client
                .from("pharmacies")
                .select("id, name, license_number, city, owner_id")
                .eq("id", targetPharmacyId)
                .maybeSingle()
            : await client
                .from("pharmacies")
                .select("id, name, license_number, city, owner_id")
                .eq("owner_id", session.user.id)
                .limit(1)
                .maybeSingle();

          if (supaPharmacy) {
            setCurrentPharmacy({
              id: supaPharmacy.id,
              name: supaPharmacy.name ?? "My Pharmacy",
              license_number: supaPharmacy.license_number,
              city: supaPharmacy.city,
            });
            setRole(
              resolveRole({
                isPharmacyOwner: supaPharmacy.owner_id === session.user.id,
                membershipRole: supaMember?.role ?? null,
                membershipActive: supaMember?.is_active ?? null,
              })
            );
            setLoading(false);
            return;
          }
        }

        if (!pharmacy && !isSupabaseConfigured()) {
          pharmacy = await db.selectFrom("pharmacies").selectAll().orderBy("created_at", "asc").executeTakeFirst();
          if (pharmacy) {
            membership = await db
              .selectFrom("pharmacy_members")
              .selectAll()
              .where("pharmacy_id", "=", pharmacy.id)
              .where("user_id", "=", session.user.id)
              .executeTakeFirst();
          }
        }

        if (pharmacy) {
          setCurrentPharmacy({
            id: pharmacy.id,
            name: pharmacy.name ?? "My Pharmacy",
            license_number: pharmacy.license_number,
            city: pharmacy.city,
          });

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
    if (typeof window !== "undefined") {
      try {
        window.localStorage.removeItem("deeph1x-auth");
        window.localStorage.removeItem("deeph1x-sync-rejections");
        const draftKeys: string[] = [];
        for (let i = 0; i < window.sessionStorage.length; i += 1) {
          const k = window.sessionStorage.key(i);
          if (k && k.startsWith("deeph1x-entry-draft-")) draftKeys.push(k);
        }
        for (const k of draftKeys) window.sessionStorage.removeItem(k);
      } catch {
        /* ignore storage errors */
      }
    }
    router.replace("/login");
  }, [router]);

  return { currentUser, currentPharmacy, role, loading, logout, refresh };
}
