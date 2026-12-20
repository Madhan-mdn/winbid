import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { clearAuthError, registerUser } from '../features/authSlice'

const ROLE_OPTIONS = [
  {
    value: 'buyer',
    title: 'Buyer',
    description: 'Browse, watch, and bid on live auctions',
    icon: 'gavel',
  },
  {
    value: 'seller',
    title: 'Seller',
    description: 'List items for auction and also bid on others',
    icon: 'storefront',
  },
]

function RegisterPage() {
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    role: 'buyer',
  })
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState({})

  const dispatch = useDispatch()
  const navigate = useNavigate()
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

    if (formData.fullName.trim().length < 2) {
      nextErrors.fullName = 'Enter your full name.'
    }
    if (!formData.email.trim() || !formData.email.includes('@')) {
      nextErrors.email = 'Enter a valid email address.'
    }
    if (formData.password.length < 8) {
      nextErrors.password = 'Password must be at least 8 characters.'
    }

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    const result = await dispatch(
      registerUser({
        fullName: formData.fullName.trim(),
        email: formData.email.trim(),
        password: formData.password,
        role: formData.role,
      })
    )

    if (registerUser.fulfilled.match(result)) {
      const target =
        result.payload.user.role === 'seller' ? '/seller/overview' : '/buyer/dashboard'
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
      <div className="max-w-lg mx-auto bg-surface-container-lowest border border-outline-variant rounded-2xl shadow-(--shadow-elevated) p-8 flex flex-col gap-6">
        <div className="flex flex-col gap-1">
          <span className="font-label text-xs font-semibold text-primary uppercase tracking-wider">
            Join WinBid
          </span>
          <h1 className="font-headline text-2xl font-semibold tracking-tight text-on-surface">
            Create your account
          </h1>
          <p className="text-xs text-on-surface-variant">
            Choose how you want to start using WinBid.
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
          <div className="flex flex-col gap-1.5">
            <span className="font-label text-xs font-semibold text-on-surface">
              Account type
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm" role="radiogroup" aria-label="Account type">
              {ROLE_OPTIONS.map((option) => {
                const selected = formData.role === option.value
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setFormData((prev) => ({ ...prev, role: option.value }))}
                    className={`p-3 rounded border text-left flex items-start gap-2.5 transition-colors cursor-pointer ${
                      selected
                        ? 'border-primary bg-secondary-container/40'
                        : 'border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low'
                    }`}
                  >
                    <span
                      className={`material-symbols-outlined text-[20px] mt-0.5 ${
                        selected ? 'text-primary' : 'text-on-surface-variant'
                      }`}
                      aria-hidden="true"
                    >
                      {option.icon}
                    </span>
                    <div>
                      <span className="block font-label text-sm font-semibold text-on-surface">
                        {option.title}
                      </span>
                      <span className="block text-[11px] text-on-surface-variant leading-snug">
                        {option.description}
                      </span>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-xs font-semibold text-on-surface">
              Full name
            </span>
            <input
              name="fullName"
              type="text"
              autoComplete="name"
              value={formData.fullName}
              onChange={handleChange}
              placeholder="Aarav Kulkarni"
              aria-invalid={Boolean(errors.fullName)}
              className={inputClass(Boolean(errors.fullName))}
            />
            {errors.fullName && (
              <span role="alert" className="text-xs text-error">
                {errors.fullName}
              </span>
            )}
          </label>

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
            <label htmlFor="register-password" className="font-label text-xs font-semibold text-on-surface">
              Password
            </label>
            <div className="relative flex items-center">
              <input
                id="register-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={formData.password}
                onChange={handleChange}
                placeholder="At least 8 characters"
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
            {loading ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <p className="text-center text-xs text-on-surface-variant pt-gutter-sm border-t border-outline-variant">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-primary hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </section>
  )
}

export default RegisterPage