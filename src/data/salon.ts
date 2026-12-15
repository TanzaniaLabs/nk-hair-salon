export type ServiceItem = {
  id: string
  number: string
  name: string
  description: string
  durationMin: number
  priceFrom: number
  tone: 'dark' | 'light' | 'warm'
  active: boolean
}

export type TimeSlot = {
  id: string
  dateLabel: string
  timeLabel: string
  isoStart: string
  available: boolean
}

export type BraiderPhoto = {
  id: string
  url: string
  mediaId?: string
  caption: string
  serviceTag: string
  createdAt: string
}

export type GalleryPhoto = {
  id: string
  url: string
  mediaId?: string
  title: string
  caption: string
  category: string
  createdAt: string
}

export type HeroVideoConfig = {
  enabled: boolean
  url: string
  mediaId?: string
  posterUrl?: string
  posterMediaId?: string
  durationSec?: number
  overlayStyle: 'none' | 'minimal' | 'card'
  headline?: string
}

export type BraiderProfile = {
  id: string
  name: string
  role: string
  shortBio: string
  fullBio: string
  specialties: string[]
  phone: string
  email: string
  social: string
  studio: string
  backdropClass: string
  photoUrl?: string
  photoMediaId?: string
  portfolio?: BraiderPhoto[]
  active: boolean
  slots: TimeSlot[]
}

export type SalonUpdate = {
  id: string
  title: string
  message: string
  tag: string
  dateLabel: string
  pinned: boolean
  active: boolean
}

export type DiscountOffer = {
  id: string
  title: string
  code: string
  type: 'percent' | 'fixed'
  amount: number
  description: string
  bannerText: string
  active: boolean
  showBanner: boolean
}

export type HolidayPresetId =
  | 'none'
  | 'christmas'
  | 'new-year'
  | 'valentines'
  | 'eid'
  | 'mothers-day'
  | 'heritage'
  | 'custom'

export type HolidayThemeConfig = {
  presetId: HolidayPresetId
  enabled: boolean
  badge: string
  headline: string
  message: string
  accentBg: string
  accentText: string
  bannerBg: string
}

export type SocialLinks = {
  instagram: string
  tiktok: string
  facebook: string
  youtube: string
}

export type StudioInfo = {
  salonName: string
  tagline: string
  heroEyebrow: string
  cityLabel: string
  address: string
  hours: string
  phone: string
  email: string
}

export type BookingStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled'

export type BookingRecord = {
  id: string
  createdAt: string
  serviceId: string
  serviceName: string
  originalPrice: number
  finalPrice: number
  promoCode?: string
  durationMin: number
  braiderId: string
  braiderName: string
  slotId: string
  dateLabel: string
  timeLabel: string
  isoStart: string
  clientName: string
  clientEmail: string
  clientPhone: string
  notes: string
  status: BookingStatus
}

export type ShopCategory =
  | 'Hair Extensions'
  | 'Wigs'
  | 'Handbags'
  | 'Accessories'
  | 'Hair Products'

export type StockStatus = 'in-stock' | 'low-stock' | 'sold-out'

export type ShopProduct = {
  id: string
  name: string
  category: ShopCategory
  price: number
  description: string
  tag?: string
  imageUrl?: string
  imageMediaId?: string
  stockStatus: StockStatus
  active: boolean
}

export type OrderStatus = 'pending' | 'confirmed' | 'ready' | 'completed' | 'cancelled'

export type ShopOrderItem = {
  productId: string
  name: string
  category: ShopCategory
  unitPrice: number
  quantity: number
}

export type ShopOrder = {
  id: string
  createdAt: string
  items: ShopOrderItem[]
  subtotal: number
  discountAmount: number
  total: number
  promoCode?: string
  fulfillment: 'pickup' | 'delivery'
  clientName: string
  clientEmail: string
  clientPhone: string
  deliveryAddress: string
  notes: string
  status: OrderStatus
}

export const SHOP_CATEGORIES: ShopCategory[] = [
  'Hair Extensions',
  'Wigs',
  'Handbags',
  'Accessories',
  'Hair Products',
]

export type SalonState = {
  studioInfo: StudioInfo
  socials: SocialLinks
  holidayTheme: HolidayThemeConfig
  heroVideo: HeroVideoConfig
  gallery: GalleryPhoto[]
  products: ShopProduct[]
  discounts: DiscountOffer[]
  updates: SalonUpdate[]
  services: ServiceItem[]
  braiders: BraiderProfile[]
  bookedSlotIds: string[]
}

export const SALON_NAME = 'NK HAIR SALON'
export const SALON_EMAIL = 'hello@nkhairsalon.com'

export const BACKDROP_PRESETS = [
  {
    id: 'rose',
    label: 'Warm Rose',
    className: 'bg-[radial-gradient(circle_at_30%_25%,#fff7ef_0%,#e7cbb6_55%,#c58d74_100%)]',
  },
  {
    id: 'champagne',
    label: 'Champagne Cream',
    className: 'bg-[radial-gradient(circle_at_30%_25%,#fffaf2_0%,#eedcc7_55%,#d5b08f_100%)]',
  },
  {
    id: 'bronze',
    label: 'Rich Bronze',
    className: 'bg-[radial-gradient(circle_at_30%_25%,#fff7ef_0%,#e2c3ac_50%,#a86f54_100%)]',
  },
  {
    id: 'espresso',
    label: 'Espresso Gold',
    className: 'bg-[radial-gradient(circle_at_30%_25%,#f9efe3_0%,#d4af8a_55%,#7c5038_100%)]',
  },
] as const

export const HOLIDAY_PRESETS: Record<HolidayPresetId, Omit<HolidayThemeConfig, 'enabled'>> = {
  none: {
    presetId: 'none',
    badge: 'Studio Classic',
    headline: 'Beauty begins with you.',
    message: 'Clean, calm appointments tailored to your natural beauty.',
    accentBg: 'bg-[#ead9c4]',
    accentText: 'text-[#9a533e]',
    bannerBg: 'bg-[#17120f] text-white',
  },
  christmas: {
    presetId: 'christmas',
    badge: 'Holiday Wishes',
    headline: 'Warmest Holiday Wishes from NK HAIR SALON.',
    message:
      'Celebrate the festive season with glowing protective styles. Book early for December & holiday appointments.',
    accentBg: 'bg-[#e7efe9]',
    accentText: 'text-[#1c5637]',
    bannerBg: 'bg-[#133824] text-white',
  },
  'new-year': {
    presetId: 'new-year',
    badge: 'New Year Glow',
    headline: 'Step into the New Year with effortless beauty.',
    message:
      'Fresh starts, healthy hair rituals, and sculpted styles for every celebration ahead.',
    accentBg: 'bg-[#f6eedb]',
    accentText: 'text-[#87621e]',
    bannerBg: 'bg-[#171412] text-[#f5dfb0]',
  },
  valentines: {
    presetId: 'valentines',
    badge: 'Love Your Crown',
    headline: 'Love your crown this Valentine season.',
    message:
      'Treat yourself or someone special to silk presses, boho braids, and restorative scalp care.',
    accentBg: 'bg-[#fae7ea]',
    accentText: 'text-[#9b2c46]',
    bannerBg: 'bg-[#4d1423] text-white',
  },
  eid: {
    presetId: 'eid',
    badge: 'Eid Mubarak',
    headline: 'Eid Mubarak from our chair to yours.',
    message:
      'Wishing you joy, peace, and radiance as you gather with family and friends.',
    accentBg: 'bg-[#e6f0ec]',
    accentText: 'text-[#1b5e46]',
    bannerBg: 'bg-[#0f3d2e] text-[#f7e7b7]',
  },
  'mothers-day': {
    presetId: 'mothers-day',
    badge: "Mother's Day",
    headline: "Celebrating every mother's beauty and grace.",
    message:
      'Gift calm self-care, restorative treatments, and timeless styling this Mother’s Day.',
    accentBg: 'bg-[#f8eae3]',
    accentText: 'text-[#9a533e]',
    bannerBg: 'bg-[#5d3024] text-white',
  },
  heritage: {
    presetId: 'heritage',
    badge: 'Crown & Heritage',
    headline: 'Honoring natural texture, artistry, and heritage.',
    message:
      'Rooted in traditional technique and modern care that celebrates every coil, braid, and loc.',
    accentBg: 'bg-[#efe4d4]',
    accentText: 'text-[#7c4820]',
    bannerBg: 'bg-[#2a1a12] text-[#f3d9b1]',
  },
  custom: {
    presetId: 'custom',
    badge: 'Special Season',
    headline: 'Seasonal greetings from NK HAIR SALON.',
    message: 'Thank you for trusting us with your hair care and styling.',
    accentBg: 'bg-[#ead9c4]',
    accentText: 'text-[#9a533e]',
    bannerBg: 'bg-[#17120f] text-white',
  },
}

export const DEFAULT_SALON_STATE: SalonState = {
  studioInfo: {
    salonName: SALON_NAME,
    tagline: 'Beauty begins with you.',
    heroEyebrow: SALON_NAME,
    cityLabel: 'NK HAIR SALON, Atlanta',
    address: 'Atlanta, GA · By Appointment',
    hours: 'Tue–Sat: 9:00 AM – 7:00 PM',
    phone: '(404) 555-0188',
    email: SALON_EMAIL,
  },
  socials: {
    instagram: '@nkhairsalon',
    tiktok: '@nkhairsalon',
    facebook: 'nkhairsalon',
    youtube: '',
  },
  holidayTheme: {
    ...HOLIDAY_PRESETS.christmas,
    enabled: true,
  },
  heroVideo: {
    enabled: false,
    url: '',
    overlayStyle: 'minimal',
    headline: 'Crafted in our chairs.',
  },
  gallery: [],
  products: [
    {
      id: 'prod-raw-bundles',
      name: 'Raw Virgin Body Wave Extensions',
      category: 'Hair Extensions',
      price: 145,
      description: '100% unprocessed human hair bundles (18"–26"). Double-drawn, tangle-free, silk-soft luster.',
      tag: 'Best Seller',
      stockStatus: 'in-stock',
      active: true,
    },
    {
      id: 'prod-hd-lace-wig',
      name: 'Pre-Plucked 13×4 HD Lace Wig',
      category: 'Wigs',
      price: 320,
      description: 'Glueless-ready HD Swiss lace frontal unit with natural hairline and breathable cap.',
      tag: 'Ready to Wear',
      stockStatus: 'in-stock',
      active: true,
    },
    {
      id: 'prod-braided-wig',
      name: 'Hand-Braided Boho Knotless Wig',
      category: 'Wigs',
      price: 290,
      description: 'Lightweight custom-braided unit with soft curly tendrils. Put on in under 5 minutes.',
      tag: 'Salon Signature',
      stockStatus: 'low-stock',
      active: true,
    },
    {
      id: 'prod-sculpted-tote',
      name: 'NK Signature Women’s Handbag',
      category: 'Handbags',
      price: 135,
      description: 'Structured pebbled vegan-leather everyday tote with gold hardware and satin interior pouch.',
      tag: 'Women’s Edit',
      stockStatus: 'in-stock',
      active: true,
    },
    {
      id: 'prod-mini-crossbody',
      name: 'Evening Chain Crossbody Bag',
      category: 'Handbags',
      price: 95,
      description: 'Quilted clutch-to-crossbody handbag designed for brunch, date nights, and travel.',
      stockStatus: 'in-stock',
      active: true,
    },
    {
      id: 'prod-crown-set',
      name: 'Silk Bonnet & Gold Hair Clip Set',
      category: 'Accessories',
      price: 42,
      description: 'Mulberry silk-lined overnight bonnet paired with sculpted 18K gold-plated claw clips.',
      tag: 'Gift Pick',
      stockStatus: 'in-stock',
      active: true,
    },
    {
      id: 'prod-hoop-pins',
      name: '18K Gold-Plated Statement Hoops & Pins',
      category: 'Accessories',
      price: 48,
      description: 'Tarnish-resistant everyday hoops and decorative braid cuffs crafted for women.',
      stockStatus: 'in-stock',
      active: true,
    },
    {
      id: 'prod-hydrating-shampoo',
      name: 'Sulfate-Free Hydrating Shampoo',
      category: 'Hair Products',
      price: 26,
      description: 'Gentle moisture-rich cleanser infused with hibiscus, aloe, and shea to cleanse scalp, braids, and extensions without stripping.',
      tag: 'Salon Formula',
      stockStatus: 'in-stock',
      active: true,
    },
    {
      id: 'prod-moisture-lotion',
      name: 'Silk Moisture Hair & Scalp Lotion',
      category: 'Hair Products',
      price: 28,
      description: 'Lightweight botanical hydrating lotion for daily shine, softness, detangling, and frizz control on natural hair or weaves.',
      tag: 'Daily Moisture',
      stockStatus: 'in-stock',
      active: true,
    },
    {
      id: 'prod-braiding-gel',
      name: 'Maximum Hold Braiding & Edge Gel',
      category: 'Hair Products',
      price: 22,
      description: 'Clean, flake-free sculpting gel for crisp partings, long-lasting braided styles, and humidity-proof sleek edges.',
      tag: 'Flake-Free',
      stockStatus: 'in-stock',
      active: true,
    },
    {
      id: 'prod-scalp-elixir',
      name: 'Botanical Scalp & Edge Elixir',
      category: 'Hair Products',
      price: 34,
      description: 'Rosemary, batana, and jojoba oil blend to nourish braids, locs, and natural edges.',
      stockStatus: 'in-stock',
      active: true,
    },
  ],
  discounts: [
    {
      id: 'opening-20',
      title: 'Grand Opening Offer',
      code: 'NKOPEN20',
      type: 'percent',
      amount: 20,
      description: 'Enjoy 20% off your first protective style or natural care visit when we open.',
      bannerText: 'Grand Opening Special — 20% off with code NKOPEN20',
      active: true,
      showBanner: true,
    },
  ],
  updates: [
    {
      id: 'upd-opening',
      title: 'Now accepting opening appointments',
      message:
        'Our chairs are open for December bookings! Reserve early and apply code NKOPEN20 at checkout for 20% off.',
      tag: 'Studio News',
      dateLabel: 'Dec 15, 2026',
      pinned: true,
      active: true,
    },
    {
      id: 'upd-scalp',
      title: 'Complimentary scalp consultation',
      message:
        'Every braiding and loc appointment begins with a personalized moisture and tension check.',
      tag: 'Care Ritual',
      dateLabel: 'Dec 2026',
      pinned: false,
      active: true,
    },
  ],
  services: [
    {
      id: 'knotless-braids',
      number: '01',
      name: 'Knotless Braids',
      description:
        'Lightweight, low-tension braids with clean parting and a natural finish.',
      durationMin: 240,
      priceFrom: 220,
      tone: 'dark',
      active: true,
    },
    {
      id: 'boho-braids',
      number: '02',
      name: 'Boho Braids',
      description:
        'Soft, dimensional braids finished with free-flowing textured pieces.',
      durationMin: 300,
      priceFrom: 280,
      tone: 'light',
      active: true,
    },
    {
      id: 'stitch-cornrows',
      number: '03',
      name: 'Stitch Cornrows',
      description:
        'Precise, sculptural cornrows designed for comfort and a polished finish.',
      durationMin: 180,
      priceFrom: 160,
      tone: 'warm',
      active: true,
    },
    {
      id: 'fulani-braids',
      number: '04',
      name: 'Fulani Braids',
      description:
        'A modern interpretation of classic Fulani patterns with customizable details.',
      durationMin: 240,
      priceFrom: 240,
      tone: 'warm',
      active: true,
    },
    {
      id: 'loc-maintenance',
      number: '05',
      name: 'Loc Maintenance',
      description:
        'Healthy retwisting, cleansing, and finishing tailored to your loc journey.',
      durationMin: 120,
      priceFrom: 120,
      tone: 'warm',
      active: true,
    },
    {
      id: 'natural-styling',
      number: '06',
      name: 'Natural Styling',
      description:
        'Texture-led twists, sets, and sculpted styles with lasting definition.',
      durationMin: 90,
      priceFrom: 95,
      tone: 'warm',
      active: true,
    },
  ],
  braiders: [
    {
      id: 'amara-james',
      name: 'Amara James',
      role: 'Master Braider',
      shortBio:
        'Amara creates polished, low-tension protective styles with a focus on clean parting and ease.',
      fullBio:
        'Amara creates polished, low-tension protective styles with a focus on clean parting, scalp comfort, and effortless longevity.',
      specialties: ['Knotless Braids', 'Stitch Cornrows', 'Fulani Braids'],
      phone: '(404) 555-0142',
      email: 'amara@nkhairsalon.com',
      social: '@amarabraids',
      studio: 'NK HAIR SALON, Atlanta',
      backdropClass: BACKDROP_PRESETS[0].className,
      active: true,
      slots: [
        { id: 'amara-1', dateLabel: 'Tue, Dec 15', timeLabel: '3:00 PM', isoStart: '2026-12-15T15:00:00', available: true },
        { id: 'amara-2', dateLabel: 'Wed, Dec 16', timeLabel: '11:00 AM', isoStart: '2026-12-16T11:00:00', available: false },
        { id: 'amara-3', dateLabel: 'Wed, Dec 16', timeLabel: '4:00 PM', isoStart: '2026-12-16T16:00:00', available: true },
        { id: 'amara-4', dateLabel: 'Thu, Dec 17', timeLabel: '10:00 AM', isoStart: '2026-12-17T10:00:00', available: true },
        { id: 'amara-5', dateLabel: 'Thu, Dec 17', timeLabel: '3:00 PM', isoStart: '2026-12-17T15:00:00', available: true },
        { id: 'amara-6', dateLabel: 'Fri, Dec 18', timeLabel: '12:00 PM', isoStart: '2026-12-18T12:00:00', available: false },
        { id: 'amara-7', dateLabel: 'Fri, Dec 18', timeLabel: '5:00 PM', isoStart: '2026-12-18T17:00:00', available: true },
        { id: 'amara-8', dateLabel: 'Sat, Dec 19', timeLabel: '11:00 AM', isoStart: '2026-12-19T11:00:00', available: true },
      ],
    },
    {
      id: 'nia-brooks',
      name: 'Nia Brooks',
      role: 'Protective Style Artist',
      shortBio:
        'Nia blends modern shape with traditional technique, creating expressive styles that protect natural hair.',
      fullBio:
        'Nia blends modern shape with traditional technique, creating expressive styles that protect natural hair without compromising ease.',
      specialties: ['Fulani Braids', 'Boho Braids', 'Natural Styling'],
      phone: '(404) 555-0188',
      email: 'nia@nkhairsalon.com',
      social: '@nianaturally',
      studio: 'NK HAIR SALON, Atlanta',
      backdropClass: BACKDROP_PRESETS[1].className,
      active: true,
      slots: [
        { id: 'nia-1', dateLabel: 'Tue, Dec 15', timeLabel: '7:00 PM', isoStart: '2026-12-15T19:00:00', available: true },
        { id: 'nia-2', dateLabel: 'Wed, Dec 16', timeLabel: '3:00 PM', isoStart: '2026-12-16T15:00:00', available: false },
        { id: 'nia-3', dateLabel: 'Wed, Dec 16', timeLabel: '7:00 PM', isoStart: '2026-12-16T19:00:00', available: true },
        { id: 'nia-4', dateLabel: 'Thu, Dec 17', timeLabel: '3:00 PM', isoStart: '2026-12-17T15:00:00', available: true },
        { id: 'nia-5', dateLabel: 'Thu, Dec 17', timeLabel: '7:00 PM', isoStart: '2026-12-17T19:00:00', available: false },
        { id: 'nia-6', dateLabel: 'Fri, Dec 18', timeLabel: '3:00 PM', isoStart: '2026-12-18T15:00:00', available: true },
        { id: 'nia-7', dateLabel: 'Fri, Dec 18', timeLabel: '7:00 PM', isoStart: '2026-12-18T19:00:00', available: true },
        { id: 'nia-8', dateLabel: 'Sat, Dec 19', timeLabel: '3:00 PM', isoStart: '2026-12-19T15:00:00', available: true },
      ],
    },
    {
      id: 'zuri-ellis',
      name: 'Zuri Ellis',
      role: 'Texture & Loc Specialist',
      shortBio:
        'Zuri specializes in healthy loc care and dimensional texture work with lasting definition.',
      fullBio:
        'Zuri specializes in healthy loc care and dimensional texture work, pairing scalp-first hydration rituals with refined finishes.',
      specialties: ['Loc Maintenance', 'Natural Styling', 'Knotless Braids'],
      phone: '(404) 555-0196',
      email: 'zuri@nkhairsalon.com',
      social: '@zurilocs',
      studio: 'NK HAIR SALON, Atlanta',
      backdropClass: BACKDROP_PRESETS[2].className,
      active: true,
      slots: [
        { id: 'zuri-1', dateLabel: 'Tue, Dec 15', timeLabel: '5:00 PM', isoStart: '2026-12-15T17:00:00', available: true },
        { id: 'zuri-2', dateLabel: 'Wed, Dec 16', timeLabel: '1:00 PM', isoStart: '2026-12-16T13:00:00', available: true },
        { id: 'zuri-3', dateLabel: 'Wed, Dec 16', timeLabel: '5:00 PM', isoStart: '2026-12-16T17:00:00', available: false },
        { id: 'zuri-4', dateLabel: 'Thu, Dec 17', timeLabel: '1:00 PM', isoStart: '2026-12-17T13:00:00', available: true },
        { id: 'zuri-5', dateLabel: 'Thu, Dec 17', timeLabel: '6:00 PM', isoStart: '2026-12-17T18:00:00', available: true },
        { id: 'zuri-6', dateLabel: 'Fri, Dec 18', timeLabel: '2:00 PM', isoStart: '2026-12-18T14:00:00', available: true },
        { id: 'zuri-7', dateLabel: 'Fri, Dec 18', timeLabel: '6:00 PM', isoStart: '2026-12-18T18:00:00', available: false },
        { id: 'zuri-8', dateLabel: 'Sat, Dec 19', timeLabel: '1:00 PM', isoStart: '2026-12-19T13:00:00', available: true },
      ],
    },
  ],
  bookedSlotIds: [],
}

export const STUDIO_PILLARS = [
  ['01', 'Consult', 'We begin with your hair history, lifestyle, and vision.'],
  ['02', 'Create', 'Your service is adapted in real time with precision and care.'],
  ['03', 'Continue', 'You leave with simple guidance that works beyond the salon.'],
] as const
