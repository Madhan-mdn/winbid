import { BrowserRouter, Route, Routes } from 'react-router-dom'
import MarketplaceLayout from './layouts/MarketPlaceLayout'
import SellerLayout from './layouts/SellerLayout'
import PlaceholderPage from './pages/PlaceHolderPage'
import HomePage from './pages/HomePage'
import CreateAuctionPage from './pages/CreateAuctionPage'
function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public & Buyer Routes */}
        <Route element={<MarketplaceLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route
            path="/auctions"
            element={
              <PlaceholderPage
                title="Browse Auctions"
                description="Searchable and filterable catalog of live, upcoming, and completed WinBid auctions."
              />
            }
          />
          <Route
            path="/auctions/:id"
            element={
              <PlaceholderPage
                title="Auction Details"
                description="Product image gallery, live highest bid, synchronized countdown timer, bid form, and real-time bid history."
              />
            }
          />
          <Route
            path="/categories"
            element={
              <PlaceholderPage
                title="Categories Directory"
                description="Explore WinBid departments across hardware, watches, cameras, footwear, cycling, and vinyl."
              />
            }
          />
          <Route
            path="/how-it-works"
            element={
              <PlaceholderPage
                title="How WinBid Works"
                description="Transparent bidding rules, minimum increments, real-time updates, and auction closing process."
              />
            }
          />
          <Route
            path="/login"
            element={
              <PlaceholderPage
                title="Login"
                description="Sign in to place bids, manage watchlists, or create auctions."
              />
            }
          />
          <Route
            path="/register"
            element={
              <PlaceholderPage
                title="Create an Account"
                description="Register as a Buyer or Seller to start participating in real-time WinBid auctions."
              />
            }
          />
          <Route
            path="/buyer/dashboard"
            element={
              <PlaceholderPage
                title="Buyer Dashboard"
                description="Track your active bids, outbid alerts, watched lots, and won auctions."
                backTo="/seller/overview"
                backLabel="Go to Seller Dashboard"
              />
            }
          />
          <Route
            path="/admin/dashboard"
            element={
              <PlaceholderPage
                title="Admin Dashboard"
                description="Platform overview metrics, user management, and auction moderation tools."
              />
            }
          />
          <Route
            path="*"
            element={
              <PlaceholderPage
                badge="404 Not Found"
                title="Page not found"
                description="The route you requested does not exist on WinBid."
              />
            }
          />
        </Route>

        {/* Seller Workspace Routes (Horizontal Seller Navbar + Breadcrumb Strip Below) */}
        <Route element={<SellerLayout />}>
          <Route
            path="/seller/overview"
            element={
              <PlaceholderPage
                badge="Seller Workspace"
                title="Seller Overview"
                description="Monitor live auctions, total bids, reserve progress, and completed sales."
                backTo="/seller/create-auction"
                backLabel="Create Auction"
              />
            }
          />
          <Route path="/seller/create-auction" element={<CreateAuctionPage />} />
          <Route
            path="/seller/auctions"
            element={
              <PlaceholderPage
                badge="Seller Workspace"
                title="My Auctions"
                description="View and manage all active, upcoming, completed, and cancelled listings."
                backTo="/seller/create-auction"
                backLabel="Create Auction"
              />
            }
          />
          <Route
            path="/seller/earnings"
            element={
              <PlaceholderPage
                badge="Seller Workspace"
                title="Sales & Earnings"
                description="Track auction winners, final sale prices, and settled payouts."
                backTo="/seller/overview"
                backLabel="Back to Seller Overview"
              />
            }
          />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App