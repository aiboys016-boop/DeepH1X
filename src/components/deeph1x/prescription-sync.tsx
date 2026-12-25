"use client";

import { useEffect, useRef } from "react";
import toast from "react-hot-toast";
import useAuth from "@/hooks/use-auth";
import { useRegisters } from "@/hooks/useRegisters";

/**
 * Drains the offline prescription-photo queue in the background.
 * Triggers: app open, `online` event, and a slow timer while the tab is open.
 * Renders nothing — the visible state lives in the H1 register banner.
 */
export default function PrescriptionSync() {
  const { currentPharmacy } = useAuth();
  const registers = useRegisters(currentPharmacy?.id);
  // Runs are serialised (not dropped): an `online` event that arrives while a
  // slow upload attempt is still in flight must still be honoured afterwards.
  const chain = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    if (!currentPharmacy?.id) return;
    let cancelled = false;

    const runDrain = async (announce: boolean) => {
      if (cancelled) return;
      try {
        const { uploaded } = await registers.retryPendingUploads();
        if (uploaded > 0) {
          // Tell any mounted screen to re-read the register (this component owns
          // its own store instance, so pages must refresh themselves).
          window.dispatchEvent(
            new CustomEvent("deeph1x:photos-uploaded", { detail: { uploaded } })
          );
          if (announce) {
            toast.success(
              uploaded === 1
                ? "1 pending prescription photo cloud par upload ho gayi."
                : `${uploaded} pending prescription photos upload ho gayin.`
            );
          }
        }
      } catch {
        /* silent — retried on the next trigger */
      }
    };

    const drain = (announce: boolean) => {
      chain.current = chain.current.then(() => runDrain(announce));
      return chain.current;
    };

    void drain(false);
    const onOnline = () => void drain(true);
    window.addEventListener("online", onOnline);
    const timer = window.setInterval(() => void drain(false), 90_000);
    return () => {
      cancelled = true;
      window.removeEventListener("online", onOnline);
      window.clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPharmacy?.id]);

  return null;
}
