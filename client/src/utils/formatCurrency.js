const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
})

export function formatINR(amount) {
  const numericValue = Number(amount)
  if (!Number.isFinite(numericValue) || numericValue < 0) {
    return '₹0'
  }
  return inrFormatter.format(Math.round(numericValue))
}