export type ServiceItem = {
  id: string
  number: string
  name: string
  description: string
  durationMin: number
  priceFrom: number
  tone: 'dark' | 'light' | 'warm'
}

export type TimeSlot = {
  id: string
  dateLabel: string
  timeLabel: string
  isoStart: string
  available: boolean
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
  slots: TimeSlot[]
}

export const SALON_NAME = 'NK HAIR SALON'
export const SALON_EMAIL = 'hello@nkhairsalon.com'

export const SERVICES: ServiceItem[] = [
  {
    id: 'knotless-braids',
    number: '01',
    name: 'Knotless Braids',
    description:
      'Lightweight, low-tension braids with clean parting and a natural finish.',
    durationMin: 240,
    priceFrom: 220,
    tone: 'dark',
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
  },
]

export const BRAIDERS: BraiderProfile[] = [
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
    backdropClass: 'bg-[radial-gradient(circle_at_30%_25%,#fff7ef_0%,#e7cbb6_55%,#c58d74_100%)]',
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
    backdropClass: 'bg-[radial-gradient(circle_at_30%_25%,#fffaf2_0%,#eedcc7_55%,#d5b08f_100%)]',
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
    backdropClass: 'bg-[radial-gradient(circle_at_30%_25%,#fff7ef_0%,#e2c3ac_50%,#a86f54_100%)]',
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
]

export const STUDIO_PILLARS = [
  ['01', 'Consult', 'We begin with your hair history, lifestyle, and vision.'],
  ['02', 'Create', 'Your service is adapted in real time with precision and care.'],
  ['03', 'Continue', 'You leave with simple guidance that works beyond the salon.'],
] as const
