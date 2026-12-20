# WinBid – Temporary Localhost Sharing Guide (Windows + ngrok)

This guide explains how to temporarily share your locally running **WinBid** marketplace over a public HTTPS URL using **ngrok**.

> **Important:** This is temporary sharing, **not** deployment. Your React frontend (`5173`), Express backend (`5000`), and MySQL database (`3306`) continue running on your Windows laptop. Only port **5173** is exposed through ngrok—never expose MySQL port **3306** or Express port **5000**.

---

## How the Traffic Flows

```text
Remote Device (Phone / Laptop)
        │  HTTPS / WSS
        ▼
https://<random-id>.ngrok-free.app
        │  ngrok tunnel → port 5173 only
        ▼
Vite Dev Server (localhost:5173)
  ├── Static React UI & assets
  ├── /api/*        ── proxy ──▶  Express API (localhost:5000)
  └── /socket.io/*  ── WS proxy ─▶ Socket.IO Server (localhost:5000)
                                        │
                                        ▼
                                  MySQL (localhost:3306, winbid_db)
```

Because `client/vite.config.js` proxies `/api` and `/socket.io` (with WebSocket support) and `client/.env` uses `VITE_API_URL=/api`, remote browsers only talk to a single HTTPS origin.

---

## Project Structure & Scripts Used

```text
C:\Users\pooja\OneDrive\Desktop\WinBid\
├── client\            (React + Vite — runs on http://localhost:5173)
│   ├── .env           (VITE_API_URL=/api)
│   └── vite.config.js (proxy for /api & /socket.io + ngrok allowedHosts)
└── server\            (Express + Sequelize + Socket.IO — runs on http://localhost:5000)
    └── .env           (private DB/JWT/Cloudinary settings — do NOT share)
```

| Folder | Script | Purpose |
| --- | --- | --- |
| `server` | `npm run dev` | Start backend with `nodemon` on port `5000` |
| `server` | `npm start` | Start backend with `node server.js` on port `5000` |
| `client` | `npm run dev` | Start Vite frontend + proxy on port `5173` |
| `client` | `npm run lint` | Run ESLint |
| `client` | `npm run build` | Build production bundle (not needed for ngrok sharing) |

---

## Step 1: Start MySQL (Port 3306)

Ensure your local MySQL server is running with `winbid_db` available.

In **PowerShell** (or check **Services** → `MySQL80`):

```powershell
# Check if MySQL is listening on port 3306
Get-NetTCPConnection -LocalPort 3306 -State Listen -ErrorAction SilentlyContinue
```

If nothing is returned, start the Windows MySQL service (run PowerShell as Administrator if required):

```powershell
Start-Service -Name MySQL80
```

*(If your service has a different name such as `MySQL` or `MariaDB`, check via `Get-Service *mysql*` or open the Windows Services app `services.msc`.)*

---

## Step 2: Start the WinBid Backend (Terminal 1)

Open a **PowerShell** window and run:

```powershell
cd C:\Users\pooja\OneDrive\Desktop\WinBid\server
npm run dev
```

Wait until you see:

```text
MySQL connection established successfully via Sequelize.
All Sequelize models synchronized with winbid_db.
Socket.IO real-time layer initialized.
Auction lifecycle scheduler started (15s interval).
WinBid server running in development mode on http://localhost:5000
```

Leave this terminal open.

---

## Step 3: Start the WinBid Frontend (Terminal 2)

Open a **second PowerShell** window and run:

```powershell
cd C:\Users\pooja\OneDrive\Desktop\WinBid\client
npm run dev
```

Wait until you see Vite ready on:

```text
http://localhost:5173/
```

Quick local sanity check (optional): open `http://localhost:5173` and `http://localhost:5173/api/health` in your browser. `/api/health` should return JSON with `"success": true`.

Leave this terminal open.

---

## Step 4: Install ngrok on Windows (One-Time Setup)

First check if `ngrok` is already installed:

```powershell
ngrok version
```

If Windows says `ngrok` is not recognized, install it using **one** of these official methods:

### Option A — winget (Recommended)

```powershell
winget install Ngrok.Ngrok
```

Close and reopen PowerShell after installing so `PATH` refreshes.

### Option B — Official Download

1. Download the Windows ZIP from [https://ngrok.com/download](https://ngrok.com/download).
2. Extract `ngrok.exe` to a folder such as `C:\Tools\ngrok\`.
3. Either add that folder to your Windows `PATH` or run it using `.\ngrok.exe`.

Verify the installation:

```powershell
ngrok version
```

---

## Step 5: Configure Your ngrok Authtoken Manually (One-Time Setup)

1. Sign up or log in at [https://dashboard.ngrok.com](https://dashboard.ngrok.com).
2. Go to **Your Authtoken** and copy your personal token.
3. Run this command in your own PowerShell window (replace `<YOUR_AUTHTOKEN>`):

```powershell
ngrok config add-authtoken <YOUR_AUTHTOKEN>
```

> **Security:** Never paste your authtoken into project files, `.env`, or Git commits. ngrok saves it privately in your Windows user profile (`%LOCALAPPDATA%\ngrok\ngrok.yml`).

---

## Step 6: Expose Port 5173 (Terminal 3)

Open a **third PowerShell** window and run:

```powershell
ngrok http 5173
```

*(If ngrok fails to reach IPv6 `::1` on your system, run `ngrok http http://localhost:5173` instead.)*

You should see output similar to:

```text
Session Status   online
Forwarding       https://xxxx-xxxx.ngrok-free.app -> http://localhost:5173
```

Keep all **three** terminals (backend, frontend, ngrok) open while sharing. Your laptop must also stay awake and connected to the internet.

---

## Step 7: Copy and Share the Generated HTTPS URL

1. Copy the **`https://...`** URL from the `Forwarding` line (do **not** share the `http://` one).
2. Send that HTTPS URL to whoever is testing WinBid.
3. Note: Every time you restart the free ngrok CLI, a **new** random URL is generated.

*(Tip: You can also inspect live tunneled requests locally at `http://127.0.0.1:4040` in your laptop's browser.)*

---

## Step 8: Test WinBid from Another Device

1. Open the shared `https://<random-id>.ngrok-free.app` URL on a phone (ideally on mobile data to confirm it works outside your Wi-Fi) or another computer.
2. On free ngrok accounts, visitors see a one-time **"Visit Site"** warning screen—click **Visit Site** to enter WinBid.
3. Verify the key flows:
   - Homepage loads with auction cards, images, and live countdown timers.
   - Sign up or log in (for example, using your existing local test accounts listed in `README.md`).
   - Open an auction detail page and confirm images, bid history, and related lots load.
   - Test watchlist toggle and notifications dropdown.
   - Open the same auction on both your laptop and phone: placing a bid on one should update the other in real time via Socket.IO.
   - Check Buyer and Seller dashboards.

---

## Step 9: Stop ngrok and Close Public Access

When you finish sharing:

1. Click into **Terminal 3** (running `ngrok`) and press **`Ctrl + C`**.
2. Public access closes **immediately**—the HTTPS URL stops working right away.
3. Optionally stop the frontend (**Terminal 2**) and backend (**Terminal 1**) with **`Ctrl + C`**.
4. You do **not** need to stop MySQL unless you want to.

---

## Step 10: Common Errors & Solutions

| Problem | Cause | Solution |
| --- | --- | --- |
| `Blocked request. This host (...) is not allowed.` | Vite rejected a host suffix not in `server.allowedHosts` | Check your ngrok URL domain. `client/vite.config.js` currently allows `.ngrok-free.app`, `.ngrok-free.dev`, `.ngrok.app`, and `.ngrok.io`. Add your specific ngrok suffix there only if ngrok assigned a different domain, then restart Vite. |
| `ERR_NGROK_8012` / `502 Bad Gateway` | Frontend isn't running, or ngrok hit `127.0.0.1:5173` while Vite listens on IPv6 `::1` | Confirm `npm run dev` is running in `client\`. Try `ngrok http http://localhost:5173`. |
| API requests return `500` or proxy error (`ECONNREFUSED`) | Backend isn't running on port `5000` | Start `npm run dev` in `server\` and verify `http://localhost:5000/api/health`. |
| Login/API calls fail with network error or `localhost:5000` in DevTools | Old `VITE_API_URL` still cached in Vite | Confirm `client/.env` has `VITE_API_URL=/api`, then restart `npm run dev` in `client\`. |
| Socket.IO live bids don't update | WebSocket blocked or backend restarted | Refresh the page; check `http://127.0.0.1:4040` for `/socket.io` requests returning `101 Switching Protocols` or `200`. |
| `429 Too Many Requests` on login/register | All ngrok visitors share `127.0.0.1` inside the auth rate limiter (`100` req / `15` min) | Wait a few minutes or avoid rapid repeated auth attempts during the demo. |
| `ngrok : The term 'ngrok' is not recognized` | `ngrok` is not on your `PATH` | Reopen PowerShell after `winget install Ngrok.Ngrok`, or run `C:\path\to\ngrok.exe http 5173`. |
| `ERR_NGROK_4018` (authentication required) | Authtoken not configured | Run `ngrok config add-authtoken <YOUR_AUTHTOKEN>` in your own terminal. |
| Remote visitors see "Visit Site" page | Standard free-tier ngrok browser warning | Expected behavior—click **Visit Site** once per browser session. |
| Changes stopped working after laptop went to sleep | Laptop sleeping stops the tunnel | Keep the laptop awake while sharing, or restart ngrok and share the new URL. |
| Vite HMR console warnings on phone | Dev hot-reload socket tries connecting directly on port 5173 | Harmless for demoing; normal browsing, API calls, and Socket.IO bidding still work. Refresh the page manually after code edits. |
