/**
 * DEVELOPMENT-ONLY SEED SCRIPT FOR WINBID (LOCAL `winbid_db`)
 *
 * Usage:
 *   cd server
 *   npm run seed:dev
 *
 * Sample login password for ALL seeded buyers & sellers:
 *   WinBid@2026
 *
 * IMPORTANT:
 * - Refuses to run in production or against non-local databases.
 * - Never drops or alters tables, indexes, or Sequelize schemas.
 * - Never creates an admin account (create your admin manually — see LEARNING_GUIDE.md).
 * - Uses Unsplash HTTPS URLs as development placeholder photos (not fabricated Cloudinary URLs).
 */
import 'dotenv/config'
import bcrypt from 'bcrypt'
import {
  Auction,
  AuctionImage,
  Bid,
  Notification,
  User,
  Watchlist,
  sequelize,
} from '../models/index.js'

const DEV_PASSWORD = process.env.SEED_DEV_PASSWORD || 'WinBid@2026'
const SALT_ROUNDS = 10

const MIN = 60 * 1000
const HOUR = 60 * MIN
const DAY = 24 * HOUR

const IMG = (photoId) =>
  `https://images.unsplash.com/photo-${photoId}?auto=format&fit=crop&w=1000&q=80`

// 5 Buyers & 4 Sellers (NO admin account created here)
const SAMPLE_USERS = [
  // Buyers
  { fullName: 'Ananya Sharma', email: 'ananya.sharma@winbid.dev', role: 'buyer', phone: '+91 98201 11001' },
  { fullName: 'Rohan Mehta', email: 'rohan.mehta@winbid.dev', role: 'buyer', phone: '+91 98201 11002' },
  { fullName: 'Priya Nair', email: 'priya.nair@winbid.dev', role: 'buyer', phone: '+91 98201 11003' },
  { fullName: 'Kabir Verma', email: 'kabir.verma@winbid.dev', role: 'buyer', phone: '+91 98201 11004' },
  { fullName: 'Meera Iyer', email: 'meera.iyer@winbid.dev', role: 'buyer', phone: '+91 98201 11005' },
  // Sellers
  { fullName: 'Aarav Kulkarni', email: 'aarav.kulkarni@winbid.dev', role: 'seller', phone: '+91 98450 22001' },
  { fullName: 'Vikram Patel', email: 'vikram.patel@winbid.dev', role: 'seller', phone: '+91 98450 22002' },
  { fullName: 'Neha Kapoor', email: 'neha.kapoor@winbid.dev', role: 'seller', phone: '+91 98450 22003' },
  { fullName: 'Siddharth Rao', email: 'siddharth.rao@winbid.dev', role: 'seller', phone: '+91 98450 22004' },
]

function buildAuctionFixtures(now) {
  return [
    // --- COMPUTING & HARDWARE (4 lots) ---
    {
      key: 'macbook',
      sellerIdx: 0,
      title: 'Apple MacBook Pro 14" M3 Pro (18GB / 512GB)',
      description:
        'Space Black chassis in pristine condition with only 14 battery cycles, original MagSafe 3 charger, and retail box. Verified display and keyboard with no dead pixels or dents.',
      category: 'Computing & Hardware',
      itemCondition: 'Like New',
      startingPrice: 120000,
      minBidIncrement: 2500,
      startTime: new Date(now - 2 * DAY),
      endTime: new Date(now + 42 * MIN), // Ending within 1 hour (amber FlipClock!)
      status: 'active',
      createdAt: new Date(now - 2 * DAY),
      images: [
        IMG('1517336714731-489689fd1ca8'),
        IMG('1496181133206-80ce9b88a853'),
      ],
      bids: [
        { buyerIdx: 0, amount: 120000, ago: 36 * HOUR },
        { buyerIdx: 1, amount: 125000, ago: 22 * HOUR },
        { buyerIdx: 2, amount: 130000, ago: 9 * HOUR },
        { buyerIdx: 1, amount: 135000, ago: 2 * HOUR },
      ],
    },
    {
      key: 'iphone',
      sellerIdx: 1,
      title: 'Apple iPhone 16 Pro Max 256GB Natural Titanium',
      description:
        'Unlocked Indian unit with 100% battery health, tempered glass applied on day one, original braided USB-C cable, and invoice included.',
      category: 'Computing & Hardware',
      itemCondition: 'Mint',
      startingPrice: 95000,
      minBidIncrement: 2000,
      startTime: new Date(now - 18 * HOUR),
      endTime: new Date(now + 14 * HOUR), // Ending within 24 hours
      status: 'active',
      createdAt: new Date(now - 18 * HOUR),
      images: [
        IMG('1592750475338-74b7b21085ab'),
        IMG('1511707171634-5f897ff02aa9'),
      ],
      bids: [
        { buyerIdx: 3, amount: 95000, ago: 15 * HOUR },
        { buyerIdx: 4, amount: 97000, ago: 10 * HOUR },
        { buyerIdx: 0, amount: 101000, ago: 3 * HOUR },
      ],
    },
    {
      key: 'playstation',
      sellerIdx: 2,
      title: 'Sony PlayStation 5 Disc Edition + DualSense Bundle',
      description:
        'Lightly used PS5 Disc console with two DualSense wireless controllers, HDMI 2.1 cable, vertical stand, and original packaging.',
      category: 'Computing & Hardware',
      itemCondition: 'Good (Light Wear)',
      startingPrice: 36000,
      minBidIncrement: 1000,
      startTime: new Date(now - 1 * DAY),
      endTime: new Date(now + 5 * DAY),
      status: 'active',
      createdAt: new Date(now - 3 * HOUR), // Newly listed
      images: [IMG('1606813907291-d86efa9b94db')],
      bids: [], // Active with NO bids
    },
    {
      key: 'keyboard',
      sellerIdx: 0,
      title: 'Keychron Q1 Pro Wireless Custom Mechanical Keyboard',
      description:
        'CNC aluminum 75% chassis with lubed tactile switches, PBT keycaps, coiled aviator cable, and hot-swappable PCB.',
      category: 'Computing & Hardware',
      itemCondition: 'Like New',
      startingPrice: 12000,
      minBidIncrement: 500,
      startTime: new Date(now + 12 * HOUR),
      endTime: new Date(now + 4 * DAY),
      status: 'upcoming',
      createdAt: new Date(now - 2 * HOUR),
      images: [IMG('1595225476474-87563907a212')],
      bids: [],
    },

    // --- CAMERAS & OPTICS (3 lots) ---
    {
      key: 'sony_a7iv',
      sellerIdx: 0,
      title: 'Sony Alpha A7 IV Mirrorless Body (Low Shutter)',
      description:
        'Full-frame 33MP hybrid mirrorless body with under 6,200 shutter actuations. Includes 2 NP-FZ100 batteries, strap, and charger.',
      category: 'Cameras & Optics',
      itemCondition: 'Mint',
      startingPrice: 145000,
      minBidIncrement: 3000,
      startTime: new Date(now - 3 * DAY),
      endTime: new Date(now + 9 * MIN), // Ending within ~9 minutes (warning FlipClock!)
      status: 'active',
      createdAt: new Date(now - 3 * DAY),
      images: [
        IMG('1516035069371-29a1b244cc32'),
        IMG('1502920917128-1aa500764cbd'),
      ],
      bids: [
        { buyerIdx: 2, amount: 145000, ago: 48 * HOUR },
        { buyerIdx: 3, amount: 148000, ago: 31 * HOUR },
        { buyerIdx: 0, amount: 154000, ago: 12 * HOUR },
        { buyerIdx: 3, amount: 157000, ago: 40 * MIN },
      ],
    },
    {
      key: 'vintage_camera',
      sellerIdx: 3,
      title: 'Classic 35mm Film Rangefinder Camera + 50mm f/1.8',
      description:
        'Collector-maintained mechanical 35mm film camera with crisp rangefinder patch, clean glass with zero fungus, and leather half-case.',
      category: 'Cameras & Optics',
      itemCondition: 'Vintage / Serviced',
      startingPrice: 28000,
      minBidIncrement: 1000,
      startTime: new Date(now - 20 * HOUR),
      endTime: new Date(now + 3 * DAY),
      status: 'active',
      createdAt: new Date(now - 20 * HOUR),
      images: [IMG('1526170375885-4d8ecf77b99f')],
      bids: [
        { buyerIdx: 4, amount: 28000, ago: 16 * HOUR },
        { buyerIdx: 1, amount: 29000, ago: 6 * HOUR },
      ],
    },
    {
      key: 'lens_kit',
      sellerIdx: 1,
      title: 'Cinema Prime Lens 35mm f/1.4 DG HSM Art Series',
      description:
        'Razor-sharp wide-angle prime lens complete with petal hood, front/rear caps, UV filter, and padded zippered pouch.',
      category: 'Cameras & Optics',
      itemCondition: 'Like New',
      startingPrice: 44000,
      minBidIncrement: 1500,
      startTime: new Date(now - 5 * DAY),
      endTime: new Date(now - 1 * DAY),
      status: 'completed', // Completed with winner
      createdAt: new Date(now - 5 * DAY),
      images: [IMG('1617005082133-548c4dd27f35')],
      bids: [
        { buyerIdx: 0, amount: 44000, ago: 96 * HOUR },
        { buyerIdx: 2, amount: 47000, ago: 52 * HOUR },
        { buyerIdx: 0, amount: 50000, ago: 28 * HOUR },
      ],
    },

    // --- WATCHES & HOROLOGY (3 lots) ---
    {
      key: 'auto_watch',
      sellerIdx: 3,
      title: 'Seiko Prospex Automatic Diver 200m Stainless',
      description:
        'Sapphire crystal, ceramic bezel insert, luminous markers, and full bracelet links. Serviced and pressure-tested within the past year.',
      category: 'Watches & Horology',
      itemCondition: 'Mint',
      startingPrice: 52000,
      minBidIncrement: 1500,
      startTime: new Date(now - 2 * DAY),
      endTime: new Date(now + 18 * HOUR), // Ending within 24 hours
      status: 'active',
      createdAt: new Date(now - 2 * DAY),
      images: [
        IMG('1523275335684-37898b6baf30'),
        IMG('1524592094714-0f0654e20314'),
      ],
      bids: [
        { buyerIdx: 1, amount: 52000, ago: 35 * HOUR },
        { buyerIdx: 4, amount: 53500, ago: 18 * HOUR },
        { buyerIdx: 2, amount: 56500, ago: 5 * HOUR },
      ],
    },
    {
      key: 'chrono_watch',
      sellerIdx: 2,
      title: 'Swiss Chronograph Dress Watch Sapphire 40mm',
      description:
        'Sunburst navy dial with warm amber seconds hand, Italian leather strap, exhibition caseback, and original presentation box.',
      category: 'Watches & Horology',
      itemCondition: 'New / Sealed',
      startingPrice: 78000,
      minBidIncrement: 2000,
      startTime: new Date(now - 10 * HOUR),
      endTime: new Date(now + 6 * DAY),
      status: 'active',
      createdAt: new Date(now - 5 * HOUR), // Newly listed
      images: [IMG('1547996160-81dfa63595aa')],
      bids: [],
    },
    {
      key: 'smartwatch',
      sellerIdx: 1,
      title: 'Apple Watch Ultra 2 Titanium 49mm GPS + Cellular',
      description:
        'Includes Trail Loop strap, magnetic fast charger, and spotless sapphire flat front. Battery capacity reads 98%.',
      category: 'Watches & Horology',
      itemCondition: 'Like New',
      startingPrice: 58000,
      minBidIncrement: 1500,
      startTime: new Date(now - 2 * DAY),
      endTime: new Date(now + 48 * MIN), // Ending within 1 hour (amber FlipClock!)
      status: 'active',
      createdAt: new Date(now - 2 * DAY),
      images: [IMG('1579586337278-3befd40fd17a')],
      bids: [
        { buyerIdx: 3, amount: 58000, ago: 29 * HOUR },
        { buyerIdx: 0, amount: 59500, ago: 14 * HOUR },
        { buyerIdx: 1, amount: 61000, ago: 1 * HOUR },
      ],
    },

    // --- COLLECTIBLE FOOTWEAR (3 lots) ---
    {
      key: 'sneakers_red',
      sellerIdx: 2,
      title: 'Limited Retro High-Top Sneakers UK 9 Deadstock',
      description:
        'Unworn deadstock pair stored in climate-controlled acrylic box with extra laces and original purchase receipt.',
      category: 'Collectible Footwear',
      itemCondition: 'New / Sealed',
      startingPrice: 22000,
      minBidIncrement: 1000,
      startTime: new Date(now - 3 * DAY),
      endTime: new Date(now + 8 * HOUR),
      status: 'active',
      createdAt: new Date(now - 3 * DAY),
      images: [
        IMG('1542291026-7eec264c27ff'),
        IMG('1549298916-b41d501d3772'),
      ],
      bids: [
        { buyerIdx: 0, amount: 22000, ago: 44 * HOUR },
        { buyerIdx: 2, amount: 23000, ago: 26 * HOUR },
        { buyerIdx: 3, amount: 25000, ago: 11 * HOUR },
        { buyerIdx: 4, amount: 26000, ago: 2 * HOUR },
      ],
    },
    {
      key: 'sneakers_white',
      sellerIdx: 0,
      title: 'Minimal Leather Runner Collector Edition UK 8',
      description:
        'Hand-numbered suede and full-grain leather runner release. Brand new with tags, spare waxed laces, and dust bag.',
      category: 'Collectible Footwear',
      itemCondition: 'New / Sealed',
      startingPrice: 16500,
      minBidIncrement: 500,
      startTime: new Date(now - 8 * HOUR),
      endTime: new Date(now + 4 * DAY),
      status: 'active',
      createdAt: new Date(now - 4 * HOUR),
      images: [IMG('1600185365483-26d7a4cc7519')],
      bids: [],
    },
    {
      key: 'sneakers_court',
      sellerIdx: 3,
      title: 'Vintage Court Classic Sneakers UK 10 (Completed)',
      description:
        'Rare archival colorway kept in box with tissue paper intact. Sold to the highest verified bidder.',
      category: 'Collectible Footwear',
      itemCondition: 'Mint',
      startingPrice: 18000,
      minBidIncrement: 1000,
      startTime: new Date(now - 6 * DAY),
      endTime: new Date(now - 2 * DAY),
      status: 'completed', // Completed with winner
      createdAt: new Date(now - 6 * DAY),
      images: [IMG('1595950653106-6c9ebd614d3a')],
      bids: [
        { buyerIdx: 1, amount: 18000, ago: 120 * HOUR },
        { buyerIdx: 3, amount: 20000, ago: 80 * HOUR },
        { buyerIdx: 2, amount: 22000, ago: 56 * HOUR },
      ],
    },

    // --- CYCLING & GEAR (2 lots) ---
    {
      key: 'road_bike',
      sellerIdx: 3,
      title: 'Carbon Endurance Road Bike 54cm Shimano 105',
      description:
        'Full carbon frame with hydraulic disc brakes, tubeless-ready wheelset, and under 900 km total ridden distance.',
      category: 'Cycling & Gear',
      itemCondition: 'Good (Light Wear)',
      startingPrice: 110000,
      minBidIncrement: 2500,
      startTime: new Date(now - 1 * DAY),
      endTime: new Date(now + 5 * DAY),
      status: 'active',
      createdAt: new Date(now - 1 * DAY),
      images: [IMG('1485965120184-e220f721d03e')],
      bids: [
        { buyerIdx: 4, amount: 110000, ago: 18 * HOUR },
        { buyerIdx: 1, amount: 112500, ago: 5 * HOUR },
      ],
    },
    {
      key: 'gravel_helmet',
      sellerIdx: 1,
      title: 'Aero Gravel Helmet + Carbon Bottle Cage Set',
      description:
        'MIPS-equipped matte navy helmet (size M) paired with two ultralight carbon cages. Unworn surplus team gear.',
      category: 'Cycling & Gear',
      itemCondition: 'New / Sealed',
      startingPrice: 9500,
      minBidIncrement: 500,
      startTime: new Date(now + 18 * HOUR),
      endTime: new Date(now + 7 * DAY),
      status: 'upcoming',
      createdAt: new Date(now - 1 * HOUR),
      images: [IMG('1532298229144-0ec0c57515c7')],
      bids: [],
    },

    // --- AUDIO & VINYL RECORDS (3 lots) ---
    {
      key: 'headphones',
      sellerIdx: 2,
      title: 'Sony WH-1000XM5 Wireless Noise-Canceling Headphones',
      description:
        'Silver flagship ANC headphones with carrying case, 3.5mm cable, airplane adapter, and USB-C charging cord.',
      category: 'Audio & Vinyl Records',
      itemCondition: 'Like New',
      startingPrice: 18500,
      minBidIncrement: 500,
      startTime: new Date(now - 15 * HOUR),
      endTime: new Date(now + 22 * HOUR),
      status: 'active',
      createdAt: new Date(now - 15 * HOUR),
      images: [
        IMG('1505740420928-5e560c06d30e'),
        IMG('1546435770-a3e426bf472b'),
      ],
      bids: [
        { buyerIdx: 0, amount: 18500, ago: 12 * HOUR },
        { buyerIdx: 4, amount: 19500, ago: 4 * HOUR },
      ],
    },
    {
      key: 'turntable',
      sellerIdx: 0,
      title: 'Direct-Drive Hi-Fi Vinyl Turntable Walnut Plinth',
      description:
        'Precision belt/direct-drive audiophile turntable featuring balanced tonearm, moving-magnet cartridge, and clear acrylic dust cover.',
      category: 'Audio & Vinyl Records',
      itemCondition: 'Mint',
      startingPrice: 34000,
      minBidIncrement: 1000,
      startTime: new Date(now - 1 * DAY),
      endTime: new Date(now + 2 * DAY),
      status: 'active',
      createdAt: new Date(now - 1 * DAY),
      images: [IMG('1539375665275-f9de415ef9ac')],
      bids: [
        { buyerIdx: 2, amount: 34000, ago: 16 * HOUR },
        { buyerIdx: 3, amount: 35000, ago: 8 * HOUR },
        { buyerIdx: 4, amount: 37000, ago: 90 * MIN },
      ],
    },
    {
      key: 'vinyl_collection',
      sellerIdx: 3,
      title: 'First-Pressing Jazz Vinyl Record Box Set (5 LPs)',
      description:
        'Curated set of five heavyweight 180g archival pressings in VG+ to NM sleeves with original liner notes.',
      category: 'Audio & Vinyl Records',
      itemCondition: 'Vintage / Serviced',
      startingPrice: 14000,
      minBidIncrement: 500,
      startTime: new Date(now - 6 * HOUR),
      endTime: new Date(now + 4 * DAY),
      status: 'active',
      createdAt: new Date(now - 30 * MIN), // Brand-new listing
      images: [IMG('1483412033650-1015ddeb83d1')],
      bids: [],
    },
  ]
}

function assertSafeLocalDatabase() {
  const host = (process.env.DB_HOST || '').toLowerCase()
  const dbName = process.env.DB_NAME || ''
  const env = (process.env.NODE_ENV || 'development').toLowerCase()

  if (env === 'production') {
    throw new Error('ABORTED: Refusing to reset/seed data when NODE_ENV=production.')
  }
  if (!['localhost', '127.0.0.1'].includes(host)) {
    throw new Error(`ABORTED: Refusing to reset/seed non-local DB_HOST "${host}".`)
  }
  if (dbName !== 'winbid_db') {
    throw new Error(`ABORTED: Expected DB_NAME "winbid_db", got "${dbName}".`)
  }
}

async function seed() {
  assertSafeLocalDatabase()
  await sequelize.authenticate()
  console.log(`Connected safely to local database "${process.env.DB_NAME}" on ${process.env.DB_HOST}.`)

  // Reset development data in strict foreign-key order (schema/tables/indexes untouched)
  await Notification.destroy({ where: {} })
  await Watchlist.destroy({ where: {} })
  await Bid.destroy({ where: {} })
  await AuctionImage.destroy({ where: {} })
  await Auction.destroy({ where: {} })
  await User.destroy({ where: {} })
  console.log('Cleared existing development data from all 6 tables (schema preserved).')

  // Create bcrypt-hashed sample buyer & seller accounts (NO admin account)
  const passwordHash = await bcrypt.hash(DEV_PASSWORD, SALT_ROUNDS)
  const users = []
  for (const data of SAMPLE_USERS) {
    const user = await User.create({
      ...data,
      passwordHash,
      isActive: true,
    })
    users.push(user)
  }
  const buyers = users.filter((u) => u.role === 'buyer')
  const sellers = users.filter((u) => u.role === 'seller')
  console.log(`Created ${buyers.length} buyers and ${sellers.length} sellers (no admin created).`)

  // Create 18 realistic auctions + images + consistent bid history
  const now = Date.now()
  const fixtures = buildAuctionFixtures(now)
  const auctionByKey = {}
  let totalBids = 0
  let totalImages = 0

  for (const fx of fixtures) {
    const seller = sellers[fx.sellerIdx]
    const sortedBids = [...fx.bids].sort((a, b) => b.ago - a.ago) // oldest -> newest
    const highestEntry = sortedBids.length > 0 ? sortedBids[sortedBids.length - 1] : null
    const highestBuyer = highestEntry ? buyers[highestEntry.buyerIdx] : null

    const auction = await Auction.create({
      sellerId: seller.id,
      winnerId: fx.status === 'completed' && highestBuyer ? highestBuyer.id : null,
      title: fx.title,
      description: fx.description,
      category: fx.category,
      itemCondition: fx.itemCondition,
      startingPrice: fx.startingPrice,
      minBidIncrement: fx.minBidIncrement,
      currentHighestBid: highestEntry ? highestEntry.amount : null,
      bidCount: sortedBids.length,
      startTime: fx.startTime,
      endTime: fx.endTime,
      status: fx.status,
      createdAt: fx.createdAt,
    })
    auctionByKey[fx.key] = { auction, seller, highestBuyer, highestEntry }

    for (let i = 0; i < fx.images.length; i += 1) {
      await AuctionImage.create({
        auctionId: auction.id,
        imageUrl: fx.images[i],
        publicId: `seed/unsplash-${fx.key}-${i + 1}`,
        displayOrder: i,
        isPrimary: i === 0,
      })
      totalImages += 1
    }

    for (const b of sortedBids) {
      await Bid.create({
        auctionId: auction.id,
        bidderId: buyers[b.buyerIdx].id,
        amount: b.amount,
        createdAt: new Date(now - b.ago),
      })
      totalBids += 1
    }
  }
  console.log(`Created ${fixtures.length} auctions, ${totalImages} images, and ${totalBids} bids.`)

  // Populate unique Watchlist entries
  const watchPairs = [
    [0, 'macbook'],
    [0, 'auto_watch'],
    [0, 'sony_a7iv'],
    [1, 'macbook'],
    [1, 'sneakers_red'],
    [2, 'smartwatch'],
    [2, 'turntable'],
    [3, 'iphone'],
    [3, 'road_bike'],
    [4, 'sony_a7iv'],
    [4, 'headphones'],
    [4, 'vintage_camera'],
  ]
  for (const [buyerIdx, key] of watchPairs) {
    await Watchlist.create({
      userId: buyers[buyerIdx].id,
      auctionId: auctionByKey[key].auction.id,
    })
  }
  console.log(`Created ${watchPairs.length} watchlist records.`)

  // Populate realistic Notifications matching existing ENUM types
  const notificationSeeds = [
    // Outbid alerts
    {
      userId: buyers[2].id,
      auctionId: auctionByKey.macbook.auction.id,
      type: 'outbid',
      message: 'You were outbid on Apple MacBook Pro 14" M3 Pro. Current highest bid is ₹1,35,000.',
      isRead: false,
    },
    {
      userId: buyers[0].id,
      auctionId: auctionByKey.sony_a7iv.auction.id,
      type: 'outbid',
      message: 'Someone placed a higher bid of ₹1,57,000 on Sony Alpha A7 IV Mirrorless Body.',
      isRead: false,
    },
    {
      userId: buyers[3].id,
      auctionId: auctionByKey.sneakers_red.auction.id,
      type: 'outbid',
      message: 'You were outbid on Limited Retro High-Top Sneakers UK 9 Deadstock (₹26,000).',
      isRead: true,
    },
    // Ending soon alerts for watched lots
    {
      userId: buyers[0].id,
      auctionId: auctionByKey.sony_a7iv.auction.id,
      type: 'ending_soon',
      message: 'Watched lot "Sony Alpha A7 IV Mirrorless Body" ends in under 10 minutes!',
      isRead: false,
    },
    {
      userId: buyers[0].id,
      auctionId: auctionByKey.macbook.auction.id,
      type: 'ending_soon',
      message: 'Watched lot "Apple MacBook Pro 14" M3 Pro" is closing within 1 hour.',
      isRead: false,
    },
    // Seller incoming bid alerts
    {
      userId: auctionByKey.macbook.seller.id,
      auctionId: auctionByKey.macbook.auction.id,
      type: 'new_bid',
      message: 'New bid of ₹1,35,000 received on Apple MacBook Pro 14" M3 Pro.',
      isRead: false,
    },
    {
      userId: auctionByKey.sony_a7iv.seller.id,
      auctionId: auctionByKey.sony_a7iv.auction.id,
      type: 'new_bid',
      message: 'New bid of ₹1,57,000 received on Sony Alpha A7 IV Mirrorless Body.',
      isRead: false,
    },
    {
      userId: auctionByKey.iphone.seller.id,
      auctionId: auctionByKey.iphone.auction.id,
      type: 'new_bid',
      message: 'New bid of ₹1,01,000 received on Apple iPhone 16 Pro Max 256GB.',
      isRead: true,
    },
    // Completed auction winner & seller notifications
    {
      userId: auctionByKey.lens_kit.highestBuyer.id,
      auctionId: auctionByKey.lens_kit.auction.id,
      type: 'auction_won',
      message: 'Congratulations! You won Cinema Prime Lens 35mm f/1.4 for ₹50,000.',
      isRead: false,
    },
    {
      userId: auctionByKey.lens_kit.seller.id,
      auctionId: auctionByKey.lens_kit.auction.id,
      type: 'auction_ended',
      message: 'Your auction Cinema Prime Lens 35mm f/1.4 ended with a winning bid of ₹50,000.',
      isRead: true,
    },
    {
      userId: auctionByKey.sneakers_court.highestBuyer.id,
      auctionId: auctionByKey.sneakers_court.auction.id,
      type: 'auction_won',
      message: 'Congratulations! You won Vintage Court Classic Sneakers UK 10 for ₹22,000.',
      isRead: false,
    },
    {
      userId: auctionByKey.sneakers_court.seller.id,
      auctionId: auctionByKey.sneakers_court.auction.id,
      type: 'auction_ended',
      message: 'Your auction Vintage Court Classic Sneakers UK 10 sold for ₹22,000.',
      isRead: true,
    },
  ]

  await Notification.bulkCreate(notificationSeeds)
  console.log(`Created ${notificationSeeds.length} notifications.`)
  console.log('\nSeed complete! Sample account password:', DEV_PASSWORD)
}

try {
  await seed()
} catch (error) {
  console.error('Seed failed:', error)
  process.exitCode = 1
} finally {
  await sequelize.close()
}
