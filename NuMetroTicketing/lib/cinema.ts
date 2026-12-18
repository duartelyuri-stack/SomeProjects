export const MAX_SEATS = 10
export const ROWS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'] as const
export const SEATS_PER_ROW = 10
export const SEAT_LABEL_PATTERN = /^[A-H]([1-9]|10)$/
export const WHATSAPP_PATTERN = /^8[2-7]\d{7}$/
export const CINEMA_TIME_ZONE = 'Africa/Maputo'

export type PaymentMethod = 'mpesa' | 'emola' | 'card'
export type ShowtimeFormat = '2D' | '3D'
export type OrderStatus = 'pending' | 'paid' | 'cancelled'
export type DataSource = 'supabase' | 'mock'

/** Row of `public.movies`. `synopsis` and `banner_url` exist only in the mock catalog. */
export type Movie = {
  id: string
  title: string
  genre: string
  duration_min: number
  rating: string
  poster_url: string | null
  synopsis?: string
  banner_url?: string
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
}

export type Booking = {
  order_id: string
  status: OrderStatus
  total_mzn: number
  buyer_name: string
  whatsapp: string
  payment_method: PaymentMethod
  movie: Movie
  showtime: Showtime
  tickets: IssuedTicket[]
  source: DataSource
}

export type CreateBookingInput = {
  showtime_id: string
  seat_labels: string[]
  buyer_name: string
  whatsapp: string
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
  card: 'Cartão',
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

export function formatTime(iso: string) {
  return timeFormatter.format(new Date(iso))
}

export function formatDateLabel(iso: string) {
  return dateFormatter.format(new Date(iso))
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

export function posterSrc(movie: Movie) {
  return movie.poster_url || '/placeholder.svg'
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
