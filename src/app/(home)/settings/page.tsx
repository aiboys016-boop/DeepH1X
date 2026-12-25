"use client";

import { useEffect, useState } from "react";
import { Building2, CheckCircle2, Lock } from "lucide-react";
import toast from "react-hot-toast";
import useAuth from "@/hooks/use-auth";
import { usePowerSync } from "@/lib/powersync/PowersyncProvider";
import { getSupabaseBrowserClient, isDirectSupabaseMode } from "@/lib/supabase/browser-client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface PharmacyForm {
  name: string;
  license_number: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  phone: string;
  gst_number: string;
}

const EMPTY_FORM: PharmacyForm = {
  name: "",
  license_number: "",
  address: "",
  city: "",
  state: "",
  pincode: "",
  phone: "",
  gst_number: "",
};

export default function SettingsPage() {
  const { currentPharmacy, role, loading, refresh } = useAuth();
  const { db, isReady } = usePowerSync();
  const [form, setForm] = useState<PharmacyForm>(EMPTY_FORM);
  const [fetching, setFetching] = useState(true);
  const [saving, setSaving] = useState(false);

  const isOwner = role === "owner";

  useEffect(() => {
    if (!currentPharmacy?.id) {
      if (!loading) setFetching(false);
      return;
    }
    let active = true;
    const load = async () => {
      setFetching(true);
      try {
        if (isDirectSupabaseMode()) {
          const client = getSupabaseBrowserClient();
          const { data } = await client
            .from("pharmacies")
            .select("name, license_number, address, city, state, pincode, phone, gst_number")
            .eq("id", currentPharmacy.id)
            .maybeSingle();
          if (!active || !data) return;
          setForm({
            name: data.name ?? "",
            license_number: data.license_number ?? "",
            address: data.address ?? "",
            city: data.city ?? "",
            state: data.state ?? "",
            pincode: data.pincode ?? "",
            phone: data.phone ?? "",
            gst_number: data.gst_number ?? "",
          });
        } else if (isReady) {
          const row = await db
            .selectFrom("pharmacies")
            .select(["name", "license_number", "address", "city", "state", "pincode", "phone", "gst_number"])
            .where("id", "=", currentPharmacy.id)
            .executeTakeFirst();
          if (!active || !row) return;
          setForm({
            name: row.name ?? "",
            license_number: row.license_number ?? "",
            address: row.address ?? "",
            city: row.city ?? "",
            state: row.state ?? "",
            pincode: row.pincode ?? "",
            phone: row.phone ?? "",
            gst_number: row.gst_number ?? "",
          });
        }
      } catch (err) {
        console.warn("Could not load pharmacy settings:", err);
      } finally {
        if (active) setFetching(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [currentPharmacy?.id, db, isReady, loading]);

  const set = (key: keyof PharmacyForm) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPharmacy?.id) return;
    if (!isOwner) {
      toast.error("Only the pharmacy owner can update these details.");
      return;
    }
    const cleanName = form.name.trim();
    if (!cleanName) {
      toast.error("Pharmacy name is required.");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: cleanName,
        license_number: form.license_number.trim() || null,
        address: form.address.trim() || null,
        city: form.city.trim() || null,
        state: form.state.trim() || null,
        pincode: form.pincode.trim() || null,
        phone: form.phone.trim() || null,
        gst_number: form.gst_number.trim() || null,
        updated_at: new Date().toISOString(),
      };
      if (isDirectSupabaseMode()) {
        const client = getSupabaseBrowserClient();
        const { error } = await client
          .from("pharmacies")
          .update(payload)
          .eq("id", currentPharmacy.id);
        if (error) throw new Error(error.message);
      } else {
        await db
          .updateTable("pharmacies")
          .set(payload)
          .where("id", "=", currentPharmacy.id)
          .execute();
      }
      await refresh();
      toast.success("Pharmacy details saved.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save pharmacy details.");
    } finally {
      setSaving(false);
    }
  };

  if (loading || fetching) {
    return (
      <main className="p-6">
        <p className="text-sm text-muted-foreground">Loading pharmacy settings…</p>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-2xl p-4 md:p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Pharmacy Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          These details appear in your sidebar, dashboard, and printed A4 register header.
        </p>
      </div>

      {!isOwner && (
        <div className="mb-4 flex items-start gap-2.5 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          <Lock className="mt-0.5 h-4 w-4 shrink-0" />
          <p>Only the pharmacy owner can edit store details.</p>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Building2 className="h-5 w-5 text-primary" />
            Store &amp; Licence Details
          </CardTitle>
          <CardDescription>
            Keep your Drug Licence No. accurate for inspection printouts.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={save} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="ph-name">Pharmacy name <span className="text-destructive">*</span></Label>
              <Input
                id="ph-name"
                value={form.name}
                onChange={set("name")}
                placeholder="e.g. Shree Medical Store"
                disabled={!isOwner}
                required
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="ph-lic">Drug Licence No.</Label>
                <Input
                  id="ph-lic"
                  value={form.license_number}
                  onChange={set("license_number")}
                  placeholder="e.g. DL-20B-12345"
                  disabled={!isOwner}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ph-gst">GST Number (optional)</Label>
                <Input
                  id="ph-gst"
                  value={form.gst_number}
                  onChange={set("gst_number")}
                  placeholder="e.g. 09AAKCS1234F1Z5"
                  disabled={!isOwner}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ph-addr">Street address</Label>
              <Input
                id="ph-addr"
                value={form.address}
                onChange={set("address")}
                placeholder="Shop no., street, landmark"
                disabled={!isOwner}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="ph-city">City</Label>
                <Input id="ph-city" value={form.city} onChange={set("city")} disabled={!isOwner} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ph-state">State</Label>
                <Input id="ph-state" value={form.state} onChange={set("state")} disabled={!isOwner} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ph-pin">Pincode</Label>
                <Input id="ph-pin" value={form.pincode} onChange={set("pincode")} disabled={!isOwner} />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ph-phone">Phone</Label>
              <Input
                id="ph-phone"
                value={form.phone}
                onChange={set("phone")}
                placeholder="+91 98XXXXXXXX"
                disabled={!isOwner}
              />
            </div>

            {isOwner && (
              <Button type="submit" disabled={saving} className="w-full sm:w-auto">
                <CheckCircle2 className="mr-2 h-4 w-4" />
                {saving ? "Saving…" : "Save changes"}
              </Button>
            )}
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
