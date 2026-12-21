import { useEffect } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { MotionConfig } from 'motion/react'
import { fetchCurrentUser, logout } from './features/authSlice'
import { disconnectSocket } from './services/socket'
import ScrollToTop from './components/motion/ScrollToTop'
import MarketplaceLayout from './layouts/MarketplaceLayout'
import SellerLayout from './layouts/SellerLayout'
import ProtectedRoute from './routes/ProtectedRoute'
import HomePage from './pages/HomePage'
import BrowseAuctionsPage from './pages/BrowseAuctionsPage'
import AuctionDetailPage from './pages/AuctionDetailPage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import CreateAuctionPage from './pages/CreateAuctionPage'
import EditAuctionPage from './pages/EditAuctionPage'
import SellerEarningsPage from './pages/SellerEarningsPage'
import CategoriesPage from './pages/CategoriesPage'
import HowItWorksPage from './pages/HowItWorksPage'
import BuyerDashboardPage from './pages/BuyerDashboardPage'
import SellerOverviewPage from './pages/SellerOverviewPage'
import SellerAuctionsPage from './pages/SellerAuctionsPage'
import AdminDashboardPage from './pages/AdminDashboardPage'
import ProfilePage from './pages/ProfilePage'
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

  useEffect(() => {
    const handleUnauthorized = () => {
      disconnectSocket()
      dispatch(logout())
    }
    window.addEventListener('winbid:unauthorized', handleUnauthorized)
    return () => window.removeEventListener('winbid:unauthorized', handleUnauthorized)
  }, [dispatch])

  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <ScrollToTop />
        <Routes>
        {/* Public & Protected Marketplace Routes */}
        <Route element={<MarketplaceLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/auctions" element={<BrowseAuctionsPage />} />
          <Route path="/auctions/:id" element={<AuctionDetailPage />} />
          <Route path="/categories" element={<CategoriesPage />} />
          <Route path="/how-it-works" element={<HowItWorksPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Any Logged-In User */}
          <Route element={<ProtectedRoute />}>
            <Route path="/profile" element={<ProfilePage />} />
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
            <Route path="/seller/auctions" element={<SellerAuctionsPage />} />
            <Route path="/seller/auctions/:id/edit" element={<EditAuctionPage />} />
            <Route path="/seller/earnings" element={<SellerEarningsPage />} />
          </Route>
        </Route>
        </Routes>
        <LiveNotificationToast />
      </BrowserRouter>
    </MotionConfig>
  )
}

export default App