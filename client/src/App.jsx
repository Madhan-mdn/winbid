import { BrowserRouter, Route, Routes } from 'react-router-dom'
import MarketplaceLayout from './layouts/MarketPlaceLayout'
import SellerLayout from './layouts/SellerLayout'
import PlaceholderPage from './pages/PlaceHolderPage'
import HomePage from './pages/HomePage'
import CreateAuctionPage from './pages/CreateAuctionPage'
import BrowseAuctionsPage from './pages/BrowseAuctionsPage'
import AuctionDetailPage from './pages/AuctionDetailPage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import BuyerDashboardPage from './pages/BuyerDashboardPage'
import SellerOverviewPage from './pages/SellerOverviewPage'
import AdminDashboardPage from './pages/AdminDashboardPage'
function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public & Buyer Routes */}
        <Route element={<MarketplaceLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/auctions" element={<BrowseAuctionsPage />} />
          <Route path="/auctions/:id" element={<AuctionDetailPage />} />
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
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/buyer/dashboard" element={<BuyerDashboardPage />} />
          <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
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
          <Route path="/seller/overview" element={<SellerOverviewPage />} />
          <Route path="/seller/create-auction" element={<CreateAuctionPage />} />
          <Route path="/seller/auctions" element={<SellerOverviewPage />} />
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