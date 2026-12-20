import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { clearAuthError, loginUser } from '../features/authSlice'

function getDefaultRoute(role) {
  if (role === 'admin') return '/admin/dashboard'
  if (role === 'seller') return '/seller/overview'
  return '/'
}

function canUseReturnPath(role, path) {
  if (typeof path !== 'string' || !path.startsWith('/')) return false
  if (role === 'buyer' && path.startsWith('/buyer/dashboard')) return false
  if (path.startsWith('/admin') && role !== 'admin') return false
  if (path.startsWith('/seller') && role !== 'seller') return false
  if (path.startsWith('/buyer') && role !== 'buyer') return false
  return true
}

function LoginPage() {
  const [formData, setFormData] = useState({ email: '', password: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState({})

  const dispatch = useDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  const { loading, error: serverError } = useSelector((state) => state.auth)

  useEffect(() => {
    dispatch(clearAuthError())
  }, [dispatch])

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }))
    if (serverError) dispatch(clearAuthError())
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const nextErrors = {}

    if (!formData.email.trim() || !formData.email.includes('@')) {
      nextErrors.email = 'Enter a valid email address.'
    }
    if (!formData.password) {
      nextErrors.password = 'Enter your password.'
    }

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    const result = await dispatch(
      loginUser({
        email: formData.email.trim(),
        password: formData.password,
      })
    )

    if (loginUser.fulfilled.match(result)) {
      const role = result.payload.user.role
      const from = location.state?.from
      const target = canUseReturnPath(role, from) ? from : getDefaultRoute(role)
      navigate(target, { replace: true })
    }
  }

  const inputClass = (hasError) =>
    `w-full bg-surface-container-lowest border rounded px-3 py-2.5 text-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-1 transition-colors ${
      hasError
        ? 'border-error focus:border-error focus:ring-error'
        : 'border-outline-variant focus:border-primary focus:ring-primary'
    }`

  return (
    <section className="min-h-[calc(100vh-120px)] bg-winbid-auth-gradient py-12 lg:py-16 px-4">
      <div className="max-w-md mx-auto bg-surface-container-lowest border border-outline-variant rounded-2xl shadow-(--shadow-elevated) p-8 flex flex-col gap-6">
        <div className="flex flex-col gap-1">
          <span className="font-label text-xs font-semibold text-primary uppercase tracking-wider">
            Welcome Back
          </span>
          <h1 className="font-headline text-2xl font-semibold tracking-tight text-on-surface">
            Sign in to WinBid
          </h1>
          <p className="text-xs text-on-surface-variant">
            Access your active bids, watchlist, and seller listings.
          </p>
        </div>

        {serverError && (
          <div
            role="alert"
            className="bg-error-container border border-error/30 text-on-error-container rounded p-3 text-xs flex items-start gap-2"
          >
            <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
              error
            </span>
            <span>{serverError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-gutter-md">
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-xs font-semibold text-on-surface">
              Email address
            </span>
            <input
              name="email"
              type="email"
              autoComplete="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="you@example.com"
              aria-invalid={Boolean(errors.email)}
              className={inputClass(Boolean(errors.email))}
            />
            {errors.email && (
              <span role="alert" className="text-xs text-error">
                {errors.email}
              </span>
            )}
          </label>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="login-password" className="font-label text-xs font-semibold text-on-surface">
              Password
            </label>
            <div className="relative flex items-center">
              <input
                id="login-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Enter your password"
                aria-invalid={Boolean(errors.password)}
                className={`${inputClass(Boolean(errors.password))} pr-11`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2 inline-flex items-center justify-center w-8 h-8 rounded text-on-surface-variant hover:text-on-surface cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  {showPassword ? 'visibility_off' : 'visibility'}
                </span>
              </button>
            </div>
            {errors.password && (
              <span role="alert" className="text-xs text-error">
                {errors.password}
              </span>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-primary text-on-primary py-2.5 rounded font-label text-sm font-semibold hover:bg-primary-container disabled:opacity-60 transition-colors cursor-pointer disabled:cursor-not-allowed"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p className="text-center text-xs text-on-surface-variant pt-gutter-sm border-t border-outline-variant">
          New to WinBid?{' '}
          <Link to="/register" className="font-semibold text-primary hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </section>
  )
}

export default LoginPage