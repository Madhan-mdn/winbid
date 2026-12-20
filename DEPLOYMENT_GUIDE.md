# WinBid – Step-by-Step Production Deployment Guide

This guide walks you through deploying **WinBid** manually using:

- **GitHub** — Source code repository
- **Railway** — Hosted **MySQL** database + **Express / Socket.IO** backend
- **Vercel** — **React + Vite** frontend
- **Cloudinary** — Auction image hosting

> **Important:** Do **not** deploy local `.env` files or run `seedDevData.js` in production. All secret values are configured directly in Railway and Vercel dashboards.

---

## Architecture Overview

```text
User Browser (Phone / Laptop)
        │  HTTPS
        ▼
Vercel (React SPA: https://your-winbid.vercel.app)
        │  HTTPS REST (/api/*) + WSS (/socket.io/*)
        ▼
Railway Backend (Node 22 + Express 5 + Socket.IO, 1 replica)
        ├── Railway MySQL (private network: mysql.railway.internal)
        └── Cloudinary (HTTPS image uploads & CDN URLs)
```

---

## Step 1: Verify Your Local Changes Before Pushing

From `C:\Users\pooja\OneDrive\Desktop\WinBid`:

```powershell
# Confirm no .env files or backups will be committed
git status

# Review ignored files (server/.env, client/.env, server/backups/ must NOT appear)
git check-ignore -v server/.env client/.env server/backups
```

Run a quick frontend build sanity check:

```powershell
cd client
npm run lint
npm run build
cd ..
```

---

## Step 2: Push WinBid to GitHub

1. Go to [https://github.com/new](https://github.com/new).
2. Create a **new repository** named `winbid` (recommended: **Private** or **Public**, leave *Initialize with README* unchecked).
3. Copy the HTTPS repository URL (e.g., `https://github.com/<your-username>/winbid.git`).
4. In PowerShell at `C:\Users\pooja\OneDrive\Desktop\WinBid`:

```powershell
git add .
git status   # Double-check: NO .env, NO server/backups/!
git commit -m "chore: prepare WinBid for production deployment"
git remote add origin https://github.com/<your-username>/winbid.git
git branch -M main
git push -u origin main
```

---

## Step 3: Create Your Hosted MySQL Database on Railway

1. Sign in at [https://railway.com](https://railway.com) and click **New Project**.
2. Click **+ New** → **Database** → **Add MySQL**.
3. Wait until the MySQL service status turns **Active / Online**.
4. Click the **MySQL** service → **Variables** tab. Note the auto-generated variables:
   - `MYSQL_URL` (private internal connection string)
   - `MYSQLHOST`, `MYSQLPORT`, `MYSQLDATABASE`, `MYSQLUSER`, `MYSQLPASSWORD`
   - *(Keep MySQL private — do **not** enable public TCP proxy unless temporarily needed.)*

---

## Step 4: Deploy the Express + Socket.IO Backend on Railway

1. Inside the **same Railway project**, click **+ New** → **GitHub Repo** → select your `winbid` repository.
2. Click the newly created backend service → **Settings**:
   - **Root Directory:** `server`
   - **Start Command:** `npm start` *(already configured in `server/railway.json`)*
   - **Healthcheck Path:** `/api/health`
   - **Replicas:** Keep at **`1`** *(Socket.IO + auction closing scheduler run in-memory on a single instance).*
3. Go to the **Variables** tab on the backend service and add (see [PRODUCTION_ENV_CHECKLIST.md](PRODUCTION_ENV_CHECKLIST.md) for full details):
   - `NODE_ENV` = `production`
   - `DATABASE_URL` = `${{MySQL.MYSQL_URL}}` *(click "Add Reference" in Railway so it stays linked automatically)*
   - `DB_SSL` = `false` *(for Railway internal private network `mysql.railway.internal`)*
   - `JWT_SECRET` = *(generate a strong random secret ≥ 32 chars — see command below)*
   - `JWT_EXPIRES_IN` = `7d`
   - `CLOUDINARY_CLOUD_NAME` = *(from your Cloudinary dashboard)*
   - `CLOUDINARY_API_KEY` = *(from your Cloudinary dashboard)*
   - `CLOUDINARY_API_SECRET` = *(from your Cloudinary dashboard)*
   - `CLIENT_URL` = `http://localhost:5173` *(temporary — update to your exact Vercel HTTPS URL in Step 7!)*

To generate a fresh 96-character random `JWT_SECRET` in PowerShell:

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

4. Go to **Settings** → **Networking** → click **Generate Domain** to get your public backend URL (e.g., `https://winbid-backend-production.up.railway.app`).
5. Trigger/wait for deployment, then verify in your browser:

```text
https://<your-railway-domain>.up.railway.app/api/health
```

Expected response: `{"success":true,"message":"WinBid API is running",...}`.

*(On boot, Sequelize automatically runs safe non-destructive `sequelize.sync()` to create all 6 tables inside your Railway MySQL database.)*

---

## Step 5: Verify Cloudinary Configuration

1. Log in at [https://cloudinary.com/console](https://cloudinary.com/console).
2. Confirm your **Cloud name**, **API Key**, and **API Secret** match the three `CLOUDINARY_*` variables entered in Railway.
3. No Cloudinary secrets are ever needed in Vercel (all uploads go through the backend).

---

## Step 6: Deploy the React Frontend on Vercel

1. Sign in at [https://vercel.com](https://vercel.com) → **Add New…** → **Project**.
2. Import your `winbid` GitHub repository.
3. Configure project settings:
   - **Root Directory:** `client`
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Open **Environment Variables** and add:
   - **Name:** `VITE_API_URL`
   - **Value:** `https://<your-railway-domain>.up.railway.app/api` *(include `/api`, **no** trailing slash!)*
5. Click **Deploy**.
6. Wait for build to complete and copy your production Vercel URL (e.g., `https://winbid-app.vercel.app`).

*(Note: `client/vercel.json` is already included so refreshing deep routes like `/auctions/1` or `/buyer/dashboard` serves `index.html` instead of returning `404`.)*

---

## Step 7: Update Production CORS & Socket.IO Origin

1. Return to **Railway** → your **backend** service → **Variables**.
2. Update **`CLIENT_URL`** to your exact Vercel URL (**no trailing slash**):

```text
CLIENT_URL=https://winbid-app.vercel.app
```

*(If you also want to allow a custom domain or Vercel preview URL, separate them with commas and no trailing slashes: `https://winbid-app.vercel.app,https://www.yourdomain.com`.)*

3. Railway will automatically redeploy with the updated origin. Both Express CORS and Socket.IO CORS read `CLIENT_URL` from the same shared helper (`server/utils/cors.js`).

---

## Step 8: Create Your Production Admin Account

Public `/register` intentionally blocks `role: 'admin'`. Create your production admin account once using Railway's built-in shell/CLI (`railway run` inside `server/`):

```powershell
# Or run via Railway Service -> Deployments / Shell using your own chosen email & password
node --input-type=module -e "import bcrypt from 'bcrypt'; import { User, sequelize } from './models/index.js'; await sequelize.authenticate(); const hash = await bcrypt.hash(process.env.ADMIN_PASS, 10); const [user, created] = await User.findOrCreate({ where: { email: process.env.ADMIN_EMAIL }, defaults: { fullName: 'WinBid Admin', passwordHash: hash, role: 'admin', isActive: true } }); console.log(created ? 'Admin created:' : 'Admin already exists:', user.email); await sequelize.close();"
```

Set `ADMIN_EMAIL` and `ADMIN_PASS` only inside the temporary shell session and clear them afterward. Never run `npm run seed:dev` against production.

---

## Step 9: Post-Deployment Verification

Work through every item in [DEPLOYMENT_TEST_CHECKLIST.md](DEPLOYMENT_TEST_CHECKLIST.md).

---

## Step 10: Troubleshooting Common Deployment Failures

| Symptom | Likely Cause | Fix |
| --- | --- | --- |
| Vercel page refresh gives `404` | Missing SPA rewrite | Ensure `client/vercel.json` is committed and Root Directory in Vercel is `client`. |
| Frontend requests hit `vercel.app/api/...` | `VITE_API_URL` missing or left as `/api` | Set `VITE_API_URL=https://<railway-domain>.up.railway.app/api` in Vercel, then **Redeploy** (Vite bakes env vars at build time!). |
| `Origin not allowed by CORS` (`403`) | `CLIENT_URL` doesn't match Vercel URL | Check exact `https://` scheme and remove trailing slash in Railway `CLIENT_URL`. |
| Socket.IO live bids don't update | Wrong `VITE_API_URL` or CORS mismatch | Verify `VITE_API_URL` starts with `https://`, `CLIENT_URL` matches Vercel, and DevTools shows `wss://<railway-domain>/socket.io` returning `101`. |
| Railway MySQL connection timeout / SSL error | Private vs public TLS mismatch | Use `${{MySQL.MYSQL_URL}}` with `DB_SSL=false` for internal network, or `DB_SSL=true` if connecting over TLS-enabled public proxy. |
| Railway crashes on boot with `JWT_SECRET` error | Missing or short (`< 32` char) secret | Set a fresh 64+ hex char `JWT_SECRET` in Railway Variables. |
| Image upload fails with `500` or `502` | Missing/wrong Cloudinary credentials | Verify `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` in Railway logs. |
| Old `localStorage` session loops or fails | Expired/rotated JWT secret | Sign out and sign back in; the Axios `401` interceptor automatically clears stale tokens. |
| `client/.env` still says `/api` | Expected for local dev/ngrok | Leave local `client/.env` as `/api` for local work; Vercel uses its own dashboard env variable. |
