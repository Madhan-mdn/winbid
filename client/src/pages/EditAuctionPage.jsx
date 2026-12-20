import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { fetchAuctionById, updateAuction } from '../services/auctionService'
import { formatINR } from '../utils/formatCurrency'
import { CATEGORIES, CONDITIONS } from '../utils/categories'
import StatusBadge from '../components/StatusBadge'

function toLocalInputValue(isoString) {
  if (!isoString) return ''
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return ''
  const offsetMs = date.getTimezoneOffset() * 60 * 1000
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16)
}

function EditAuctionPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const user = useSelector((state) => state.auth.user)

  const [auction, setAuction] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [submitError, setSubmitError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [errors, setErrors] = useState({})
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: '',
    itemCondition: '',
    startingPrice: '',
    minBidIncrement: '',
    startTime: '',
    endTime: '',
  })

  useEffect(() => {
    let isCurrent = true

    async function load() {
      try {
        setLoading(true)
        setLoadError('')
        const data = await fetchAuctionById(id)
        if (!isCurrent) return

        const isOwner = user && data.sellerId === user.id
        const isAdmin = user && user.role === 'admin'
        if (!isOwner && !isAdmin) {
          setLoadError('You can only edit your own auction listings.')
          return
        }

        if (data.status === 'completed' || data.status === 'cancelled') {
          setLoadError('Completed or cancelled auctions cannot be edited.')
          setAuction(data)
          return
        }

        setAuction(data)
        setFormData({
          title: data.title,
          description: data.description,
          category: data.category,
          itemCondition: data.itemCondition,
          startingPrice: String(data.startingPrice),
          minBidIncrement: String(data.minBidIncrement),
          startTime: toLocalInputValue(data.startTime),
          endTime: toLocalInputValue(data.endTime),
        })
      } catch (err) {
        if (isCurrent) {
          setLoadError(err.response?.data?.message || 'Unable to load auction.')
        }
      } finally {
        if (isCurrent) setLoading(false)
      }
    }

    load()
    return () => {
      isCurrent = false
    }
  }, [id, user])

  const termsLocked = Boolean(auction && auction.bidCount > 0)

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }))
    }
  }

  const validate = () => {
    const nextErrors = {}

    if (formData.title.trim().length < 10) {
      nextErrors.title = 'Enter a descriptive product title (at least 10 characters).'
    } else if (formData.title.trim().length > 120) {
      nextErrors.title = 'Title must be 120 characters or fewer.'
    }

    if (formData.description.trim().length < 20) {
      nextErrors.description = 'Provide a product description of at least 20 characters.'
    }

    if (!formData.category) {
      nextErrors.category = 'Please select a category.'
    }

    if (!formData.itemCondition) {
      nextErrors.itemCondition = 'Please select the item condition.'
    }

    if (!termsLocked) {
      const startPriceNum = Number(formData.startingPrice)
      if (!Number.isFinite(startPriceNum) || startPriceNum < 500) {
        nextErrors.startingPrice = 'Starting price must be at least ₹500.'
      }

      const incrementNum = Number(formData.minBidIncrement)
      if (!Number.isFinite(incrementNum) || incrementNum < 100) {
        nextErrors.minBidIncrement = 'Minimum increment must be at least ₹100.'
      }

      if (!formData.startTime) {
        nextErrors.startTime = 'Select a valid start date and time.'
      }

      if (
        !formData.endTime ||
        (formData.startTime && new Date(formData.endTime) <= new Date(formData.startTime))
      ) {
        nextErrors.endTime = 'End date and time must be after the start date.'
      } else if (new Date(formData.endTime) <= new Date()) {
        nextErrors.endTime = 'End date and time must be in the future.'
      }
    }

    return nextErrors
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitError('')

    const nextErrors = validate()
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    const payload = {
      title: formData.title.trim(),
      description: formData.description.trim(),
      category: formData.category,
      itemCondition: formData.itemCondition,
    }

    if (!termsLocked) {
      payload.startingPrice = Number(formData.startingPrice)
      payload.minBidIncrement = Number(formData.minBidIncrement)
      payload.startTime = new Date(formData.startTime).toISOString()
      payload.endTime = new Date(formData.endTime).toISOString()
    }

    try {
      setSubmitting(true)
      const updated = await updateAuction(id, payload)
      navigate(`/auctions/${updated.id}`)
    } catch (err) {
      setSubmitError(
        err.response?.data?.message || 'Failed to update auction. Please try again.'
      )
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } finally {
      setSubmitting(false)
    }
  }

  const inputClass = (hasError, disabled = false) =>
    `w-full bg-surface-container-lowest border rounded px-3 py-2.5 text-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-1 transition-colors ${
      disabled ? 'opacity-65 cursor-not-allowed bg-surface-container-low' : ''
    } ${
      hasError
        ? 'border-error focus:border-error focus:ring-error'
        : 'border-outline-variant focus:border-primary focus:ring-primary'
    }`

  if (loading) {
    return (
      <div className="py-section-sm text-center font-mono text-xs text-on-surface-variant">
        Loading auction details...
      </div>
    )
  }

  if (loadError) {
    return (
      <div className="max-w-2xl mx-auto bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-xl text-center flex flex-col items-center gap-3">
        <span className="material-symbols-outlined text-error text-[32px]" aria-hidden="true">
          lock
        </span>
        <h1 className="font-headline text-2xl font-semibold text-on-surface">
          Cannot Edit Listing
        </h1>
        <p className="text-sm text-on-surface-variant">{loadError}</p>
        <div className="flex items-center gap-3 mt-1">
          <Link
            to="/seller/auctions"
            className="bg-primary text-on-primary px-gutter-md py-2 rounded font-label text-xs font-semibold hover:bg-primary-container transition-colors"
          >
            Back to Auctions
          </Link>
          {auction && (
            <Link
              to={`/auctions/${auction.id}`}
              className="bg-surface-container-lowest border border-outline-variant text-on-surface px-gutter-md py-2 rounded font-label text-xs font-semibold hover:border-primary transition-colors"
            >
              View Lot
            </Link>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-4xl">
      <div className="rounded-2xl bg-winbid-navy-gradient text-white p-6 lg:p-8 shadow-(--shadow-elevated) flex flex-wrap items-start justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="font-label text-xs font-bold text-accent uppercase tracking-wider">
              Lot #{auction.id}
            </span>
            <StatusBadge status={auction.displayStatus || auction.status} />
          </div>
          <h1 className="font-headline text-3xl lg:text-[36px] font-extrabold tracking-tight text-white">
            Edit Auction
          </h1>
          <p className="text-sm text-white/75 mt-1.5 max-w-prose">
            Update listing details below. Product photos remain unchanged on existing listings.
          </p>
        </div>

        <Link
          to={`/auctions/${auction.id}`}
          className="inline-flex items-center justify-center bg-accent text-navy-deep px-4 py-2 rounded-xl font-label text-xs font-bold hover:bg-accent-hover transition-colors"
        >
          View Live Lot
        </Link>
      </div>

      {termsLocked && (
        <div
          role="status"
          className="mb-gutter-lg bg-secondary-container/40 border border-outline-variant text-on-surface rounded-md p-gutter-md flex items-start gap-2.5 text-xs"
        >
          <span className="material-symbols-outlined text-primary text-[20px] shrink-0" aria-hidden="true">
            lock
          </span>
          <p>
            This listing already has {auction.bidCount} {auction.bidCount === 1 ? 'bid' : 'bids'}.
            You can update the title, description, category, and condition, while starting price,
            minimum increment, and schedule are locked.
          </p>
        </div>
      )}

      {submitError && (
        <div
          role="alert"
          className="mb-gutter-lg bg-error-container border border-error/30 text-on-error-container rounded-md p-gutter-md flex items-start gap-2.5 text-xs"
        >
          <span className="material-symbols-outlined text-error text-[20px] shrink-0" aria-hidden="true">
            error
          </span>
          <p>{submitError}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-gutter-lg">
        <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
          <div className="border-b border-outline-variant pb-gutter-sm">
            <h2 className="font-headline text-lg font-semibold text-on-surface">
              1. Product Information
            </h2>
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-xs font-semibold text-on-surface">
              Product title <span className="text-error">*</span>
            </span>
            <input
              name="title"
              type="text"
              value={formData.title}
              onChange={handleChange}
              aria-invalid={Boolean(errors.title)}
              className={inputClass(Boolean(errors.title))}
            />
            {errors.title && (
              <span role="alert" className="text-xs text-error">
                {errors.title}
              </span>
            )}
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-xs font-semibold text-on-surface">
              Product description <span className="text-error">*</span>
            </span>
            <textarea
              name="description"
              rows={4}
              value={formData.description}
              onChange={handleChange}
              aria-invalid={Boolean(errors.description)}
              className={inputClass(Boolean(errors.description))}
            />
            {errors.description && (
              <span role="alert" className="text-xs text-error">
                {errors.description}
              </span>
            )}
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-xs font-semibold text-on-surface">
                Category <span className="text-error">*</span>
              </span>
              <select
                name="category"
                value={formData.category}
                onChange={handleChange}
                className={inputClass(Boolean(errors.category))}
              >
                <option value="">Select a category</option>
                {CATEGORIES.map((cat) => (
                  <option key={cat.name} value={cat.name}>
                    {cat.name}
                  </option>
                ))}
              </select>
              {errors.category && (
                <span role="alert" className="text-xs text-error">
                  {errors.category}
                </span>
              )}
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-xs font-semibold text-on-surface">
                Product condition <span className="text-error">*</span>
              </span>
              <select
                name="itemCondition"
                value={formData.itemCondition}
                onChange={handleChange}
                className={inputClass(Boolean(errors.itemCondition))}
              >
                <option value="">Select condition</option>
                {CONDITIONS.map((cond) => (
                  <option key={cond} value={cond}>
                    {cond}
                  </option>
                ))}
              </select>
              {errors.itemCondition && (
                <span role="alert" className="text-xs text-error">
                  {errors.itemCondition}
                </span>
              )}
            </label>
          </div>
        </section>

        <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
          <div className="border-b border-outline-variant pb-gutter-sm flex items-center justify-between gap-2">
            <h2 className="font-headline text-lg font-semibold text-on-surface">
              2. Pricing &amp; Schedule
            </h2>
            {termsLocked && (
              <span className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
                Locked after first bid
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-xs font-semibold text-on-surface">
                Starting bid price (₹)
              </span>
              <input
                name="startingPrice"
                type="number"
                min="500"
                step="100"
                disabled={termsLocked}
                value={formData.startingPrice}
                onChange={handleChange}
                className={`${inputClass(Boolean(errors.startingPrice), termsLocked)} font-mono tabular-nums`}
              />
              <span className="text-xs text-on-surface-variant">
                Preview: {formatINR(formData.startingPrice)}
              </span>
              {errors.startingPrice && (
                <span role="alert" className="text-xs text-error">
                  {errors.startingPrice}
                </span>
              )}
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-xs font-semibold text-on-surface">
                Minimum bid increment (₹)
              </span>
              <input
                name="minBidIncrement"
                type="number"
                min="100"
                step="100"
                disabled={termsLocked}
                value={formData.minBidIncrement}
                onChange={handleChange}
                className={`${inputClass(Boolean(errors.minBidIncrement), termsLocked)} font-mono tabular-nums`}
              />
              {errors.minBidIncrement && (
                <span role="alert" className="text-xs text-error">
                  {errors.minBidIncrement}
                </span>
              )}
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-xs font-semibold text-on-surface">
                Start date &amp; time
              </span>
              <input
                name="startTime"
                type="datetime-local"
                disabled={termsLocked}
                value={formData.startTime}
                onChange={handleChange}
                className={`${inputClass(Boolean(errors.startTime), termsLocked)} font-mono tabular-nums`}
              />
              {errors.startTime && (
                <span role="alert" className="text-xs text-error">
                  {errors.startTime}
                </span>
              )}
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-xs font-semibold text-on-surface">
                End date &amp; time
              </span>
              <input
                name="endTime"
                type="datetime-local"
                disabled={termsLocked}
                value={formData.endTime}
                onChange={handleChange}
                className={`${inputClass(Boolean(errors.endTime), termsLocked)} font-mono tabular-nums`}
              />
              {errors.endTime && (
                <span role="alert" className="text-xs text-error">
                  {errors.endTime}
                </span>
              )}
            </label>
          </div>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-gutter-md pt-1">
          <Link
            to="/seller/auctions"
            className="inline-flex items-center justify-center bg-surface-container-lowest border border-outline-variant text-on-surface px-gutter-lg py-2.5 rounded font-label text-sm font-semibold hover:bg-surface-container-low transition-colors"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center gap-2 bg-primary text-on-primary px-gutter-xl py-2.5 rounded font-label text-sm font-semibold hover:bg-primary-container disabled:opacity-60 transition-colors cursor-pointer disabled:cursor-not-allowed"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              save
            </span>
            <span>{submitting ? 'Saving...' : 'Save Changes'}</span>
          </button>
        </div>
      </form>
    </div>
  )
}

export default EditAuctionPage
