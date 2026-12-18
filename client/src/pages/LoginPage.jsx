import { useState } from 'react'
import { Link } from 'react-router-dom'

function LoginPage() {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  })
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState({})
  const [successMsg, setSuccessMsg] = useState('')

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
    setSuccessMsg('')
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }))
    }
  }

  const validate = () => {
    const nextErrors = {}
    const email = formData.email.trim()

    if (!email || !email.includes('@')) {
      nextErrors.email = 'Enter a valid email address.'
    }
    if (!formData.password) {
      nextErrors.password = 'Enter your password.'
    }

    return nextErrors
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const nextErrors = validate()
    setErrors(nextErrors)

    if (Object.keys(nextErrors).length > 0) {
      setSuccessMsg('')
      return
    }

    setSuccessMsg(
      'Login form validated! In Phase 5, this will call POST /api/auth/login and store your JWT securely.'
    )
  }

  const inputClass = (hasError) =>
    `w-full bg-surface-container-lowest border rounded px-3 py-2.5 text-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-1 transition-colors ${
      hasError
        ? 'border-error focus:border-error focus:ring-error'
        : 'border-outline-variant focus:border-primary focus:ring-primary'
    }`

  return (
    <section className="max-w-md mx-auto px-gutter-md py-section-sm lg:py-section-lg">
      <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-xl flex flex-col gap-gutter-lg">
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

        {successMsg && (
          <div
            role="status"
            className="bg-success-container border border-primary/30 text-on-success-container rounded p-3 text-xs flex items-start gap-2"
          >
            <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
              check_circle
            </span>
            <span>{successMsg}</span>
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
            className="w-full bg-primary text-on-primary py-2.5 rounded font-label text-sm font-semibold hover:bg-primary-container transition-colors cursor-pointer"
          >
            Sign In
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