import { Link } from 'react-router-dom'

function PlaceholderPage({ title, description, badge = 'Coming Next', backTo = '/', backLabel = 'Back to Home' }) {
  return (
    <section className="max-w-7xl mx-auto px-gutter-md lg:px-gutter-lg py-section-sm">
      <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-xl flex flex-col items-start gap-gutter-md">
        <span className="font-label text-xs font-semibold uppercase tracking-wider bg-surface-container-low border border-outline-variant text-on-surface-variant px-2.5 py-0.5 rounded-full">
          {badge}
        </span>

        <h1 className="font-headline text-3xl font-semibold tracking-tight text-on-surface">
          {title}
        </h1>

        <p className="text-sm text-on-surface-variant max-w-2xl leading-relaxed">
          {description}
        </p>

        <Link
          to={backTo}
          className="inline-flex items-center gap-1.5 bg-primary text-on-primary px-gutter-md py-2 rounded font-label text-sm font-semibold hover:bg-primary-container transition-colors"
        >
          <span>{backLabel}</span>
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            arrow_forward
          </span>
        </Link>
      </div>
    </section>
  )
}

export default PlaceholderPage