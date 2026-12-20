import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Reveal, StaggerContainer, StaggerItem } from '../components/motion/MotionPrimitives'
import {
  Bell,
  Clock,
  Gavel,
  LineChart,
  Search,
  ShieldCheck,
  Sparkles,
  Trophy,
} from 'lucide-react'

const BUYER_STEPS = [
  {
    number: '01',
    icon: Search,
    title: 'Discover Unique Finds',
    description:
      'Browse active and upcoming auctions by category, keyword, or closing time. Save favorite items to your watchlist so you never miss a moment.',
  },
  {
    number: '02',
    icon: Gavel,
    title: 'Place Confident Bids',
    description:
      'Every listing states its starting price and minimum increment clearly. Enter your bid and compete fairly with buyers across the marketplace.',
  },
  {
    number: '03',
    icon: Bell,
    title: 'Stay Updated Instantly',
    description:
      'See new bids appear immediately and receive alerts the moment someone outbids you or when a watched auction nears its final minutes.',
  },
  {
    number: '04',
    icon: Trophy,
    title: 'Celebrate Your Win',
    description:
      'When the countdown reaches zero, the highest bidder wins automatically and sees the completed lot in their Buyer Dashboard.',
  },
]

const SELLER_STEPS = [
  {
    number: '01',
    icon: Sparkles,
    title: 'Create an Appealing Listing',
    description:
      'Add a clear title, detailed description, category, condition, up to 5 crisp photos, starting price (min ₹500), and minimum bid increment.',
  },
  {
    number: '02',
    icon: Clock,
    title: 'Choose Your Schedule',
    description:
      'Launch immediately or schedule an upcoming start date. Every buyer sees the exact closing countdown up front.',
  },
  {
    number: '03',
    icon: ShieldCheck,
    title: 'Fair Listing Rules',
    description:
      'Edit details or cancel freely before the first bid arrives. Once bidding begins, pricing and closing time lock to protect all participants.',
  },
  {
    number: '04',
    icon: LineChart,
    title: 'Track Bids & Results',
    description:
      'Follow incoming bids in your Seller Workspace, receive instant alerts, and view the winning bidder the moment your auction closes.',
  },
]

const BIDDING_RULES = [
  {
    label: 'Minimum Starting Price',
    value: '₹500',
    note: 'Sellers set a clear opening bid starting at ₹500 or above.',
  },
  {
    label: 'Minimum Bid Increment',
    value: '₹100+',
    note: 'Every new bid rises by at least the listed minimum step.',
  },
  {
    label: 'Fair Competition',
    value: 'Protected',
    note: 'Simultaneous bids are evaluated strictly in order so the highest valid bid wins.',
  },
  {
    label: 'Verified Closing',
    value: 'Automatic',
    note: 'Auctions close accurately on schedule and late bids are never accepted.',
  },
]

function HowItWorksPage() {
  const [roleTab, setRoleTab] = useState('buyer')
  const activeSteps = roleTab === 'buyer' ? BUYER_STEPS : SELLER_STEPS

  return (
    <div>
      {/* Navy Header Band */}
      <section className="bg-winbid-navy-gradient text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-16">
          <span className="block font-label text-xs font-bold text-accent uppercase tracking-wider mb-2">
            Marketplace Guide
          </span>
          <h1 className="font-headline text-3xl sm:text-4xl lg:text-[44px] font-extrabold tracking-tight text-white max-w-2xl">
            How WinBid Works
          </h1>
          <p className="text-sm sm:text-base text-white/75 mt-3 max-w-2xl leading-relaxed">
            Whether you are hunting for something rare or listing an item of your own, WinBid makes every auction simple, exciting, and fair.
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex flex-col gap-12">
        {/* Buyer / Seller Lifecycle Tabs */}
        <section className="flex flex-col gap-8">
          <div
            role="tablist"
            aria-label="Choose guide perspective"
            className="border-b border-outline-variant flex items-center gap-8"
          >
            <button
              type="button"
              role="tab"
              aria-selected={roleTab === 'buyer'}
              onClick={() => setRoleTab('buyer')}
              className={`pb-3 border-b-2 font-headline text-sm font-bold transition-colors cursor-pointer ${
                roleTab === 'buyer'
                  ? 'border-accent text-navy-deep'
                  : 'border-transparent text-on-surface-variant hover:text-primary'
              }`}
            >
              For Buyers
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={roleTab === 'seller'}
              onClick={() => setRoleTab('seller')}
              className={`pb-3 border-b-2 font-headline text-sm font-bold transition-colors cursor-pointer ${
                roleTab === 'seller'
                  ? 'border-accent text-navy-deep'
                  : 'border-transparent text-on-surface-variant hover:text-primary'
              }`}
            >
              For Sellers
            </button>
          </div>

          <StaggerContainer key={roleTab} animateImmediately className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {activeSteps.map((step) => {
              const Icon = step.icon
              return (
                <StaggerItem key={step.number}>
                <article
                  className="h-full bg-surface-container-lowest border border-outline-variant rounded-2xl shadow-(--shadow-card) p-6 flex flex-col gap-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="w-11 h-11 rounded-xl bg-accent-soft text-accent-hover flex items-center justify-center">
                      <Icon size={21} aria-hidden="true" />
                    </span>
                    <span className="font-numeric text-xs font-bold text-on-surface-variant tabular-nums">
                      STEP {step.number}
                    </span>
                  </div>
                  <h2 className="font-headline text-lg font-bold text-navy-deep mt-1">
                    {step.title}
                  </h2>
                  <p className="text-sm text-on-surface-variant leading-relaxed">
                    {step.description}
                  </p>
                </article>
                </StaggerItem>
              )
            })}
          </StaggerContainer>
        </section>

        {/* Core Bidding Rules */}
        <Reveal as="section" className="flex flex-col gap-5">
          <div>
            <h2 className="font-headline text-2xl font-extrabold text-navy-deep">
              Bidding Guidelines
            </h2>
            <p className="text-xs text-on-surface-variant mt-1">
              Clear rules designed to keep every auction fair and enjoyable.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {BIDDING_RULES.map((rule) => (
              <div
                key={rule.label}
                className="bg-surface-container-lowest border border-outline-variant rounded-2xl shadow-(--shadow-card) p-5 flex flex-col gap-1"
              >
                <span className="text-xs text-on-surface-variant">{rule.label}</span>
                <span className="font-numeric text-xl font-bold text-primary tabular-nums">
                  {rule.value}
                </span>
                <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">
                  {rule.note}
                </p>
              </div>
            ))}
          </div>
        </Reveal>

        {/* Safeguards */}
        <section className="bg-surface-container-low border border-outline-variant rounded-2xl p-6 lg:p-8 flex flex-col gap-3">
          <h2 className="font-headline text-lg font-bold text-navy-deep">
            Safe Bidding Promise
          </h2>
          <ul className="text-sm text-on-surface-variant leading-relaxed list-disc pl-5 flex flex-col gap-1.5">
            <li>Sellers cannot place bids on their own listings.</li>
            <li>Bids are only accepted while an auction is actively open.</li>
            <li>Listings with active bids cannot be withdrawn by the seller.</li>
          </ul>
        </section>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Link
            to="/auctions"
            className="inline-flex items-center justify-center bg-accent text-navy-deep px-6 py-3 rounded-xl font-label text-sm font-bold hover:bg-accent-hover transition-colors"
          >
            Explore Live Auctions
          </Link>
          <Link
            to="/register"
            className="inline-flex items-center justify-center bg-primary text-white px-6 py-3 rounded-xl font-label text-sm font-bold hover:bg-navy-deep transition-colors"
          >
            Create an Account
          </Link>
        </div>
      </div>
    </div>
  )
}

export default HowItWorksPage
