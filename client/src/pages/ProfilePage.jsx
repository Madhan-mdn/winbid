import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import {
  Activity,
  AlertCircle,
  Bookmark,
  Calendar,
  CheckCircle2,
  Eye,
  EyeOff,
  Gavel,
  LayoutDashboard,
  Lock,
  Mail,
  Package,
  Pencil,
  Phone,
  ShieldCheck,
  TrendingUp,
  Trophy,
  UserCircle2,
} from 'lucide-react'
import api from '../services/api'
import { fetchMyBids } from '../services/bidService'
import { fetchAuctions } from '../services/auctionService'
import { fetchMyWatchlist } from '../services/dashboardService'
import { updateProfile } from '../features/authSlice'
import { useToast } from '../context/ToastContext'
import StatusBadge from '../components/StatusBadge'
import StatCard from '../components/StatCard'
import { StaggerContainer, StaggerItem } from '../components/motion/MotionPrimitives'

function getInitials(name = '') {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || '')
      .join('') || 'WB'
  )
}

function formatDate(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })
}

const TABS = [
  { id: 'personal', label: 'Personal Information', icon: UserCircle2 },
  { id: 'account', label: 'Account Details', icon: ShieldCheck },
  { id: 'security', label: 'Security', icon: Lock },
  { id: 'activity', label: 'My Activity', icon: Activity },
]

function ProfilePage() {
  const user = useSelector((state) => state.auth.user)
  const dispatch = useDispatch()
  const { showToast } = useToast()

  const [activeTab, setActiveTab] = useState('personal')
  const [isEditing, setIsEditing] = useState(false)
  const [profileForm, setProfileForm] = useState({
    fullName: user?.fullName || '',
    phone: user?.phone || '',
  })
  const [profileError, setProfileError] = useState('')
  const [savingProfile, setSavingProfile] = useState(false)

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })
  const [showPasswords, setShowPasswords] = useState(false)
  const [passwordError, setPasswordError] = useState('')
  const [passwordSuccess, setPasswordSuccess] = useState('')
  const [savingPassword, setSavingPassword] = useState(false)

  const [activityStats, setActivityStats] = useState({
    bids: 0,
    watchlist: 0,
    won: 0,
    listings: 0,
  })

  useEffect(() => {
    if (!user) return undefined
    let isCurrent = true

    async function loadSummary() {
      try {
        const promises = [
          fetchMyBids(),
          fetchMyWatchlist(),
          fetchAuctions({ status: 'completed', limit: 50 }),
        ]
        if (user.role === 'seller' || user.role === 'admin') {
          promises.push(fetchAuctions({ sellerId: user.id, limit: 50 }))
        }

        const [bidsRes, watchRes, completedRes, sellerRes] = await Promise.all(promises)
        if (!isCurrent) return
        setActivityStats({
          bids: bidsRes.length,
          watchlist: watchRes.length,
          won: completedRes.auctions.filter((a) => a.winnerId === user.id).length,
          listings: sellerRes ? sellerRes.auctions.length : 0,
        })
      } catch {
        // leave default zeros on failure
      }
    }

    loadSummary()
    return () => {
      isCurrent = false
    }
  }, [user])

  if (!user) return null

  const startEditing = () => {
    setProfileForm({
      fullName: user.fullName || '',
      phone: user.phone || '',
    })
    setProfileError('')
    setIsEditing(true)
  }

  const cancelEditing = () => {
    setProfileError('')
    setIsEditing(false)
  }

  const handleSaveProfile = async (e) => {
    e.preventDefault()
    setProfileError('')

    const trimmedName = profileForm.fullName.trim()
    const trimmedPhone = profileForm.phone.trim()

    if (trimmedName.length < 2 || trimmedName.length > 100) {
      setProfileError('Full name must be between 2 and 100 characters.')
      return
    }
    if (trimmedPhone.length > 20) {
      setProfileError('Phone number must be 20 characters or fewer.')
      return
    }

    try {
      setSavingProfile(true)
      const result = await dispatch(
        updateProfile({ fullName: trimmedName, phone: trimmedPhone || null })
      )
      if (updateProfile.fulfilled.match(result)) {
        setIsEditing(false)
        showToast('Your profile has been updated.', 'success')
      } else {
        setProfileError(result.payload || 'Unable to update profile.')
      }
    } finally {
      setSavingProfile(false)
    }
  }

  const handleChangePassword = async (e) => {
    e.preventDefault()
    setPasswordError('')
    setPasswordSuccess('')

    if (!passwordForm.currentPassword || !passwordForm.newPassword) {
      setPasswordError('Please fill in both your current and new passwords.')
      return
    }
    if (passwordForm.newPassword.length < 8) {
      setPasswordError('New password must be at least 8 characters long.')
      return
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordError('New passwords do not match.')
      return
    }

    try {
      setSavingPassword(true)
      await api.patch('/auth/password', {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      })
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
      setPasswordSuccess('Password updated successfully.')
      showToast('Password changed successfully!', 'success')
    } catch (err) {
      setPasswordError(err.response?.data?.message || 'Unable to update password.')
    } finally {
      setSavingPassword(false)
    }
  }

  const isSeller = user.role === 'seller'
  const isAdmin = user.role === 'admin'

  const inputClass =
    'w-full bg-surface border border-outline-variant rounded-xl px-3.5 py-2.5 text-sm text-navy-deep focus:outline-none focus:border-primary focus:ring-2 focus:ring-accent/35'

  return (
    <div>
      {/* Navy-Blue Gradient Profile Header */}
      <section className="relative overflow-hidden bg-winbid-navy-gradient text-white border-b border-white/10">
        <div
          className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-accent/10 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-wrap items-center justify-between gap-6">
          <div className="flex items-center gap-5 min-w-0">
            <div className="w-20 h-20 rounded-full bg-accent text-navy-deep font-headline text-2xl font-extrabold flex items-center justify-center border-4 border-white/20 shadow-(--shadow-elevated) shrink-0">
              {getInitials(user.fullName)}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className="text-[11px] font-bold uppercase tracking-wider bg-accent text-navy-deep px-2.5 py-0.5 rounded-full">
                  {user.role}
                </span>
                <StatusBadge
                  status={user.isActive ? 'leading' : 'outbid'}
                  label={user.isActive ? 'Active Account' : 'Suspended'}
                />
              </div>
              <h1 className="font-headline text-2xl sm:text-3xl font-extrabold text-white truncate">
                {user.fullName}
              </h1>
              <p className="text-sm text-white/75 truncate mt-0.5">
                {user.email} · Member since {formatDate(user.createdAt)}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setActiveTab('personal')
              startEditing()
            }}
            className="inline-flex items-center gap-2 bg-accent text-navy-deep px-5 py-2.5 rounded-xl font-label text-sm font-bold hover:bg-accent-hover transition-colors cursor-pointer shrink-0"
          >
            <Pencil size={15} aria-hidden="true" />
            <span>Edit Profile</span>
          </button>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-8">
        {/* Role-Aware Quick Shortcuts */}
        <div className="flex flex-wrap items-center gap-3">
          <Link
            to="/buyer/dashboard?tab=history"
            className="inline-flex items-center gap-2 bg-surface-container-lowest border border-outline-variant rounded-xl px-4 py-2 text-xs font-bold text-navy-deep hover:border-accent hover:bg-accent-soft transition-colors shadow-(--shadow-card)"
          >
            <Gavel size={14} className="text-primary" aria-hidden="true" />
            <span>Bids</span>
          </Link>
          <Link
            to="/buyer/dashboard?tab=watchlist"
            className="inline-flex items-center gap-2 bg-surface-container-lowest border border-outline-variant rounded-xl px-4 py-2 text-xs font-bold text-navy-deep hover:border-accent hover:bg-accent-soft transition-colors shadow-(--shadow-card)"
          >
            <Bookmark size={14} className="text-primary" aria-hidden="true" />
            <span>Watchlist</span>
          </Link>
          <Link
            to="/buyer/dashboard?tab=won"
            className="inline-flex items-center gap-2 bg-surface-container-lowest border border-outline-variant rounded-xl px-4 py-2 text-xs font-bold text-navy-deep hover:border-accent hover:bg-accent-soft transition-colors shadow-(--shadow-card)"
          >
            <Trophy size={14} className="text-accent-hover" aria-hidden="true" />
            <span>Won Auctions</span>
          </Link>

          {(isSeller || isAdmin) && (
            <>
              <Link
                to="/seller/auctions"
                className="inline-flex items-center gap-2 bg-primary text-white rounded-xl px-4 py-2 text-xs font-bold hover:bg-navy-deep transition-colors shadow-(--shadow-card)"
              >
                <Package size={14} className="text-accent" aria-hidden="true" />
                <span>Auctions</span>
              </Link>
              <Link
                to="/seller/earnings"
                className="inline-flex items-center gap-2 bg-primary text-white rounded-xl px-4 py-2 text-xs font-bold hover:bg-navy-deep transition-colors shadow-(--shadow-card)"
              >
                <TrendingUp size={14} className="text-accent" aria-hidden="true" />
                <span>Sales &amp; Earnings</span>
              </Link>
              <Link
                to="/seller/overview"
                className="inline-flex items-center gap-2 bg-primary text-white rounded-xl px-4 py-2 text-xs font-bold hover:bg-navy-deep transition-colors shadow-(--shadow-card)"
              >
                <LayoutDashboard size={14} className="text-accent" aria-hidden="true" />
                <span>Seller Dashboard</span>
              </Link>
            </>
          )}

          {isAdmin && (
            <Link
              to="/admin/dashboard"
              className="inline-flex items-center gap-2 bg-accent text-navy-deep rounded-xl px-4 py-2 text-xs font-bold hover:bg-accent-hover transition-colors shadow-(--shadow-card)"
            >
              <ShieldCheck size={14} aria-hidden="true" />
              <span>Admin Console</span>
            </Link>
          )}
        </div>

        {/* Section Tabs */}
        <div
          role="tablist"
          aria-label="Profile sections"
          className="border-b border-outline-variant flex items-center gap-6 overflow-x-auto"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon
            const active = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 pb-3 border-b-2 font-headline text-sm font-bold whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'border-accent text-navy-deep'
                    : 'border-transparent text-on-surface-variant hover:text-primary'
                }`}
              >
                <Icon size={16} aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            )
          })}
        </div>

        {/* Tab Content */}
        {activeTab === 'personal' && (
          <section className="bg-surface-container-lowest border border-outline-variant rounded-2xl shadow-(--shadow-card) p-6 sm:p-8 max-w-2xl">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-outline-variant mb-6">
              <div>
                <h2 className="font-headline text-lg font-bold text-navy-deep">
                  Personal Information
                </h2>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  Keep your display name and contact details up to date.
                </p>
              </div>
              {!isEditing && (
                <button
                  type="button"
                  onClick={startEditing}
                  className="inline-flex items-center gap-1.5 bg-surface border border-outline-variant px-3.5 py-2 rounded-lg text-xs font-bold text-primary hover:border-accent hover:bg-accent-soft transition-colors cursor-pointer"
                >
                  <Pencil size={13} aria-hidden="true" />
                  <span>Edit</span>
                </button>
              )}
            </div>

            {profileError && (
              <div
                role="alert"
                className="mb-5 bg-error-container border border-error/30 text-on-error-container rounded-xl p-3 text-xs flex items-start gap-2"
              >
                <AlertCircle size={15} className="shrink-0 mt-0.5" aria-hidden="true" />
                <span>{profileError}</span>
              </div>
            )}

            {isEditing ? (
              <form onSubmit={handleSaveProfile} className="flex flex-col gap-5">
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-xs font-bold text-navy-deep">
                    Full Name
                  </span>
                  <input
                    type="text"
                    value={profileForm.fullName}
                    onChange={(e) =>
                      setProfileForm((prev) => ({ ...prev, fullName: e.target.value }))
                    }
                    className={inputClass}
                    required
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-xs font-bold text-navy-deep">
                    Phone Number
                  </span>
                  <input
                    type="tel"
                    placeholder="+91 98000 00000"
                    value={profileForm.phone}
                    onChange={(e) =>
                      setProfileForm((prev) => ({ ...prev, phone: e.target.value }))
                    }
                    className={inputClass}
                  />
                </label>

                <div className="flex items-center gap-3 pt-2">
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="bg-accent text-navy-deep px-5 py-2.5 rounded-xl font-label text-sm font-bold hover:bg-accent-hover disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    {savingProfile ? 'Saving...' : 'Save Changes'}
                  </button>
                  <button
                    type="button"
                    onClick={cancelEditing}
                    className="bg-surface border border-outline-variant text-on-surface px-5 py-2.5 rounded-xl font-label text-sm font-semibold hover:bg-surface-container-low transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <dt className="text-xs text-on-surface-variant flex items-center gap-1.5">
                    <UserCircle2 size={14} aria-hidden="true" />
                    Full Name
                  </dt>
                  <dd className="text-sm font-bold text-navy-deep mt-1">{user.fullName}</dd>
                </div>
                <div>
                  <dt className="text-xs text-on-surface-variant flex items-center gap-1.5">
                    <Mail size={14} aria-hidden="true" />
                    Email Address
                  </dt>
                  <dd className="text-sm font-bold text-navy-deep mt-1">{user.email}</dd>
                </div>
                <div>
                  <dt className="text-xs text-on-surface-variant flex items-center gap-1.5">
                    <Phone size={14} aria-hidden="true" />
                    Phone Number
                  </dt>
                  <dd className="text-sm font-bold text-navy-deep mt-1">
                    {user.phone || 'Not provided'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-on-surface-variant flex items-center gap-1.5">
                    <Calendar size={14} aria-hidden="true" />
                    Member Since
                  </dt>
                  <dd className="text-sm font-bold text-navy-deep mt-1">
                    {formatDate(user.createdAt)}
                  </dd>
                </div>
              </dl>
            )}
          </section>
        )}

        {activeTab === 'account' && (
          <section className="bg-surface-container-lowest border border-outline-variant rounded-2xl shadow-(--shadow-card) p-6 sm:p-8 max-w-2xl">
            <h2 className="font-headline text-lg font-bold text-navy-deep pb-4 border-b border-outline-variant mb-6">
              Account Details
            </h2>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <dt className="text-xs text-on-surface-variant">Account ID</dt>
                <dd className="font-numeric text-sm font-bold text-navy-deep mt-1">
                  #{user.id}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-on-surface-variant">Account Role</dt>
                <dd className="text-sm font-bold uppercase text-primary mt-1">
                  {user.role}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-on-surface-variant">Status</dt>
                <dd className="mt-1">
                  <StatusBadge
                    status={user.isActive ? 'leading' : 'outbid'}
                    label={user.isActive ? 'Active' : 'Suspended'}
                  />
                </dd>
              </div>
              <div>
                <dt className="text-xs text-on-surface-variant">Joined</dt>
                <dd className="text-sm font-bold text-navy-deep mt-1">
                  {formatDate(user.createdAt)}
                </dd>
              </div>
            </dl>
          </section>
        )}

        {activeTab === 'security' && (
          <section className="bg-surface-container-lowest border border-outline-variant rounded-2xl shadow-(--shadow-card) p-6 sm:p-8 max-w-xl">
            <div className="pb-4 border-b border-outline-variant mb-6">
              <h2 className="font-headline text-lg font-bold text-navy-deep">
                Change Password
              </h2>
              <p className="text-xs text-on-surface-variant mt-0.5">
                Choose a strong password of at least 8 characters.
              </p>
            </div>

            {passwordError && (
              <div
                role="alert"
                className="mb-4 bg-error-container border border-error/30 text-on-error-container rounded-xl p-3 text-xs flex items-start gap-2"
              >
                <AlertCircle size={15} className="shrink-0 mt-0.5" aria-hidden="true" />
                <span>{passwordError}</span>
              </div>
            )}

            {passwordSuccess && (
              <div
                role="status"
                className="mb-4 bg-success-container border border-success/30 text-on-success-container rounded-xl p-3 text-xs flex items-start gap-2"
              >
                <CheckCircle2 size={15} className="shrink-0 mt-0.5" aria-hidden="true" />
                <span>{passwordSuccess}</span>
              </div>
            )}

            <form onSubmit={handleChangePassword} className="flex flex-col gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-xs font-bold text-navy-deep">
                  Current Password
                </span>
                <div className="relative flex items-center">
                  <input
                    type={showPasswords ? 'text' : 'password'}
                    value={passwordForm.currentPassword}
                    onChange={(e) =>
                      setPasswordForm((prev) => ({
                        ...prev,
                        currentPassword: e.target.value,
                      }))
                    }
                    className={`${inputClass} pr-11`}
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasswords((prev) => !prev)}
                    aria-label={showPasswords ? 'Hide passwords' : 'Show passwords'}
                    className="absolute right-2.5 text-on-surface-variant hover:text-primary cursor-pointer"
                  >
                    {showPasswords ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-xs font-bold text-navy-deep">
                  New Password
                </span>
                <input
                  type={showPasswords ? 'text' : 'password'}
                  value={passwordForm.newPassword}
                  onChange={(e) =>
                    setPasswordForm((prev) => ({ ...prev, newPassword: e.target.value }))
                  }
                  className={inputClass}
                  autoComplete="new-password"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-xs font-bold text-navy-deep">
                  Confirm New Password
                </span>
                <input
                  type={showPasswords ? 'text' : 'password'}
                  value={passwordForm.confirmPassword}
                  onChange={(e) =>
                    setPasswordForm((prev) => ({
                      ...prev,
                      confirmPassword: e.target.value,
                    }))
                  }
                  className={inputClass}
                  autoComplete="new-password"
                />
              </label>

              <button
                type="submit"
                disabled={savingPassword}
                className="self-start mt-2 bg-primary text-white px-6 py-2.5 rounded-xl font-label text-sm font-bold hover:bg-navy-deep disabled:opacity-60 transition-colors cursor-pointer"
              >
                {savingPassword ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          </section>
        )}

        {activeTab === 'activity' && (
          <section className="flex flex-col gap-6">
            <StaggerContainer animateImmediately className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <StaggerItem><StatCard label="Total Bids Placed" value={activityStats.bids} tone="primary" hint="Across WinBid" /></StaggerItem>
              <StaggerItem><StatCard label="Watchlist Items" value={activityStats.watchlist} hint="Saved auctions" /></StaggerItem>
              <StaggerItem><StatCard label="Auctions Won" value={activityStats.won} tone="accent" hint="Completed wins" /></StaggerItem>
              <StaggerItem>
                {(isSeller || isAdmin) ? (
                  <StatCard label="Seller Listings" value={activityStats.listings} hint="Created auctions" />
                ) : (
                  <StatCard label="Account Role" value={user.role.toUpperCase()} hint="Marketplace access" />
                )}
              </StaggerItem>
            </StaggerContainer>

            <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl shadow-(--shadow-card) p-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="font-headline text-base font-bold text-navy-deep">
                  Want to inspect your full history?
                </h3>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  View live bid statuses, saved items, and won results inside your dashboard.
                </p>
              </div>
              <Link
                to="/buyer/dashboard?tab=history"
                className="bg-accent text-navy-deep px-5 py-2.5 rounded-xl font-label text-xs font-bold hover:bg-accent-hover transition-colors"
              >
                Open Full Activity
              </Link>
            </div>
          </section>
        )}
      </div>
    </div>
  )
}

export default ProfilePage
