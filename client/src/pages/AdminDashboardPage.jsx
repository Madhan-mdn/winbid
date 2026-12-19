import { useEffect, useState } from 'react'
import StatCard from '../components/StatCard'
import StatusBadge from '../components/StatusBadge'
import {
  cancelAdminAuction,
  fetchAdminAuctions,
  fetchAdminStats,
  fetchAdminUsers,
  toggleAdminUserStatus,
} from '../services/dashboardService'
import { formatINR } from '../utils/formatCurrency'

function AdminDashboardPage() {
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
    try {
      setError('')
      const updated = await cancelAdminAuction(auctionId)
      setAuctions((prev) =>
        prev.map((a) => (a.id === updated.id ? { ...a, status: updated.status } : a))
      )
      setStats((prev) => ({
        ...prev,
        activeAuctions: Math.max(0, prev.activeAuctions - 1),
      }))
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to cancel auction.')
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-gutter-md lg:px-gutter-lg py-gutter-xl flex flex-col gap-gutter-xl">
      <div>
        <span className="block font-label text-xs font-semibold text-primary uppercase tracking-wider mb-1">
          Platform Administration
        </span>
        <h1 className="font-headline text-3xl lg:text-[40px] lg:leading-[46px] font-semibold tracking-tight text-on-surface">
          Admin Dashboard
        </h1>
        <p className="text-sm text-on-surface-variant mt-1">
          Monitor platform activity, manage user access, and moderate auction listings.
        </p>
      </div>

      {error && (
        <div role="alert" className="bg-error-container border border-error/30 text-on-error-container rounded-md p-gutter-md text-xs">
          {error}
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md">
        <StatCard label="Total Users" value={stats.totalUsers} hint="Registered accounts" />
        <StatCard label="Total Auctions" value={stats.totalAuctions} hint="All listings" />
        <StatCard label="Active Auctions" value={stats.activeAuctions} tone="primary" hint="Currently live" />
        <StatCard label="Completed Auctions" value={stats.completedAuctions} hint="Closed lots" />
      </div>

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
            <div className="bg-surface-container-lowest border border-outline-variant rounded-md overflow-x-auto">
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
            <div className="bg-surface-container-lowest border border-outline-variant rounded-md overflow-x-auto">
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
                        <p className="font-title text-sm font-semibold text-on-surface">{auction.title}</p>
                        <p className="text-xs text-on-surface-variant">
                          {auction.category} · {auction.seller?.fullName}
                        </p>
                      </td>
                      <td className="py-3.5 px-gutter-md">
                        <StatusBadge status={auction.status} />
                      </td>
                      <td className="py-3.5 px-gutter-md font-mono text-xs font-medium text-on-surface tabular-nums">
                        {formatINR(auction.currentHighestBid ?? auction.startingPrice)}
                      </td>
                      <td className="py-3.5 px-gutter-md text-right">
                        {auction.status !== 'cancelled' ? (
                          <button
                            type="button"
                            onClick={() => handleCancelAuction(auction.id)}
                            className="border border-error/40 text-error px-3 py-1.5 rounded font-label text-xs font-semibold hover:bg-error-container transition-colors cursor-pointer"
                          >
                            Cancel Listing
                          </button>
                        ) : (
                          <span className="text-xs text-on-surface-variant">Removed</span>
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
  )
}

export default AdminDashboardPage