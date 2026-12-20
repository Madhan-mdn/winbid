# WinBid – Post-Deployment Live Verification Checklist

Run through these checks after completing both Railway and Vercel deployments.

---

## 1. Infrastructure & Health
- [ ] `https://<railway-domain>/api/health` returns `200 OK` with `"success": true` and UTC `serverTime`.
- [ ] Railway backend logs show:
  - `MySQL connection established successfully via Sequelize.`
  - `All Sequelize models synchronized with database.`
  - `Socket.IO real-time layer initialized.`
  - `Auction lifecycle scheduler started (15s interval).`
- [ ] Railway backend is running **`1`** replica (required for in-memory Socket.IO + scheduler).
- [ ] Railway MySQL port `3306` is **not** exposed publicly.
- [ ] No real secrets appear in GitHub repo history or Vercel build output.

## 2. Routing & Cross-Domain Connectivity
- [ ] Homepage (`https://<vercel-domain>/`) loads over HTTPS with zero mixed-content warnings.
- [ ] Hard-refreshing deep routes works without `404`:
  - [ ] `/auctions`
  - [ ] `/categories`
  - [ ] `/how-it-works`
  - [ ] `/login`
  - [ ] `/register`
  - [ ] `/auctions/<id>`
- [ ] Browser Network tab shows API requests hitting `https://<railway-domain>/api/...` (never `vercel.app/api` or `localhost:5000`).
- [ ] No CORS errors in DevTools Console.

## 3. Authentication & Role-Based Access
- [ ] Register a new **Buyer** account → receives JWT, stays logged in across page refresh.
- [ ] Register attempting `role: "admin"` via API → rejected with `400`.
- [ ] Login with wrong password → shows clean error (`401`) without clearing anything unexpected.
- [ ] **Buyer** login redirects to `/` (homepage); profile menu shows `My Profile`, `Dashboard`, `Bids`, `Watchlist`, `Logout`.
- [ ] **Seller** login redirects to `/seller/overview`.
- [ ] **Admin** login redirects to `/admin/dashboard`.
- [ ] Visiting `/admin/dashboard` as a buyer/seller is blocked.
- [ ] Visiting `/seller/overview` as a buyer is blocked.
- [ ] Protected API calls without a token return `401`.
- [ ] Protected API call with an expired/tampered token clears local session cleanly and returns to `/login`.

## 4. Seller & Cloudinary Image Uploads
- [ ] Create a new auction with **real JPG/PNG/WebP images** as a seller.
- [ ] Uploaded image URLs stored in MySQL begin with `https://res.cloudinary.com/...`.
- [ ] Images render cleanly on homepage, `/auctions`, and `/auctions/<id>` (including zoom magnifier).
- [ ] Uploading a file > 5 MB or wrong type (e.g., `.txt`/`.pdf`) is rejected cleanly (`400`).
- [ ] Editing a 0-bid auction works; editing pricing/schedule on a bid-having auction is rejected (`400`).

## 5. Bidding, Concurrency & Real-Time Socket.IO
- [ ] DevTools Network → WS shows Socket.IO connected to `wss://<railway-domain>/socket.io` (`101 Switching Protocols`).
- [ ] Open the same live auction in **two separate devices/browsers**:
  - [ ] Placing a bid in Browser A updates price, bid count, bid history, and flash highlight **live** in Browser B without refreshing.
  - [ ] Outbid user receives real-time notification in bell dropdown + toast.
  - [ ] Seller receives `new_bid` notification in real time.
- [ ] Seller cannot bid on their own auction (`403`).
- [ ] Bid lower than minimum increment is rejected (`409`).
- [ ] Huge out-of-range bid (e.g., `999999999999`) is rejected cleanly (`400`, not `500`).
- [ ] Rapid double-click on `Place Bid Now` submits only **one** bid.
- [ ] Refreshing the page preserves accurate server-synced countdown timer.
- [ ] Let a short test auction expire → verify backend scheduler closes it within ~15–20 seconds, picks the highest bidder as winner, emits `auction:ended`, and updates winner/seller dashboards & notifications.

## 6. Mobile & Responsive Sanity Check
- [ ] On a real phone (375–430px), verify Featured Lot image-first layout, single-card React Slick carousels, centered `/auctions` grid, centered `/auctions/<id>` sections, and mobile menu labels.
- [ ] Zero horizontal scrolling on `/`, `/auctions`, `/categories`, and `/auctions/<id>`.
