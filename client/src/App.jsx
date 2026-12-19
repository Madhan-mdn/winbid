import { useEffect } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { fetchCurrentUser } from './features/authSlice'
import MarketplaceLayout from './layouts/MarketplaceLayout'
import SellerLayout from './layouts/SellerLayout'
import ProtectedRoute from './routes/ProtectedRoute'
import HomePage from './pages/HomePage'
import BrowseAuctionsPage from './pages/BrowseAuctionsPage'
import AuctionDetailPage from './pages/AuctionDetailPage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import CreateAuctionPage from './pages/CreateAuctionPage'
import BuyerDashboardPage from './pages/BuyerDashboardPage'
import SellerOverviewPage from './pages/SellerOverviewPage'
import AdminDashboardPage from './pages/AdminDashboardPage'
import PlaceholderPage from './pages/PlaceholderPage'
import LiveNotificationToast from './components/LiveNotificationToast'

function App() {
  const dispatch = useDispatch()
  const token = useSelector((state) => state.auth.token)

  useEffect(() => {
    if (token) {
      dispatch(fetchCurrentUser())
    }
  }, [dispatch, token])

  return (
    <BrowserRouter>
      <Routes>
        {/* Public & Protected Marketplace Routes */}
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

          {/* Any Logged-In User */}
          <Route element={<ProtectedRoute />}>
            <Route path="/buyer/dashboard" element={<BuyerDashboardPage />} />
          </Route>

          {/* Admin Only */}
          <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
            <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
          </Route>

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

        {/* Seller Workspace (Seller & Admin Only) */}
        <Route element={<ProtectedRoute allowedRoles={['seller', 'admin']} />}>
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
        </Route>
      </Routes>
      <LiveNotificationToast />
    </BrowserRouter>
  )
}

export default App