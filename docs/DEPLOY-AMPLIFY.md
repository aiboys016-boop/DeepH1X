# Deploying DeepH1X — AWS Amplify Hosting (Mumbai)

**Short answer to "yahan se deploy ho sakta hai?"** — build, config aur tests sab yahin se ho gaye hain.
Actual deploy ke liye **credentials** chahiye (is sandbox ke paas AWS keys nahi hain). Do raaste hain:

| Raasta | Aapko kya dena hoga | Main kya kar sakta hoon |
|---|---|---|
| **A. Git-based (recommended)** | GitHub PAT (ek baar) | repo push + `.env`/config; AWS console mein aap 2 min mein connect karenge — uske baad har `git push` auto-deploy |
| **B. CLI-based** | AWS Access Key + Secret (env var ke through, chat mein paste na karein) | main `aws amplify create-app/create-branch/start-job` chala dunga |

> ⚠️ Amplify ka Next.js adapter **Next.js 15.5.15 se pehle ka build fail** karta hai.
> Isliye repo ab `next@15.5.31` par hai (upgrade + build verify ho chuka hai).

---

## 1. Amplify ab do cheezein hain (Dec 2026 reality)

| | **Amplify Hosting (Gen 1/2)** | **Amplify Gen 3** (30 Nov 2026 se) |
|---|---|---|
| Kya deta hai | sirf build + CDN + SSR compute | hosting **+ managed PostgreSQL (Aurora 17) + Better Auth + PostgREST-compatible Data API** |
| Data layer | aapka apna DB | built-in Postgres, SQL migrations Git mein, RLS policies se permissions |
| Auth | aapka apna | Better Auth (Cognito sirf external provider ke roop mein) |
| Billing | pay-per-use (build min / GB / SSR requests) | flat: **Basic free (25 apps, 2 backends)**, Pro **$20/mo**, Pro Plus **$45/mo**; allowance khatam = resource pause, overage nahi |
| CLI | `amplify.yml` + console | `aws amplifygen3 ...` (standard AWS CLI) |
| Migrate karna | — | Gen1/Gen2 se **koi documented migration path nahi** |

**Mumbai (`ap-south-1`) dono mein supported hai** → data India mein.

### Humare liye kaun sa?
Humara stack pehle se **Supabase** par hai (Postgres + Auth + Storage + RLS + migrations + storage policies).
Isliye:

- ✅ **Amplify Hosting only** — app deploy karein, DB/Auth Supabase hi rahe. Sabse kam risk, aaj ho sakta hai.
- ⚠️ **Amplify Gen 3 full-stack** — tab hi sochein jab Supabase chhodna ho. Iska matlab: Supabase Auth users
  migrate nahi hote (password reset), `supabase-js` calls → Data API, Storage → S3, aur RLS policies dobara
  likhni padengi. Abhi **recommend nahi**.
- Gen 3 ki kuch limits jo pharma data ke liye maayne rakhti hain: DB **VPC mein band nahi** ho sakta,
  apni **KMS key** nahi lag sakti, **single region**, preview backend **7 din traffic na mile to pause**,
  aur **rollback DB shape wapas nahi karta** (migrations backward-compatible rakhni padti hain).

### Hosting-only pricing (verify before budget)
- Build minutes ($0.01/min standard), served data ($0.15/GB), storage ($0.023/GB),
  SSR requests ($0.30 / 1M) + SSR duration ($0.20 / GB-hour).
- Free allowance: ~1,000 build min, 15 GB served, 5 GB stored. **Koi per-seat fee nahi.**
- WAF (optional): $15/mo per app + rules. Data-transfer alert 15 GB par set karein.

## 2. Environment variables (Amplify console → App settings → Environment variables)

| Key | Value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | `https://dnovayqxgahdkdgdmdny.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | publishable key (`.env.local` se; ye client-safe hai) |
| `NEXT_PUBLIC_POWERSYNC_URL` | *(khaali chhodein — local offline mode)* |
| `NEXT_TELEMETRY_DISABLED` | `1` |

Secret key (service-role) **kabhi** `NEXT_PUBLIC_*` mein na daalein.

---

## 3. Git-based flow (Raasta A)

```bash
# 1) Repo push (PAT ke saath, ek hi baar)
cd /home/user/DeepH1X
git init -q && git add -A
git commit -qm "DeepH1X: rule-exact H1+X register, offline photo queue, EN/HI"
git branch -M main
git remote add origin https://<PAT>@github.com/<owner>/DeepH1X.git
git push -u origin main
```

2. AWS Console → **Amplify** → *Create new app* → **Host web app** → GitHub → repo + `main` branch.
3. Framework auto-detect **Next.js SSR** hoga; build spec repo ke `amplify.yml` se aayega.
4. Environment variables add karein (upar wali table).
5. Deploy. Pehla build ~5–8 min (pnpm install --frozen-lockfile + next build). Package manager pnpm hai — `pnpm-lock.yaml` ko commit karna zaroori hai.
6. Custom domain: App settings → Domain management → `app.yourpharmacy.in` + managed SSL.

Iske baad **har push auto-deploy**, aur PR previews (jo merge ke baad delete karne chahiye — warna CDN
storage bill badhta hai).

---

## 4. CLI-based flow (Raasta B — AWS keys ke saath)

```bash
# sirf env var se (chat mein secret paste na karein)
export AWS_ACCESS_KEY_ID=...      AWS_SECRET_ACCESS_KEY=...   AWS_REGION=ap-south-1
npm i -g @aws-amplify/cli         # ya: aws cli v2 + amplify subcommands

# app + branch
aws amplify create-app --name DeepH1X --region ap-south-1 \
  --repository https://github.com/<owner>/DeepH1X --oauth-token <PAT>
aws amplify create-branch --app-id <APP_ID> --branch-name main
aws amplify start-job  --app-id <APP_ID> --branch-name main --job-type RELEASE
```

IAM permission minimum: `amplify:*`, `codebuild:*` (read), `cloudfront:Get*`,
`iam:PassRole` (Amplify service role ke liye).

---

## 5. Deploy ke baad checklist

- [ ] `/login` khulta hai; demo login (`demo@deeph1x.com` / `DeepH1X@123`) kaam karta hai.
- [ ] Supabase → Auth → URL Configuration mein Amplify domain + custom domain **allowlist** karein
      (`https://main.<app-id>.amplifyapp.com/**`, `https://app.yourpharmacy.in/**`).
- [ ] Supabase → Auth → Site URL bhi Amplify domain par set karein (magic links ke liye).
- [ ] Register se ek test entry + photo → Storage bucket `prescriptions` mein object dikhna chahiye.
- [ ] Print preview → Ctrl+P → A4 **landscape**, columns (a)–(g) order mein.
- [ ] Mobile par 390px: koi horizontal page scroll nahi.
- [ ] `/print` aur `/h1-register` par `min-w` tables sirf andar scroll karein.

---

## 6. Baad ke liye (Phase 3)

- Amplify **Gen 2** ya riwaayat: hosting + Cognito + S3 ek hi account mein — par humara backend
  Supabase hai, isliye sirf **Amplify Hosting** use karna hi sahi hai. Backend duplicate na karein.
- Custom domain ke baad `NEXT_PUBLIC_SITE_URL` add karke auth redirect stable karein.
- Monitoring: Amplify access logs + Supabase logs; billing guardrail ke liye data-transfer alert
  (15 GB free tier) set karein.
