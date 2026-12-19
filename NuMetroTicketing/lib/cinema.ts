export const MAX_SEATS = 10
export const ROWS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'] as const
export const SEATS_PER_ROW = 10
export const SEAT_LABEL_PATTERN = /^[A-H]([1-9]|10)$/
export const WHATSAPP_PATTERN = /^8[2-7]\d{7}$/
export const CINEMA_TIME_ZONE = 'Africa/Maputo'
export const SEAT_HOLD_SECONDS = 5 * 60

export type PaymentMethod = 'mpesa' | 'emola' | 'card'
export type ShowtimeFormat = '2D' | '3D'
export type OrderStatus = 'pending' | 'paid' | 'cancelled'
export type DataSource = 'supabase' | 'mock'
export type MovieVisibility = 'em_cartaz' | 'em_breve' | 'oculto'

/** Row of `public.movies`. `synopsis`, `banner_url`, and `visibility` extend the local/CMS catalog. */
export type Movie = {
  id: string
  title: string
  genre: string
  duration_min: number
  rating: string
  poster_url: string | null
  synopsis?: string
  banner_url?: string
  visibility?: MovieVisibility
  default_screen?: string
  is_featured?: boolean
}

/** Row of `public.showtimes`. */
export type Showtime = {
  id: string
  movie_id: string
  screen_name: string
  starts_at: string
  format: ShowtimeFormat
  price_mzn: number
}

export type MovieWithShowtimes = Movie & { showtimes: Showtime[] }

export type Catalog = {
  source: DataSource
  movies: MovieWithShowtimes[]
}

export type IssuedTicket = {
  seat_label: string
  qr_token: string
  used?: boolean
  used_at?: string
}

export type Booking = {
  order_id: string
  fallback_code?: string
  status: OrderStatus
  total_mzn: number
  buyer_name: string
  whatsapp: string
  email?: string
  payment_method: PaymentMethod
  movie: Movie
  showtime: Showtime
  tickets: IssuedTicket[]
  source: DataSource
  created_at?: string
}

export type CreateBookingInput = {
  showtime_id: string
  seat_labels: string[]
  buyer_name: string
  whatsapp: string
  email?: string
  payment_method: PaymentMethod
}

export type CreateBookingError = 'invalid_input' | 'seats_taken' | 'showtime_unavailable' | 'unavailable'

export type CreateBookingResult =
  | { ok: true; booking: Booking }
  | { ok: false; error: CreateBookingError; takenSeats?: string[] }

export const PAYMENT_METHODS: PaymentMethod[] = ['mpesa', 'emola', 'card']

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  mpesa: 'M-Pesa',
  emola: 'e-Mola',
  card: 'VISA / Mastercard',
}

export const VISIBILITY_LABELS: Record<MovieVisibility, string> = {
  em_cartaz: 'Em Cartaz',
  em_breve: 'Em Breve',
  oculto: 'Oculto',
}

export function formatDuration(minutes: number) {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return `${h}h${m.toString().padStart(2, '0')}`
}

export function formatMZN(value: number) {
  return `${value.toLocaleString('pt-PT')} MT`
}

const timeFormatter = new Intl.DateTimeFormat('pt-PT', {
  hour: '2-digit',
  minute: '2-digit',
  timeZone: CINEMA_TIME_ZONE,
})

const dateFormatter = new Intl.DateTimeFormat('pt-PT', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  timeZone: CINEMA_TIME_ZONE,
})

const maputoPartsFormatter = new Intl.DateTimeFormat('en-US', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  weekday: 'short',
  hour12: false,
  timeZone: CINEMA_TIME_ZONE,
})

const PT_WEEKDAYS: Record<string, string> = {
  Sun: 'DOMINGO',
  Mon: 'SEGUNDA',
  Tue: 'TERÇA',
  Wed: 'QUARTA',
  Thu: 'QUINTA',
  Fri: 'SEXTA',
  Sat: 'SÁBADO',
}

const PT_SHORT_MONTHS = [
  'JAN',
  'FEV',
  'MAR',
  'ABR',
  'MAI',
  'JUN',
  'JUL',
  'AGO',
  'SET',
  'OUT',
  'NOV',
  'DEZ',
]

function safeDate(iso: string) {
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? new Date() : d
}

export function formatTime(iso: string) {
  return timeFormatter.format(safeDate(iso))
}

export function formatDateLabel(iso: string) {
  return dateFormatter.format(safeDate(iso))
}

/** Formats e.g. "SÁBADO, 19 DEZ" in Africa/Maputo timezone. */
export function formatCheckoutDateBanner(iso: string) {
  const parts = maputoPartsFormatter.formatToParts(safeDate(iso))
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? ''
  const weekday = PT_WEEKDAYS[get('weekday')] ?? get('weekday').toUpperCase()
  const day = Number(get('day'))
  const monthIdx = Math.max(0, Number(get('month')) - 1)
  const month = PT_SHORT_MONTHS[monthIdx] ?? ''
  return `${weekday}, ${day} ${month}`
}

/** Extracts YYYY-MM-DD and HH:mm in Africa/Maputo for date/time inputs. */
export function toMaputoDateAndTime(iso: string) {
  const parts = maputoPartsFormatter.formatToParts(safeDate(iso))
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? ''
  const hour = get('hour') === '24' ? '00' : get('hour')
  return {
    date: `${get('year')}-${get('month')}-${get('day')}`,
    time: `${hour}:${get('minute')}`,
  }
}

/** Converts YYYY-MM-DD + HH:mm (Maputo UTC+2) to an ISO string safely. */
export function fromMaputoDateAndTime(date: string, time: string) {
  const [rawH = '18', rawM = '00'] = time.split(':')
  const hh = rawH.replace(/\D/g, '').padStart(2, '0').slice(0, 2)
  const mm = rawM.replace(/\D/g, '').padStart(2, '0').slice(0, 2)
  const parsed = new Date(`${date.trim()}T${hh}:${mm}:00+02:00`)
  return Number.isNaN(parsed.getTime()) ? new Date().toISOString() : parsed.toISOString()
}

const MAPUTO_UTC_OFFSET_MS = 2 * 60 * 60 * 1000

/** Start and end of the current calendar day in Maputo (UTC+2, no DST). */
export function maputoDayBounds(now = new Date()) {
  const local = new Date(now.getTime() + MAPUTO_UTC_OFFSET_MS)
  local.setUTCHours(0, 0, 0, 0)
  const start = new Date(local.getTime() - MAPUTO_UTC_OFFSET_MS)
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000)
  return { start, end }
}

export function sanitizePosterUrl(url: string | null | undefined): string {
  if (!url) return '/placeholder.svg'
  const trimmed = url.trim()
  if (!trimmed) return '/placeholder.svg'
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed
  }
  if (trimmed.startsWith('data:image/')) {
    return trimmed
  }
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    try {
      const parsed = new URL(trimmed)
      if (parsed.hostname) return parsed.toString()
    } catch {
      return '/placeholder.svg'
    }
  }
  return '/placeholder.svg'
}

export function posterSrc(movie: Movie) {
  return sanitizePosterUrl(movie.poster_url)
}

export function sortSeats(seats: string[]) {
  return [...seats].sort((a, b) =>
    a[0] === b[0] ? Number(a.slice(1)) - Number(b.slice(1)) : a.localeCompare(b),
  )
}

export function lowestPrice(showtimes: Showtime[]) {
  return showtimes.length ? Math.min(...showtimes.map((s) => s.price_mzn)) : null
}

export function formatsOf(showtimes: Showtime[]) {
  return [...new Set(showtimes.map((s) => s.format))].sort().join(' · ')
}

export function fallbackCodeFromOrderId(orderId: string) {
  let hash = 0
  for (let i = 0; i < orderId.length; i++) {
    hash = (hash * 31 + orderId.charCodeAt(i)) % 10000
  }
  return `NM-${String(1000 + (hash % 9000)).padStart(4, '0')}`
}
