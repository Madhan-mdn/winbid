import { useEffect, useRef, useState } from 'react'
import { useSelector } from 'react-redux'
import PageHeaderBanner from '../components/PageHeaderBanner'
import StatCard from '../components/StatCard'
import StatusBadge from '../components/StatusBadge'
import { StaggerContainer, StaggerItem } from '../components/motion/MotionPrimitives'
import { connectSocket } from '../services/socket'
import {
  cancelAdminAuction,
  fetchAdminAuctions,
  fetchAdminStats,
  fetchAdminUsers,
  toggleAdminUserStatus,
} from '../services/dashboardService'
import { formatINR } from '../utils/formatCurrency'

function AdminDashboardPage() {
  const token = useSelector((state) => state.auth.token)
  const [activeTab, setActiveTab] = useState('users')
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalAuctions: 0,
    activeAuctions: 0,
    completedAuctions: 0,
  })
  const [users, setUsers] = useState([])
  const [auctions, setAuctions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const hasConnectedOnceRef = useRef(false)

  useEffect(() => {
    let isCurrent = true

    async function loadAdmin() {
      try {
        setLoading(true)
        setError('')
        const [statsData, usersData, auctionsData] = await Promise.all([
          fetchAdminStats(),
          fetchAdminUsers(),
          fetchAdminAuctions(),
        ])
        if (!isCurrent) return
        setStats(statsData)
        setUsers(usersData)
        setAuctions(auctionsData)
      } catch (err) {
        if (isCurrent) {
          setError(err.response?.data?.message || 'Unable to load admin console.')
        }
      } finally {
        if (isCurrent) setLoading(false)
      }
    }

    loadAdmin()
    return () => {
      isCurrent = false
    }
  }, [])

  // Real-time Socket.IO subscription for newly created / ended auctions
  useEffect(() => {
    if (!token) return undefined
    let isMounted = true
    const socket = connectSocket(token)

    const syncInBackground = async () => {
      try {
        const [statsData, usersData, auctionsData] = await Promise.all([
          fetchAdminStats(),
          fetchAdminUsers(),
          fetchAdminAuctions(),
        ])
        if (!isMounted) return
        setStats(statsData)
        setUsers(usersData)
        setAuctions(auctionsData)
      } catch {
        // Keep current visible dashboard data if silent resync fails
      }
    }

    const handleConnect = () => {
      if (hasConnectedOnceRef.current) {
        syncInBackground()
      }
      hasConnectedOnceRef.current = true
    }

    const handleAuctionCreated = (newAuction) => {
      if (!newAuction?.id) return

      setAuctions((prev) => {
        if (prev.some((item) => item.id === newAuction.id)) {
          return prev
        }
        setStats((prevStats) => ({
          ...prevStats,
          totalAuctions: prevStats.totalAuctions + 1,
          activeAuctions:
            newAuction.status === 'active'
              ? prevStats.activeAuctions + 1
              : prevStats.activeAuctions,
        }))
        return [newAuction, ...prev]
      })
    }

    const handleAuctionEnded = (payload) => {
      if (!payload?.auctionId) return

      setAuctions((prev) => {
        const target = prev.find((item) => item.id === payload.auctionId)
        if (!target || target.status === payload.status) return prev

        setStats((prevStats) => ({
          ...prevStats,
          activeAuctions:
            target.status === 'active'
              ? Math.max(0, prevStats.activeAuctions - 1)
              : prevStats.activeAuctions,
          completedAuctions:
            payload.status === 'completed'
              ? prevStats.completedAuctions + 1
              : prevStats.completedAuctions,
        }))

        return prev.map((item) =>
          item.id === payload.auctionId
            ? {
                ...item,
                status: payload.status || item.status,
                winner: payload.winner ?? item.winner,
                currentHighestBid:
                  payload.finalBid !== null && payload.finalBid !== undefined
                    ? Number(payload.finalBid)
                    : item.currentHighestBid,
              }
            : item
        )
      })
    }

    if (socket.connected) {
      handleConnect()
    }
    socket.on('connect', handleConnect)
    socket.on('auction:created', handleAuctionCreated)
    socket.on('auction:ended', handleAuctionEnded)

    return () => {
      isMounted = false
      socket.off('connect', handleConnect)
      socket.off('auction:created', handleAuctionCreated)
      socket.off('auction:ended', handleAuctionEnded)
    }
  }, [token])

  const handleToggleUser = async (userId) => {
    try {
      setError('')
      const updated = await toggleAdminUserStatus(userId)
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)))
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update user status.')
    }
  }

  const handleCancelAuction = async (auctionId) => {
    const target = auctions.find((a) => a.id === auctionId)
    try {
      setError('')
      const updated = await cancelAdminAuction(auctionId)
      setAuctions((prev) =>
        prev.map((a) => (a.id === updated.id ? { ...a, status: updated.status } : a))
      )
      if (target?.status === 'active') {
        setStats((prev) => ({
          ...prev,
          activeAuctions: Math.max(0, prev.activeAuctions - 1),
        }))
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to cancel auction.')
    }
  }

  return (
    <div>
      <PageHeaderBanner
        eyebrow="Platform Administration"
        title="Admin Dashboard"
        description="Monitor platform activity, manage user access, and moderate auction listings."
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-8">

      {error && (
        <div role="alert" className="bg-error-container border border-error/30 text-on-error-container rounded-md p-gutter-md text-xs">
          {error}
        </div>
      )}

      <StaggerContainer animateImmediately className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md">
        <StaggerItem>
          <StatCard label="Total Users" value={stats.totalUsers} hint="Registered accounts" />
        </StaggerItem>
        <StaggerItem>
          <StatCard label="Total Auctions" value={stats.totalAuctions} hint="All listings" />
        </StaggerItem>
        <StaggerItem>
          <StatCard label="Active Auctions" value={stats.activeAuctions} tone="primary" hint="Currently live" />
        </StaggerItem>
        <StaggerItem>
          <StatCard label="Completed Auctions" value={stats.completedAuctions} hint="Closed lots" />
        </StaggerItem>
      </StaggerContainer>

      {loading ? (
        <div className="py-section-sm text-center font-mono text-xs text-on-surface-variant">
          Loading admin data...
        </div>
      ) : (
        <div className="flex flex-col gap-gutter-lg">
          <div role="tablist" aria-label="Admin sections" className="border-b border-outline-variant flex gap-gutter-lg">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'users'}
              onClick={() => setActiveTab('users')}
              className={`pb-3 border-b-2 font-label text-sm font-semibold cursor-pointer ${
                activeTab === 'users'
                  ? 'border-primary text-primary'
                  : 'border-transparent text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Users ({users.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'auctions'}
              onClick={() => setActiveTab('auctions')}
              className={`pb-3 border-b-2 font-label text-sm font-semibold cursor-pointer ${
                activeTab === 'auctions'
                  ? 'border-primary text-primary'
                  : 'border-transparent text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Auctions ({auctions.length})
            </button>
          </div>

          {activeTab === 'users' && (
            <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl shadow-(--shadow-card) overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[600px]">
                <thead>
                  <tr className="bg-surface-container-low border-b border-outline-variant">
                    <th className="py-3 px-gutter-md font-label text-xs font-semibold text-on-surface-variant">User</th>
                    <th className="py-3 px-gutter-md font-label text-xs font-semibold text-on-surface-variant">Role</th>
                    <th className="py-3 px-gutter-md font-label text-xs font-semibold text-on-surface-variant">Status</th>
                    <th className="py-3 px-gutter-md font-label text-xs font-semibold text-on-surface-variant text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant">
                  {users.map((user) => (
                    <tr key={user.id}>
                      <td className="py-3.5 px-gutter-md">
                        <p className="font-title text-sm font-semibold text-on-surface">{user.fullName}</p>
                        <p className="text-xs text-on-surface-variant">{user.email}</p>
                      </td>
                      <td className="py-3.5 px-gutter-md text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
                        {user.role}
                      </td>
                      <td className="py-3.5 px-gutter-md">
                        <StatusBadge
                          status={user.isActive ? 'leading' : 'outbid'}
                          label={user.isActive ? 'Active' : 'Suspended'}
                        />
                      </td>
                      <td className="py-3.5 px-gutter-md text-right">
                        <button
                          type="button"
                          onClick={() => handleToggleUser(user.id)}
                          className="border border-outline-variant px-3 py-1.5 rounded font-label text-xs font-semibold text-on-surface hover:border-primary cursor-pointer"
                        >
                          {user.isActive ? 'Suspend' : 'Reactivate'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'auctions' && (
            <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl shadow-(--shadow-card) overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[640px]">
                <thead>
                  <tr className="bg-surface-container-low border-b border-outline-variant">
                    <th className="py-3 px-gutter-md font-label text-xs font-semibold text-on-surface-variant">Auction</th>
                    <th className="py-3 px-gutter-md font-label text-xs font-semibold text-on-surface-variant">Status</th>
                    <th className="py-3 px-gutter-md font-label text-xs font-semibold text-on-surface-variant">Price</th>
                    <th className="py-3 px-gutter-md font-label text-xs font-semibold text-on-surface-variant text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant">
                  {auctions.map((auction) => (
                    <tr key={auction.id}>
                      <td className="py-3.5 px-gutter-md">
                        <div className="flex items-center gap-3">
                          {auction.images?.[0]?.imageUrl && (
                            <img
                              src={auction.images[0].imageUrl}
                              alt=""
                              className="w-11 h-11 rounded-lg object-cover border border-outline-variant shrink-0"
                            />
                          )}
                          <div>
                            <p className="font-headline text-sm font-bold text-navy-deep">{auction.title}</p>
                            <p className="text-xs text-on-surface-variant">
                              {auction.category} · {auction.seller?.fullName}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-gutter-md">
                        <StatusBadge status={auction.status} />
                      </td>
                      <td className="py-3.5 px-gutter-md font-mono text-xs font-medium text-on-surface tabular-nums">
                        {formatINR(auction.currentHighestBid ?? auction.startingPrice)}
                      </td>
                      <td className="py-3.5 px-gutter-md text-right">
                        {auction.status === 'active' || auction.status === 'upcoming' ? (
                          <button
                            type="button"
                            onClick={() => handleCancelAuction(auction.id)}
                            className="border border-error/40 text-error px-3 py-1.5 rounded font-label text-xs font-semibold hover:bg-error-container transition-colors cursor-pointer"
                          >
                            Cancel Listing
                          </button>
                        ) : (
                          <span className="text-xs text-on-surface-variant">
                            {auction.status === 'completed'
                              ? auction.winner
                                ? `Won by ${auction.winner.fullName}`
                                : 'Ended (no bids)'
                              : 'Removed'}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
      </div>
    </div>
  )
}

export default AdminDashboardPage