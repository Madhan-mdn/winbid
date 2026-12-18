import { Link, Navigate, Outlet, useLocation } from 'react-router-dom'
import { useSelector } from 'react-redux'

function ProtectedRoute({ allowedRoles = null }) {
  const { user, initializing } = useSelector((state) => state.auth)
  const location = useLocation()

  if (initializing) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-gutter-lg">
        <p className="font-mono text-xs text-on-surface-variant">
          Checking your session...
        </p>
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <section className="max-w-lg mx-auto px-gutter-md py-section-sm">
        <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-xl text-center flex flex-col items-center gap-3">
          <span className="material-symbols-outlined text-error text-[36px]" aria-hidden="true">
            lock
          </span>
          <h1 className="font-headline text-2xl font-semibold text-on-surface">
            Access denied
          </h1>
          <p className="text-xs text-on-surface-variant">
            Your account role (<span className="font-semibold uppercase">{user.role}</span>) does not have permission to view this page.
          </p>
          <Link
            to="/"
            className="bg-primary text-on-primary px-gutter-md py-2 rounded font-label text-xs font-semibold hover:bg-primary-container transition-colors"
          >
            Back to Home
          </Link>
        </div>
      </section>
    )
  }

  return <Outlet />
}

export default ProtectedRoute