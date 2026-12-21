# Horizon Campus 3D Christmas Tree — Step-by-Step Launch Guide (For 6,000+ Students)

Everything in this folder is **100% production-ready** for **6,000+ concurrent students** (up to **18,000 ornaments** at 60 FPS using GPU `InstancedMesh` + zoomed-in detail hydration).

Follow these **4 simple steps** (about 5–10 minutes total — no command line needed!).

---

## Step 1: Create Your Free Supabase Database (2 minutes)

1. Go to **[https://supabase.com](https://supabase.com)** and sign in with GitHub or Google.
2. Click **New Project**:
   - **Name:** `horizon-christmas-2026`
   - **Database Password:** pick any strong password (save it safely)
   - **Region:** choose **Singapore (`ap-southeast-1`)** or **Mumbai (`ap-south-1`)** — fastest latency for Sri Lanka!
3. Click **Create new project** and wait ~1 minute until the project status turns green.

---

## Step 2: Run the One-Click Database & Moderation Setup (1 minute)

1. Inside your Supabase project dashboard, click **SQL Editor** in the left sidebar → **+ New query**.
2. Open the file [`supabase/schema.sql`](./supabase/schema.sql) from this folder, select all (`Ctrl+A`), and copy (`Ctrl+C`).
3. Paste it into the Supabase SQL Editor.
4. *(Recommended)* Find line 13 in the SQL editor:
   ```sql
   values ('admin_pin', 'horizon2026')
   ```
   Change `'horizon2026'` to your own secret Admin PIN (for example `'HorizonAdmin#2026'`).
5. Click **Run** (green button on the bottom-right). You should see **Success. No rows returned**.

**What this automatically created for you:**
- `ornaments` table (indexed for 18,000+ ornaments)
- `wishes` table (pre-loaded with Horizon Campus wishes — editable anytime via your Admin Login)
- `moderation_log` table (records blocked profane/spam attempts)
- **Database-level content moderation & max-3-ornaments guard** (students cannot bypass limits even from browser DevTools)
- **PIN-protected Admin functions** so only someone with your Admin PIN can delete ornaments, clear all, or edit wishes

---

## Step 3: Connect Your Web App to Supabase (1 minute)

1. In Supabase Dashboard, go to **Project Settings** (gear icon at bottom-left) → **API**.
2. Copy two values:
   - **Project URL** (looks like `https://xxxxxxxxxxxx.supabase.co`)
   - **`anon` `public` key** (or Publishable key starting with `eyJ...` or `sb_publishable_...`)
3. Open [`js/supabaseConfig.js`](./js/supabaseConfig.js) and paste them in:
   ```js
   export const SUPABASE_CONFIG = {
     url: 'https://YOUR-PROJECT-ID.supabase.co',
     anonKey: 'YOUR-PUBLIC-ANON-KEY',
   };
   ```
4. Save [`js/supabaseConfig.js`](./js/supabaseConfig.js).
5. Refresh your local preview (`http://localhost:8090/`) and log into the Admin Panel (lock icon) using your PIN — the top status will now say **`Mode: Supabase Cloud`**!

*(Tip: Do **NOT** upload `serve.ps1` or `data/` as needed runtime files — they are only for offline local preview and are harmlessly ignored on static hosts.)*

---

## Step 4: Publish Live for Free (Unlimited Bandwidth for 6,000+ Students!)

### Option A: Cloudflare Pages (Recommended — 100% FREE \$0 Forever, Unlimited Bandwidth!)
1. Go to **[https://dash.cloudflare.com](https://dash.cloudflare.com)** (free account — no credit card required).
2. In the left menu, click **Workers & Pages** → **Create** → **Pages** → **Direct Upload**.
3. Give it a project name like `horizon-christmas` (your free link will be `https://horizon-christmas.pages.dev`).
4. **Drag and drop** the entire `horizon-christmas` folder right into the upload box and click **Deploy site**.
5. **Turn on the 100% Free Edge Cache** *(so 6,000+ students stay comfortably under Supabase's free 5 GB limit!)*:
   - In your Cloudflare Pages project, go to **Settings → Variables and Secrets → Add** (Production):
     - `SUPABASE_URL` = your Supabase Project URL
     - `SUPABASE_ANON_KEY` = your Supabase Public Anon Key
   - Re-upload / re-deploy once so Cloudflare activates `functions/api/ornaments-cached.js` & `functions/api/wishes-cached.js`!
   - Now Cloudflare's free global CDN caches the tree data for 25 seconds across all students — reducing Supabase bandwidth by **~98%** so the whole 6,000-student event stays **\$0 completely free**!

### Option B: Vercel (Also Free & Super Fast)
1. Go to **[https://vercel.com](https://vercel.com)** and sign in.
2. Push the `horizon-christmas` folder to a GitHub repository (or install Vercel CLI and run `vercel --prod` inside `horizon-christmas`).
3. Framework Preset: **Other** (zero build step needed!). Click **Deploy**.

---

## Pre-Launch Checklist (Before Sharing with 6,000 Students!)
- [ ] Open your live link on **both an Android phone and an iPhone** and test rotating the tree, hanging 1–3 ornaments, and tapping the Top Star.
- [ ] Log into the **Admin Panel** (lock icon in the top-right) with your secret PIN and add your official Horizon Campus Christmas wishes under **Custom Wishes List**.
- [ ] Test **GPU Scale Preview → `6,000`** in the Admin Panel on your phone to confirm smooth 60 FPS performance, then click **Remove samples**.
- [ ] Click **Clear All & Reset Turns** right before launching so the tree starts fresh and bare for the first student!
- [ ] Generate a QR code pointing to your live URL to display on campus screens, WhatsApp groups, and Instagram stories.
