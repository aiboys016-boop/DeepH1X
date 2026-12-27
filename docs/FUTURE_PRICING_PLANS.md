# DeepH1X — Future Pricing Plans (Parked)

Saved for later launch when paid billing goes live. Currently only **7-Day Free Trial (`₹0`)** is shown on the website and inside the Dashboard.

## 1. Store Plan (Recommended)
- **Monthly:** `₹299 / month`
- **Yearly:** `₹2,999 / year` (2 months free)
- **Target:** Single pharmacy
- **Included:**
  - Everything in 7-Day Free Trial
  - Single pharmacy · unlimited entries
  - Cloud sync across phone & laptop
  - Inspection Check & private Rx photos

## 2. Multi-Store
- **Monthly:** `₹699 / month`
- **Yearly:** `₹6,999 / year`
- **Target:** Pharmacy chains / multiple branches
- **Included:**
  - Everything in Store Plan
  - Multiple branches under one owner
  - Owner, Pharmacist & Cashier roles
  - Priority onboarding & support

## Re-enable Later
1. Add `store` and `multi` entries back into `PLAN_CATALOG` in `src/lib/trial.ts`.
2. Switch `#pricing` grid in `src/components/deeph1x/landing-page.tsx` back to `md:grid-cols-3`.
3. Re-add the `Sheet` plan-selector drawer in `src/components/deeph1x/trial-banner.tsx` (wired to real Razorpay / WhatsApp activation).
