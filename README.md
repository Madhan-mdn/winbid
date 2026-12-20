# WinBid — Real-Time Online Auction Platform

WinBid is a full-stack real-time online auction platform built with React, Vite, Redux Toolkit, Tailwind CSS v4, Node.js, Express 5, Sequelize, MySQL, Socket.IO, and Cloudinary.

> **Status**: Local development complete and verified. Deployment (Phase 11) is intentionally postponed until explicitly scheduled.

## Features

- **Role-Based Access (`buyer`, `seller`, `admin`)**
  - JWT authentication with `bcrypt` password hashing and `isActive` suspension enforcement.
  - Public registration restricted to `buyer` and `seller` roles.
  - Sellers may bid on *other* sellers' auctions, never on their own.
- **Auction Management**
  - Create auctions with up to 5 Cloudinary-hosted images (JPG/PNG/WebP, 5 MB max each).
  - Browse, search, filter by category/status, sort, and paginate listings.
  - Live category directory (`GET /api/auctions/categories`) backed by SQL aggregation.
  - Edit listings (`PATCH /api/auctions/:id`) with automatic locking of pricing and schedule after the first bid.
  - Cancel 0-bid listings as a seller (admins may remove non-completed listings).
- **Transactional Bidding System**
  - Validates minimum starting price (₹500), minimum bid increment (₹100+), ownership, and auction status/expiry.
  - Protects against race conditions using MySQL transactions with row-level locking (`SELECT ... FOR UPDATE`).
- **Real-Time Updates & Automatic Closing**
  - Socket.IO rooms (`auction_<id>` public rooms and `user_<id>` private rooms) push `bid:new`, `auction:ended`, and `notification:new` events.
  - Server-side clock sync (`serverTime`) keeps browser countdowns accurate.
  - Backend scheduler (`server/services/auctionScheduler.js`, every 15 seconds) activates upcoming auctions, closes expired auctions, determines winners (or handles 0-bid completion), and generates notifications.
- **Dashboards**
  - **Buyer Dashboard**: Active bids (leading/outbid), complete Bidding History tab, Watchlist, Won Auctions, and live Notifications.
  - **Seller Workspace**: Horizontal navbar with Seller Overview / My Auctions (Edit, Cancel, Winner display), Create Auction, Edit Auction, and Sales & Earnings (completed sales, incoming bids, seller notifications).
  - **Admin Dashboard**: Platform KPIs, user suspension/reactivation, and auction moderation.
- **Security Hardening**
  - `helmet` headers, `express-rate-limit` on `/api/auth`, `express.json({ limit: '1mb' })`, CORS origin scoping, centralized error handling, and `passwordHash` excluded via Sequelize `defaultScope`.

## Tech Stack

- **Frontend (`client/`)**: React 19, Vite 8, JavaScript (ESM), React Router DOM 7, Redux Toolkit, Axios, `socket.io-client`, Tailwind CSS v4.
- **Backend (`server/`)**: Node.js 22, Express 5, JavaScript (ESM), Sequelize 6, `mysql2`, Socket.IO 4, `bcrypt`, `jsonwebtoken`, `multer`, `cloudinary`, `helmet`, `express-rate-limit`, `dotenv`, `cors`, `nodemon`.
- **Database**: MySQL (`winbid_db`) with 6 tables.

## Project Structure

```text
WinBid/
├── client/
│   ├── src/
│   │   ├── components/    # Reusable UI (Navbar, SellerNavbar, AccountMenu, AuctionCard, CountdownTimer, etc.)
│   │   ├── features/      # Redux Toolkit store & authSlice
│   │   ├── layouts/       # MarketplaceLayout & SellerLayout
│   │   ├── pages/         # Home, Browse, Detail, Categories, HowItWorks, Auth, Buyer, Seller, Admin
│   │   ├── routes/        # ProtectedRoute
│   │   ├── services/      # Axios API clients & Socket.IO singleton
│   │   └── utils/         # categories, formatCurrency, serverClock
│   └── .env.example
├── server/
│   ├── config/            # database.js & cloudinary.js
│   ├── controllers/       # REST route handlers
│   ├── middleware/        # auth.js, upload.js, errorHandler.js
│   ├── models/            # 6 Sequelize models + index.js associations
│   ├── routes/            # Express route modules
│   ├── services/          # bidService.js, auctionScheduler.js, cloudinaryService.js
│   ├── sockets/           # socket.js room & event emitters
│   ├── tests/             # integration.test.js
│   ├── utils/             # AppError.js, jwt.js
│   ├── app.js
│   ├── server.js
│   └── .env.example
└── README.md
```

## Database Schema (`winbid_db`)

| Table | Purpose | Key Relationships & Constraints |
| --- | --- | --- |
| `users` | Accounts for buyers, sellers, and admins | Unique `email`; `role` ENUM; `is_active`; `password_hash` excluded by default |
| `auctions` | Auction listings and lifecycle state | FK `seller_id` (`RESTRICT`), FK `winner_id` (`SET NULL`); `DECIMAL(12,2)` prices |
| `auction_images` | Cloudinary image metadata per listing | FK `auction_id` (`CASCADE`); `display_order`, `is_primary` |
| `bids` | Complete immutable bid history | FK `auction_id` (`RESTRICT`), FK `bidder_id` (`RESTRICT`); `DATE(3)` timestamps |
| `watchlists` | Saved auctions per user | M:N join on `(user_id, auction_id)` with `CASCADE` deletes |
| `notifications` | Persistent user alerts | FK `user_id` (`CASCADE`), FK `auction_id` (`SET NULL`); `is_read` |

## Socket.IO Events

| Event | Direction | Room / Audience | Payload Summary |
| --- | --- | --- | --- |
| `join:auction` | Client → Server | — | `auctionId` (joins `auction_<id>`) |
| `leave:auction` | Client → Server | — | `auctionId` (leaves `auction_<id>`) |
| `bid:new` | Server → Client | `auction_<id>` | `{ auction, bid }` |
| `auction:ended` | Server → Client | `auction_<id>` | `{ auctionId, status, winner, finalBid }` |
| `notification:new` | Server → Client | `user_<id>` | Notification record (`new_bid`, `outbid`, `auction_won`, `auction_ended`, `system`) |

## REST API Endpoints

| Method | Path | Auth / Role | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Health check + UTC `serverTime` |
| `POST` | `/api/auth/register` | Public (rate-limited) | Register `buyer` or `seller` |
| `POST` | `/api/auth/login` | Public (rate-limited) | Authenticate and receive JWT |
| `GET` | `/api/auth/me` | Authenticated | Fetch current user profile |
| `GET` | `/api/auctions/categories` | Public | Aggregated lot counts and price bounds per category |
| `GET` | `/api/auctions` | Public | List/search/filter/sort/paginate auctions |
| `GET` | `/api/auctions/:id` | Public | Auction details, images, seller, winner, bid history |
| `POST` | `/api/auctions` | `seller`, `admin` | Create auction (`multipart/form-data`, up to 5 images) |
| `PATCH` | `/api/auctions/:id` | Owner `seller` or `admin` | Update listing (pricing/schedule locked after first bid) |
| `DELETE` | `/api/auctions/:id` | Owner `seller` or `admin` | Cancel listing (0 bids for seller; non-completed for admin) |
| `POST` | `/api/bids` | Authenticated | Place bid inside MySQL `SELECT ... FOR UPDATE` transaction |
| `GET` | `/api/bids/my` | Authenticated | Buyer's full bid history |
| `GET` | `/api/bids/seller` | `seller`, `admin` | Latest 50 bids on the seller's listings |
| `GET` | `/api/bids/auction/:auctionId` | Public | Bid history for an auction |
| `GET` | `/api/watchlists` | Authenticated | Current user's watchlist |
| `POST` | `/api/watchlists/:auctionId` | Authenticated | Add auction to watchlist |
| `DELETE` | `/api/watchlists/:auctionId` | Authenticated | Remove auction from watchlist |
| `GET` | `/api/notifications` | Authenticated | Current user's notifications |
| `PATCH` | `/api/notifications/read-all` | Authenticated | Mark all notifications read |
| `PATCH` | `/api/notifications/:id/read` | Authenticated | Mark single notification read |
| `GET` | `/api/admin/stats` | `admin` | Platform user and auction totals |
| `GET` | `/api/admin/users` | `admin` | List all users (without password hashes) |
| `PATCH` | `/api/admin/users/:id/status` | `admin` | Toggle user `isActive` (blocks self-suspension) |
| `GET` | `/api/admin/auctions` | `admin` | List all auctions including winner info |
| `DELETE` | `/api/admin/auctions/:id` | `admin` | Remove non-completed auction and notify seller |

## Environment Variables

Copy `.env.example` to `.env` in each folder and fill in local values (never commit `.env`):

### `server/.env`
- `PORT` (default `5000`)
- `NODE_ENV` (`development`)
- `CLIENT_URL` (`http://localhost:5173`)
- `DB_HOST`, `DB_PORT`, `DB_NAME` (`winbid_db`), `DB_USER`, `DB_PASSWORD`
- `JWT_SECRET`, `JWT_EXPIRES_IN` (e.g. `7d`)
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`

### `client/.env`
- `VITE_API_URL` (`http://localhost:5000/api`)

## Running Locally

Ensure local MySQL is running with database `winbid_db` created and both `.env` files configured.

**1. Start the backend API & Socket.IO server:**
```bash
cd server
npm install
npm run dev
```
Server runs at `http://localhost:5000`.

**2. Start the frontend dev server (in a second terminal):**
```bash
cd client
npm install
npm run dev
```
App runs at `http://localhost:5173`.

## Verification Commands

With the backend running locally on port `5000`:

```bash
# Backend end-to-end integration tests (auth, RBAC, CRUD, Cloudinary, concurrency, Socket.IO, scheduler)
# Automatically cleans up temporary test DB rows and Cloudinary assets
cd server
npm run test:integration

# Frontend lint & production build verification
cd ../client
npm run lint
npm run build
```

## Current Scope Notes

- Payment checkout, escrow, invoicing, and shipping tracking are intentionally out of scope for this release.
- Deployment to external hosts (Phase 11) is postponed and not configured in this repository.
