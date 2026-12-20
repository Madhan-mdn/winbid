import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuctionCard from '../components/AuctionCard'
import { createAuction } from '../services/auctionService'
import { formatINR } from '../utils/formatCurrency'
import { CATEGORIES, CONDITIONS } from '../utils/categories'

const MAX_IMAGES = 5
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp']

function toDateTimeLocal(hoursFromNow) {
  const date = new Date(Date.now() + hoursFromNow * 60 * 60 * 1000)
  const offsetMs = date.getTimezoneOffset() * 60 * 1000
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16)
}

function CreateAuctionPage() {
  const [formData, setFormData] = useState(() => ({
    title: 'Apple MacBook Pro 14" M3 Pro (18GB / 512GB)',
    description:
      'Space Black finish with 14 battery cycles, original MagSafe 3 charger, and retail box. Screen and chassis have no visible marks.',
    category: CATEGORIES[0].name,
    itemCondition: 'Like New',
    startingPrice: '125000',
    minBidIncrement: '2500',
    startTime: toDateTimeLocal(24),
    endTime: toDateTimeLocal(144),
  }))

  const [images, setImages] = useState([])
  const [uploadError, setUploadError] = useState('')
  const [errors, setErrors] = useState({})
  const [showSuccess, setShowSuccess] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const navigate = useNavigate()
  const imagesRef = useRef(images)

  useEffect(() => {
    imagesRef.current = images
  }, [images])

  useEffect(() => {
    return () => {
      imagesRef.current.forEach((img) => URL.revokeObjectURL(img.previewUrl))
    }
  }, [])

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
    setShowSuccess(false)
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }))
    }
  }

  const handleImageSelect = (e) => {
    const selectedFiles = Array.from(e.target.files || [])
    e.target.value = ''
    if (!selectedFiles.length) return

    setUploadError('')
    const availableSlots = MAX_IMAGES - images.length

    if (availableSlots <= 0) {
      setUploadError(`You can upload up to ${MAX_IMAGES} product images.`)
      return
    }

    const nextImages = []
    for (const file of selectedFiles.slice(0, availableSlots)) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        setUploadError(`"${file.name}" is not a supported format. Upload JPG, PNG, or WebP.`)
        continue
      }
      if (file.size > MAX_FILE_SIZE_BYTES) {
        setUploadError(`"${file.name}" exceeds the 5 MB limit.`)
        continue
      }
      nextImages.push({
        id: `${file.name}-${Date.now()}-${Math.random()}`,
        file,
        previewUrl: URL.createObjectURL(file),
      })
    }

    if (selectedFiles.length > availableSlots) {
      setUploadError(`Only the first ${availableSlots} image(s) were added (max ${MAX_IMAGES}).`)
    }

    if (nextImages.length > 0) {
      setImages((prev) => [...prev, ...nextImages])
    }
  }

  const handleRemoveImage = (imageId) => {
    setImages((prev) => {
      const target = prev.find((img) => img.id === imageId)
      if (target) URL.revokeObjectURL(target.previewUrl)
      return prev.filter((img) => img.id !== imageId)
    })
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
    }

    return nextErrors
  }

  const handleSubmit = async (e) => {
  e.preventDefault()
  setSubmitError('')
  const nextErrors = validate()
  setErrors(nextErrors)

  if (Object.keys(nextErrors).length > 0) {
    setShowSuccess(false)
    return
  }

  const payload = new FormData()
  payload.append('title', formData.title.trim())
  payload.append('description', formData.description.trim())
  payload.append('category', formData.category)
  payload.append('itemCondition', formData.itemCondition)
  payload.append('startingPrice', formData.startingPrice)
  payload.append('minBidIncrement', formData.minBidIncrement)
  payload.append('startTime', new Date(formData.startTime).toISOString())
  payload.append('endTime', new Date(formData.endTime).toISOString())
  images.forEach((img) => {
    payload.append('images', img.file)
  })

  try {
    setSubmitting(true)
    const created = await createAuction(payload)
    setShowSuccess(true)
    navigate(`/auctions/${created.id}`)
  } catch (error) {
    setSubmitError(
      error.response?.data?.message || 'Failed to publish auction. Please try again.'
    )
    window.scrollTo({ top: 0, behavior: 'smooth' })
  } finally {
    setSubmitting(false)
  }
}

  const inputClass = (hasError) =>
    `w-full bg-surface-container-lowest border rounded px-3 py-2.5 text-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-1 transition-colors ${
      hasError
        ? 'border-error focus:border-error focus:ring-error'
        : 'border-outline-variant focus:border-primary focus:ring-primary'
    }`

  const emptySlotCount = Math.max(0, 4 - images.length)

  const previewAuction = {
    title: formData.title.trim(),
    category: formData.category,
    itemCondition: formData.itemCondition,
    imageUrl: images[0]?.previewUrl || null,
    status: 'upcoming',
    startingPrice: Number(formData.startingPrice) || 0,
    minBidIncrement: Number(formData.minBidIncrement) || 0,
    currentHighestBid: null,
  }

  const hasFormErrors = Object.values(errors).some(Boolean)

  return (
    <div>
      {/* Page Heading Banner */}
      <div className="mb-8 rounded-2xl bg-winbid-navy-gradient text-white p-6 lg:p-8 shadow-(--shadow-elevated)">
        <span className="block font-label text-xs font-bold text-accent uppercase tracking-wider mb-1">
          Seller Workspace
        </span>
        <h1 className="font-headline text-3xl lg:text-[36px] font-extrabold tracking-tight text-white">
          Create Auction
        </h1>
        <p className="text-sm text-white/75 mt-1.5 max-w-prose">
          Publish a new item for competitive bidding. Pricing and end-time terms lock automatically once the first bid is placed.
        </p>
      </div>

      {/* Submission Success Banner */}
      {showSuccess && (
        <div
          role="status"
          className="mb-gutter-lg bg-success-container border border-primary/30 text-on-success-container rounded-md p-gutter-md flex items-center justify-between gap-gutter-md"
        >
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-primary text-[22px]" aria-hidden="true">
              check_circle
            </span>
            <div>
              <p className="font-label text-sm font-semibold">
                Auction published successfully
              </p>
              <p className="text-xs">
                Your listing and product photos have been saved to WinBid.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowSuccess(false)}
            className="font-label text-xs font-semibold underline shrink-0 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Validation Summary Alert */}
      {hasFormErrors && (
        <div
          role="alert"
          className="mb-gutter-lg bg-error-container border border-error/30 text-on-error-container rounded-md p-gutter-md flex items-start gap-3"
        >
          <span className="material-symbols-outlined text-error text-[22px] mt-0.5" aria-hidden="true">
            error
          </span>
          <div>
            <p className="font-label text-sm font-semibold">
              Please review the highlighted fields
            </p>
            <p className="text-xs">
              Some required auction details are missing or invalid.
            </p>
          </div>
        </div>
      )}

      {submitError && (
        <div
          role="alert"
          className="mb-gutter-lg bg-error-container border border-error/30 text-on-error-container rounded-md p-gutter-md flex items-start gap-3"
        >
          <span className="material-symbols-outlined text-error text-[22px] mt-0.5" aria-hidden="true">
            error
          </span>
          <p className="text-xs">{submitError}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="grid grid-cols-12 gap-gutter-xl items-start">
        {/* Left 8 Columns: Multi-Section Form */}
        <div className="col-span-12 lg:col-span-8 flex flex-col gap-gutter-lg">
          {/* Section 1: Product Information */}
          <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
            <div className="border-b border-outline-variant pb-gutter-sm">
              <h2 className="font-headline text-lg font-semibold text-on-surface">
                1. Product Information
              </h2>
              <p className="text-xs text-on-surface-variant">
                Provide an accurate title, description, category, and condition.
              </p>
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
                placeholder="e.g. Sony Alpha A7 IV Mirrorless Camera Body"
                aria-invalid={Boolean(errors.title)}
                className={inputClass(Boolean(errors.title))}
              />
              <span className="text-xs text-on-surface-variant">
                Include brand, model, and key specification (10–120 characters).
              </span>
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
                placeholder="Describe condition, included accessories, purchase history, and any defects..."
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
                  aria-invalid={Boolean(errors.category)}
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
                  aria-invalid={Boolean(errors.itemCondition)}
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

          {/* Section 2: Product Photography */}
          <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
            <div className="border-b border-outline-variant pb-gutter-sm flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-headline text-lg font-semibold text-on-surface">
                  2. Product Photography
                </h2>
                <p className="text-xs text-on-surface-variant">
                  Upload up to {MAX_IMAGES} clear photos (JPG, PNG, or WebP, max 5 MB each).
                </p>
              </div>
              <span className="font-mono text-xs text-on-surface-variant tabular-nums">
                {images.length} / {MAX_IMAGES} selected
              </span>
            </div>

            <label
              htmlFor="product-images-input"
              className="border border-dashed border-outline rounded-md bg-surface-container-low p-gutter-lg flex flex-col items-center justify-center text-center gap-2 cursor-pointer hover:border-primary transition-colors"
            >
              <span className="material-symbols-outlined text-primary text-[28px]" aria-hidden="true">
                add_photo_alternate
              </span>
              <span className="font-label text-sm font-semibold text-on-surface">
                Choose product images from your device
              </span>
              <span className="text-xs text-on-surface-variant">
                4:3 aspect ratio recommended for marketplace cards
              </span>
              <input
                id="product-images-input"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={handleImageSelect}
                className="sr-only"
              />
            </label>

            {uploadError && (
              <div
                role="alert"
                className="bg-error-container border border-error/40 text-on-error-container rounded p-3 flex items-start justify-between gap-3"
              >
                <div className="flex items-start gap-2.5">
                  <span className="material-symbols-outlined text-error text-[20px] mt-0.5" aria-hidden="true">
                    broken_image
                  </span>
                  <div>
                    <p className="font-label text-xs font-semibold">Image upload issue</p>
                    <p className="text-xs">{uploadError}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setUploadError('')}
                  className="font-label text-xs font-semibold underline shrink-0 cursor-pointer"
                >
                  Clear
                </button>
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-md">
              {images.map((img, index) => (
                <div
                  key={img.id}
                  className="relative aspect-[4/3] rounded border border-outline-variant overflow-hidden bg-surface-container-low"
                >
                  <img
                    src={img.previewUrl}
                    alt={`Product upload ${index + 1}`}
                    className="w-full h-full object-cover"
                  />
                  {index === 0 && (
                    <span className="absolute top-2 left-2 bg-surface text-on-surface border border-outline-variant px-2 py-0.5 rounded font-label text-[11px] font-semibold">
                      Cover
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => handleRemoveImage(img.id)}
                    aria-label={`Remove image ${index + 1}`}
                    className="absolute top-2 right-2 w-6 h-6 rounded-full bg-surface text-on-surface border border-outline-variant flex items-center justify-center hover:bg-error-container hover:text-error transition-colors cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                      close
                    </span>
                  </button>
                </div>
              ))}

              {Array.from({ length: emptySlotCount }).map((_, idx) => (
                <div
                  key={`slot-${idx}`}
                  className="aspect-[4/3] rounded border border-dashed border-outline-variant bg-surface-container-low flex items-center justify-center text-on-surface-variant text-xs"
                >
                  Slot {images.length + idx + 1}
                </div>
              ))}
            </div>
          </section>

          {/* Section 3: Pricing & Schedule */}
          <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
            <div className="border-b border-outline-variant pb-gutter-sm">
              <h2 className="font-headline text-lg font-semibold text-on-surface">
                3. Pricing &amp; Schedule
              </h2>
              <p className="text-xs text-on-surface-variant">
                Set your starting bid in Indian Rupees (₹), minimum increment, and auction window.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-xs font-semibold text-on-surface">
                  Starting bid price (₹) <span className="text-error">*</span>
                </span>
                <input
                  name="startingPrice"
                  type="number"
                  min="500"
                  step="100"
                  value={formData.startingPrice}
                  onChange={handleChange}
                  aria-invalid={Boolean(errors.startingPrice)}
                  className={`${inputClass(Boolean(errors.startingPrice))} font-mono tabular-nums`}
                />
                <span className="text-xs text-on-surface-variant">
                  Minimum ₹500. Preview: {formatINR(formData.startingPrice)}
                </span>
                {errors.startingPrice && (
                  <span role="alert" className="text-xs text-error">
                    {errors.startingPrice}
                  </span>
                )}
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-xs font-semibold text-on-surface">
                  Minimum bid increment (₹) <span className="text-error">*</span>
                </span>
                <input
                  name="minBidIncrement"
                  type="number"
                  min="100"
                  step="100"
                  value={formData.minBidIncrement}
                  onChange={handleChange}
                  aria-invalid={Boolean(errors.minBidIncrement)}
                  className={`${inputClass(Boolean(errors.minBidIncrement))} font-mono tabular-nums`}
                />
                <span className="text-xs text-on-surface-variant">
                  Each new bid must exceed the last by at least this amount.
                </span>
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
                  Auction start date &amp; time <span className="text-error">*</span>
                </span>
                <input
                  name="startTime"
                  type="datetime-local"
                  value={formData.startTime}
                  onChange={handleChange}
                  aria-invalid={Boolean(errors.startTime)}
                  className={`${inputClass(Boolean(errors.startTime))} font-mono tabular-nums`}
                />
                {errors.startTime && (
                  <span role="alert" className="text-xs text-error">
                    {errors.startTime}
                  </span>
                )}
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-xs font-semibold text-on-surface">
                  Auction end date &amp; time <span className="text-error">*</span>
                </span>
                <input
                  name="endTime"
                  type="datetime-local"
                  value={formData.endTime}
                  onChange={handleChange}
                  aria-invalid={Boolean(errors.endTime)}
                  className={`${inputClass(Boolean(errors.endTime))} font-mono tabular-nums`}
                />
                {errors.endTime && (
                  <span role="alert" className="text-xs text-error">
                    {errors.endTime}
                  </span>
                )}
              </label>
            </div>
          </section>

          {/* Form Actions */}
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
                publish
              </span>
              <span>{submitting ? 'Publishing...' : 'Submit Auction'}</span>
            </button>
          </div>
        </div>

        {/* Right 4 Columns: Sticky Live Marketplace Card Preview */}
        <aside className="col-span-12 lg:col-span-4 lg:sticky lg:top-28">
          <div className="bg-surface-container-low border border-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <span className="font-label text-xs font-semibold text-on-surface-variant uppercase tracking-wider">
                Live Card Preview
              </span>
              <span className="font-mono text-xs text-on-surface-variant">
                4:3 Lot
              </span>
            </div>

            <AuctionCard auction={previewAuction} isPreview />

            <div className="border-t border-outline-variant pt-gutter-sm flex flex-col gap-1">
              <p className="font-label text-xs font-semibold text-on-surface">
                Editing Policy
              </p>
              <p className="text-xs text-on-surface-variant leading-relaxed">
                You can edit all fields before the auction opens. Once bidding starts, starting price, increment, and end time are locked.
              </p>
            </div>
          </div>
        </aside>
      </form>
    </div>
  )
}

export default CreateAuctionPage