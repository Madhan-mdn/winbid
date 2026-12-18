const hoursFromNow = (hours) => new Date(Date.now() + hours * 60 * 60 * 1000).toISOString()

export const CATEGORIES = [
  {
    name: 'Computing & Hardware',
    description: 'Laptops, GPUs, workstations',
    icon: 'laptop_mac',
  },
  {
    name: 'Cameras & Optics',
    description: 'Mirrorless bodies, prime lenses',
    icon: 'photo_camera',
  },
  {
    name: 'Watches & Horology',
    description: 'Mechanical, vintage, chronographs',
    icon: 'watch',
  },
  {
    name: 'Collectible Footwear',
    description: 'Deadstock & limited releases',
    icon: 'steps',
  },
  {
    name: 'Cycling & Gear',
    description: 'Road frames, gravel builds',
    icon: 'pedal_bike',
  },
  {
    name: 'Audio & Vinyl Records',
    description: 'Turntables, first pressings',
    icon: 'album',
  },
]

export const FEATURED_LOT = {
  id: 1,
  title: '1968 Mechanical Chronograph — Steel',
  category: 'Watches & Horology',
  itemCondition: 'Serviced',
  status: 'live',
  badgeLabel: 'Featured Lot · Live',
  startingPrice: 120000,
  currentHighestBid: 185000,
  bidCount: 22,
  endTime: hoursFromNow(14),
}

export const FEATURED_AUCTIONS = [
  {
    id: 2,
    title: 'Apple MacBook Pro 14" M3 Pro (18GB / 512GB)',
    description: 'Original box, 14 battery cycles, MagSafe 3 charger included.',
    category: 'Computing & Hardware',
    itemCondition: 'Like New',
    status: 'live',
    startingPrice: 125000,
    currentHighestBid: 138500,
    minBidIncrement: 2500,
    bidCount: 14,
    endTime: hoursFromNow(4.3),
  },
  {
    id: 3,
    title: 'Sony Alpha A7 IV Body + 35mm f/1.4 GM',
    description: 'Shutter count 4,180. Sensor clean, dual NP-FZ100 batteries included.',
    category: 'Cameras & Optics',
    itemCondition: 'Mint',
    status: 'live',
    startingPrice: 165000,
    currentHighestBid: 214000,
    minBidIncrement: 2500,
    bidCount: 19,
    endTime: hoursFromNow(8),
  },
  {
    id: 4,
    title: '1972 Manual-Wind Dress Watch (36mm)',
    description: 'Cream sunburst dial, cognac calfskin strap, serviced recently.',
    category: 'Watches & Horology',
    itemCondition: 'Vintage / Serviced',
    status: 'live',
    startingPrice: 48000,
    currentHighestBid: 64500,
    minBidIncrement: 1500,
    bidCount: 11,
    endTime: hoursFromNow(13),
  },
]

export const ENDING_SOON_AUCTIONS = [
  {
    id: 5,
    title: 'RTX 4080 Super Founders Edition 16GB',
    category: 'Computing & Hardware',
    itemCondition: 'New / Sealed',
    status: 'ending_soon',
    startingPrice: 75000,
    currentHighestBid: 96500,
    bidCount: 23,
    endTime: hoursFromNow(0.75),
  },
  {
    id: 6,
    title: 'Archive Court Low — Forest & Sail (UK 9)',
    category: 'Collectible Footwear',
    itemCondition: 'Deadstock',
    status: 'ending_soon',
    startingPrice: 14000,
    currentHighestBid: 24800,
    bidCount: 16,
    endTime: hoursFromNow(1.4),
  },
  {
    id: 7,
    title: 'Blue Note First-Pressing Jazz Lot (6 LPs)',
    category: 'Audio & Vinyl Records',
    itemCondition: 'VG+',
    status: 'ending_soon',
    startingPrice: 18000,
    currentHighestBid: 31200,
    bidCount: 9,
    endTime: hoursFromNow(1.95),
  },
]


export const UPCOMING_AUCTIONS = [
  {
    id: 8,
    title: 'Direct-Drive Studio Turntable + Ortofon 2M',
    description: 'Brushed aluminum plinth, dust cover, calibrated tonearm.',
    category: 'Audio & Vinyl Records',
    itemCondition: 'Mint',
    status: 'upcoming',
    startingPrice: 42000,
    currentHighestBid: null,
    minBidIncrement: 1000,
    bidCount: 0,
    endTime: hoursFromNow(72),
  },
  {
    id: 9,
    title: 'Endurance Carbon Road Bike — Ultegra Di2',
    description: 'Less than 900 km ridden. Carbon wheelset, hydraulic disc brakes.',
    category: 'Cycling & Gear',
    itemCondition: 'Like New',
    status: 'live',
    startingPrice: 150000,
    currentHighestBid: 175000,
    minBidIncrement: 2500,
    bidCount: 4,
    endTime: hoursFromNow(36),
  },
]

export const ALL_AUCTIONS = [
  {
    ...FEATURED_LOT,
    description: 'Original stainless steel case, serviced movement, full provenance notes.',
    minBidIncrement: 2500,
  },
  ...FEATURED_AUCTIONS,
  ...ENDING_SOON_AUCTIONS,
  ...UPCOMING_AUCTIONS,
]