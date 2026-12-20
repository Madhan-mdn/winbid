# WinBid – Production Environment Variable Checklist

Never commit real secrets to Git or paste them into chat. Enter each value directly inside the hosting platform dashboard.

---

## 1. Frontend — Vercel (`Root Directory: client`)

| Variable Name | Required | Example / Format | Where to Get It | Purpose |
| --- | :---: | --- | --- | --- |
| `VITE_API_URL` | **Yes** | `https://winbid-backend-production.up.railway.app/api` | Railway Backend → Settings → Networking (append `/api`, no trailing slash) | Configures both Axios REST calls and Socket.IO backend origin. *(Note: Vite embeds `VITE_*` variables at build time, so **redeploy Vercel** whenever you change it.)* |

> **Security rule:** Never add `JWT_SECRET`, `DB_*`, or `CLOUDINARY_API_SECRET` to Vercel.

---

## 2. Backend — Railway (`Root Directory: server`)

| Variable Name | Required | Example / Format | Where to Get It | Purpose |
| --- | :---: | --- | --- | --- |
| `NODE_ENV` | **Yes** | `production` | Set manually | Enables production error redaction, strict `JWT_SECRET` length check, and production logging rules. |
| `PORT` | Auto | *(auto-injected by Railway)* | Railway automatically injects `PORT` | Express + Socket.IO listen port (`server.js` binds to `0.0.0.0`). |
| `CLIENT_URL` | **Yes** | `https://winbid-app.vercel.app` | Vercel → Project Overview → Domain (comma-separated allowed, **no** trailing slash) | Allowed browser origins for Express CORS and Socket.IO handshakes. |
| `DATABASE_URL` | **Yes*** | `${{MySQL.MYSQL_URL}}` | Railway → Reference variable from your MySQL service | Primary Sequelize MySQL connection string (`MYSQL_URL` is also supported automatically). |
| `DB_SSL` | Recommended | `false` *(internal network)* or `true` *(TLS public host)* | Match your MySQL host TLS setup | Explicitly toggles MySQL TLS without forcing invalid certificates. |
| `DB_SSL_REJECT_UNAUTHORIZED` | Optional | `true` | Only set `false` if provider requires self-signed cert | Controls TLS certificate verification when `DB_SSL=true`. |
| `DB_CA_CERT` | Optional | PEM string | Managed MySQL provider dashboard (if required) | Custom CA certificate when `DB_SSL=true`. |
| `DB_POOL_MAX` | Optional | `10` | Tune per MySQL plan | Maximum concurrent Sequelize pooled connections. |
| `JWT_SECRET` | **Yes** | 64–96 hex chars (`≥ 32` chars enforced in prod) | Generate locally: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` | Signs and verifies `HS256` JWT tokens. |
| `JWT_EXPIRES_IN` | Optional | `7d` | Set manually | JWT expiry window (defaults to `7d`). |
| `CLOUDINARY_CLOUD_NAME` | **Yes** | e.g., `dxxxxxxxx` | Cloudinary Console → Product Environment | Target Cloudinary account for uploads. |
| `CLOUDINARY_API_KEY` | **Yes** | numeric string | Cloudinary Console → Access Keys | Backend Cloudinary API authentication. |
| `CLOUDINARY_API_SECRET` | **Yes** | private string | Cloudinary Console → Access Keys | Signs backend Cloudinary upload/delete requests. |

---

## 3. MySQL — Railway (Database Service)

Use either `DATABASE_URL=${{MySQL.MYSQL_URL}}` (**recommended**) OR individual variables below:

| Variable Name | Required if no `DATABASE_URL` | Railway Reference |
| --- | :---: | --- |
| `DB_HOST` | Yes | `${{MySQL.MYSQLHOST}}` |
| `DB_PORT` | Yes | `${{MySQL.MYSQLPORT}}` |
| `DB_NAME` | Yes | `${{MySQL.MYSQLDATABASE}}` |
| `DB_USER` | Yes | `${{MySQL.MYSQLUSER}}` |
| `DB_PASSWORD` | Yes | `${{MySQL.MYSQLPASSWORD}}` |

---

## 4. Local Development Reminder

| File | Keep Local Only? | Value Note |
| --- | :---: | --- |
| `client/.env` | Yes (gitignored) | Keep `VITE_API_URL=/api` when developing locally or sharing via ngrok. |
| `server/.env` | Yes (gitignored) | Local MySQL, local `CLIENT_URL=http://localhost:5173`, dev `JWT_SECRET`, and Cloudinary credentials. |
| `client/.env.example` & `server/.env.example` | Committed | Template docs only — never put real values here. |
