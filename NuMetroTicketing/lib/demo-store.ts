'use client'

import {
  fallbackCodeFromOrderId,
  formatCheckoutDateBanner,
  formatTime,
  maputoDayBounds,
  sortSeats,
  type Booking,
  type CreateBookingInput,
  type CreateBookingResult,
  type IssuedTicket,
  type MovieWithShowtimes,
  type Showtime,
} from './cinema'
import { buildMockCatalog, isMockId, mockTakenSeats } from './catalog-defaults'

const CATALOG_STORAGE_KEY = 'numetro_catalog_v1'
const BOOKINGS_STORAGE_KEY = 'numetro_bookings_v1'
const SCANNER_SAMPLE_KEY = 'numetro_scanner_sample_v1'
const ROOMS_STORAGE_KEY = 'numetro_rooms_v1'
const STORE_EVENT = 'numetro-store-updated'

export const STAFF_DEMO_PIN = '2026'
export const DEFAULT_ROOMS = ['Sala 1', 'Sala 2', 'Sala 3', 'Sala 4', 'Sala 5', 'Sala 6']

function hasStorage() {
  try {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined'
  } catch {
    return false
  }
}

function safeSetItem(key: string, value: string): boolean {
  if (!hasStorage()) return false
  try {
    window.localStorage.setItem(key, value)
    return true
  } catch {
    return false
  }
}

function safeRemoveItem(key: string) {
  if (!hasStorage()) return
  try {
    window.localStorage.removeItem(key)
  } catch {
    // ignore storage access errors
  }
}

function notifyStore() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(STORE_EVENT))
  }
}

export function subscribeDemoStore(onChange: () => void) {
  if (typeof window === 'undefined') return () => {}
  const onStorage = (e: StorageEvent) => {
    if (
      !e.key ||
      e.key === CATALOG_STORAGE_KEY ||
      e.key === BOOKINGS_STORAGE_KEY ||
      e.key === SCANNER_SAMPLE_KEY ||
      e.key === ROOMS_STORAGE_KEY
    ) {
      onChange()
    }
  }
  window.addEventListener(STORE_EVENT, onChange)
  window.addEventListener('storage', onStorage)
  return () => {
    window.removeEventListener(STORE_EVENT, onChange)
    window.removeEventListener('storage', onStorage)
  }
}

function randomHex(bytes = 12) {
  const arr = new Uint8Array(bytes)
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(arr)
  } else {
    for (let i = 0; i < bytes; i++) arr[i] = Math.floor(Math.random() * 256)
  }
  return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('')
}

function generateFallbackCode(existing: Booking[]) {
  const usedCodes = new Set(existing.map((b) => b.fallback_code).filter(Boolean))
  for (let i = 0; i < 40; i++) {
    const num = Math.floor(1000 + Math.random() * 9000)
    const code = `NM-${num}`
    if (!usedCodes.has(code)) return code
  }
  return `NM-${String(Date.now()).slice(-4)}`
}

function normalizeStoredMovies(rawList: unknown[]): MovieWithShowtimes[] {
  const normalized: MovieWithShowtimes[] = []
  for (const item of rawList) {
    if (!item || typeof item !== 'object') continue
    const m = item as Partial<MovieWithShowtimes>
    if (typeof m.id !== 'string' || typeof m.title !== 'string') continue
    const showtimesRaw = Array.isArray(m.showtimes) ? m.showtimes : []
    const showtimes: Showtime[] = showtimesRaw
      .filter((s): s is Showtime => Boolean(s && typeof s === 'object' && typeof s.id === 'string'))
      .map((s) => {
        const ts = typeof s.starts_at === 'string' ? Date.parse(s.starts_at) : Number.NaN
        return {
          id: s.id,
          movie_id: typeof s.movie_id === 'string' ? s.movie_id : m.id!,
          screen_name: typeof s.screen_name === 'string' && s.screen_name ? s.screen_name : 'Sala 1',
          starts_at: Number.isNaN(ts) ? new Date().toISOString() : new Date(ts).toISOString(),
          format: s.format === '3D' ? '3D' : '2D',
          price_mzn: typeof s.price_mzn === 'number' && Number.isFinite(s.price_mzn) ? s.price_mzn : 350,
        }
      })
    normalized.push({
      id: m.id,
      title: m.title,
      genre: typeof m.genre === 'string' ? m.genre : 'Drama',
      duration_min: typeof m.duration_min === 'number' && Number.isFinite(m.duration_min) ? m.duration_min : 110,
      rating: typeof m.rating === 'string' ? m.rating : 'M/12',
      poster_url: typeof m.poster_url === 'string' ? m.poster_url : null,
      synopsis: typeof m.synopsis === 'string' ? m.synopsis : undefined,
      banner_url: typeof m.banner_url === 'string' ? m.banner_url : undefined,
      visibility:
        m.visibility === 'em_breve' || m.visibility === 'oculto' || m.visibility === 'em_cartaz'
          ? m.visibility
          : 'em_cartaz',
      default_screen: typeof m.default_screen === 'string' ? m.default_screen : undefined,
      is_featured: Boolean(m.is_featured),
      showtimes,
    })
  }
  return normalized
}

// ---------------------------------------------------------------------------
// Catalog Store (Structured cleanly to swap to Supabase tables later)
// ---------------------------------------------------------------------------

export function getSavedCatalogMovies(): MovieWithShowtimes[] | null {
  if (!hasStorage()) return null
  try {
    const raw = window.localStorage.getItem(CATALOG_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return null
    return normalizeStoredMovies(parsed)
  } catch {
    return null
  }
}

export function loadEffectiveCatalogMovies(fallbackMovies?: MovieWithShowtimes[]): MovieWithShowtimes[] {
  const saved = getSavedCatalogMovies()
  if (saved) return saved
  if (fallbackMovies && fallbackMovies.length > 0) {
    return fallbackMovies.map((m) => ({
      ...m,
      visibility: m.visibility ?? 'em_cartaz',
      showtimes: Array.isArray(m.showtimes) ? m.showtimes : [],
    }))
  }
  return buildMockCatalog().movies
}

export function saveCatalogMovies(movies: MovieWithShowtimes[]): boolean {
  const ok = safeSetItem(CATALOG_STORAGE_KEY, JSON.stringify(movies))
  notifyStore()
  return ok
}

export function resetCatalogToDefault() {
  safeRemoveItem(CATALOG_STORAGE_KEY)
  notifyStore()
  return buildMockCatalog().movies
}

export function loadRooms(): string[] {
  if (!hasStorage()) return DEFAULT_ROOMS
  try {
    const raw = window.localStorage.getItem(ROOMS_STORAGE_KEY)
    if (!raw) return DEFAULT_ROOMS
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_ROOMS
    const valid = parsed.filter((r): r is string => typeof r === 'string' && r.trim().length > 0)
    return valid.length > 0 ? valid : DEFAULT_ROOMS
  } catch {
    return DEFAULT_ROOMS
  }
}

export function saveRooms(rooms: string[]): boolean {
  const ok = safeSetItem(ROOMS_STORAGE_KEY, JSON.stringify(rooms))
  notifyStore()
  return ok
}

export function resetRoomsToDefault() {
  safeRemoveItem(ROOMS_STORAGE_KEY)
  notifyStore()
  return DEFAULT_ROOMS
}

export function findMovieAndShowtime(
  showtimeId: string,
  movies: MovieWithShowtimes[],
): { movie: MovieWithShowtimes; showtime: Showtime } | null {
  for (const movie of movies) {
    const showtime = (movie.showtimes ?? []).find((s) => s.id === showtimeId)
    if (showtime) return { movie, showtime }
  }
  return null
}

// ---------------------------------------------------------------------------
// Bookings & Seats Store
// ---------------------------------------------------------------------------

export function loadBookings(): Booking[] {
  if (!hasStorage()) return []
  try {
    const raw = window.localStorage.getItem(BOOKINGS_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (b): b is Booking =>
        Boolean(b && typeof b === 'object' && typeof b.order_id === 'string' && b.movie && b.showtime && Array.isArray(b.tickets)),
    )
  } catch {
    return []
  }
}

export function saveBookings(bookings: Booking[]) {
  safeSetItem(BOOKINGS_STORAGE_KEY, JSON.stringify(bookings))
  notifyStore()
}

export function appendBooking(booking: Booking) {
  const current = loadBookings()
  const normalized: Booking = {
    ...booking,
    fallback_code: booking.fallback_code ?? fallbackCodeFromOrderId(booking.order_id),
    created_at: booking.created_at ?? new Date().toISOString(),
  }
  saveBookings([normalized, ...current.filter((b) => b.order_id !== normalized.order_id)])
  return normalized
}

export function getClientTakenSeats(showtimeId: string): string[] {
  const baseTaken = isMockId(showtimeId) ? mockTakenSeats(showtimeId) : []
  const booked = loadBookings()
    .filter((b) => b.showtime.id === showtimeId && b.status !== 'cancelled')
    .flatMap((b) => b.tickets.map((t) => t.seat_label))
  return Array.from(new Set([...baseTaken, ...booked]))
}

export function createClientBooking(
  input: CreateBookingInput,
  movies: MovieWithShowtimes[],
): CreateBookingResult {
  const found = findMovieAndShowtime(input.showtime_id, movies)
  if (!found) return { ok: false, error: 'showtime_unavailable' }

  const { movie, showtime } = found
  const taken = new Set(getClientTakenSeats(showtime.id))
  const sortedSeats = sortSeats(input.seat_labels)
  const clash = sortedSeats.filter((s) => taken.has(s))
  if (clash.length > 0) {
    return { ok: false, error: 'seats_taken', takenSeats: [...taken] }
  }

  const existingBookings = loadBookings()
  const orderId = `mock-order-${randomHex(6)}`
  const fallbackCode = generateFallbackCode(existingBookings)
  const { showtimes: _showtimes, ...movieRow } = movie

  const booking: Booking = {
    order_id: orderId,
    fallback_code: fallbackCode,
    status: 'paid',
    total_mzn: showtime.price_mzn * sortedSeats.length,
    buyer_name: input.buyer_name.trim(),
    whatsapp: input.whatsapp,
    email: input.email?.trim() || undefined,
    payment_method: input.payment_method,
    movie: movieRow,
    showtime,
    tickets: sortedSeats.map((seat_label) => ({
      seat_label,
      qr_token: randomHex(20),
      used: false,
    })),
    source: 'mock',
    created_at: new Date().toISOString(),
  }

  appendBooking(booking)
  return { ok: true, booking }
}

// ---------------------------------------------------------------------------
// Staff Scanner Store (/scanner)
// ---------------------------------------------------------------------------

export type ScannerMatch = {
  booking: Booking
  ticket: IssuedTicket
  isDemoSample: boolean
}

function buildDefaultScannerSamples(): Booking[] {
  const { start } = maputoDayBounds()
  const at1715 = new Date(start.getTime() + (17 * 60 + 15) * 60_000).toISOString()
  const at2000 = new Date(start.getTime() + 20 * 60 * 60_000).toISOString()
  return [
    {
      order_id: 'demo-scan-4821',
      fallback_code: 'NM-4821',
      status: 'paid',
      total_mzn: 350,
      buyer_name: 'Ana Machava',
      whatsapp: '841234567',
      payment_method: 'mpesa',
      movie: {
        id: 'mock-mare-vermelha',
        title: 'Maré Vermelha',
        genre: 'Acção · Thriller',
        duration_min: 128,
        rating: 'M/16',
        poster_url: '/movies/mare-vermelha.png',
      },
      showtime: {
        id: 'mock-st-mare-vermelha-1715',
        movie_id: 'mock-mare-vermelha',
        screen_name: 'Sala 1',
        starts_at: at1715,
        format: '2D',
        price_mzn: 350,
      },
      tickets: [
        {
          seat_label: 'C5',
          qr_token: 'nm-demo-qr-mare-vermelha-c5-4821',
          used: false,
        },
      ],
      source: 'mock',
    },
    {
      order_id: 'demo-scan-7390',
      fallback_code: 'NM-7390',
      status: 'paid',
      total_mzn: 900,
      buyer_name: 'Carlos Tembe',
      whatsapp: '862223344',
      payment_method: 'emola',
      movie: {
        id: 'mock-orbita-zero',
        title: 'Órbita Zero',
        genre: 'Ficção Científica',
        duration_min: 141,
        rating: 'M/12',
        poster_url: '/movies/orbita-zero.png',
      },
      showtime: {
        id: 'mock-st-orbita-zero-2100',
        movie_id: 'mock-orbita-zero',
        screen_name: 'Sala 2',
        starts_at: at2000,
        format: '3D',
        price_mzn: 450,
      },
      tickets: [
        {
          seat_label: 'D4',
          qr_token: 'nm-demo-qr-orbita-zero-d4-7390',
          used: true,
          used_at: new Date().toISOString(),
        },
        {
          seat_label: 'D5',
          qr_token: 'nm-demo-qr-orbita-zero-d5-7390',
          used: false,
        },
      ],
      source: 'mock',
    },
  ]
}

export function loadScannerSamples(): Booking[] {
  if (!hasStorage()) return buildDefaultScannerSamples()
  try {
    const raw = window.localStorage.getItem(SCANNER_SAMPLE_KEY)
    if (!raw) {
      const defaults = buildDefaultScannerSamples()
      window.localStorage.setItem(SCANNER_SAMPLE_KEY, JSON.stringify(defaults))
      return defaults
    }
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed) || parsed.length === 0) return buildDefaultScannerSamples()
    return parsed as Booking[]
  } catch {
    return buildDefaultScannerSamples()
  }
}

export function resetScannerSamples() {
  if (!hasStorage()) return buildDefaultScannerSamples()
  const defaults = buildDefaultScannerSamples()
  window.localStorage.setItem(SCANNER_SAMPLE_KEY, JSON.stringify(defaults))
  notifyStore()
  return defaults
}

function normalizeFallbackInput(raw: string) {
  const cleaned = raw.trim().toUpperCase().replace(/\s+/g, '')
  if (/^\d{4}$/.test(cleaned)) return `NM-${cleaned}`
  if (/^NM\d{4}$/.test(cleaned)) return `NM-${cleaned.slice(2)}`
  return cleaned
}

export function lookupTicketForScanner(rawQuery: string): ScannerMatch | null {
  const trimmed = rawQuery.trim()
  if (!trimmed) return null
  const normalizedCode = normalizeFallbackInput(trimmed)

  const searchInList = (list: Booking[], isDemoSample: boolean): ScannerMatch | null => {
    // 1. Exact QR token match
    for (const booking of list) {
      const byToken = booking.tickets.find((t) => t.qr_token === trimmed)
      if (byToken) return { booking, ticket: byToken, isDemoSample }
    }
    // 2. Fallback order code match (e.g. NM-4821)
    for (const booking of list) {
      const code = (booking.fallback_code ?? fallbackCodeFromOrderId(booking.order_id)).toUpperCase()
      if (code === normalizedCode) {
        const nextUnused = booking.tickets.find((t) => !t.used) ?? booking.tickets[0]
        if (nextUnused) return { booking, ticket: nextUnused, isDemoSample }
      }
    }
    return null
  }

  return searchInList(loadBookings(), false) ?? searchInList(loadScannerSamples(), true)
}

export function getSimulatedScanQuery(): string {
  const userBookings = loadBookings()
  for (const b of userBookings) {
    const unused = b.tickets.find((t) => !t.used)
    if (unused) return unused.qr_token
  }
  const samples = loadScannerSamples()
  const unusedSample = samples.flatMap((b) => b.tickets).find((t) => !t.used)
  if (unusedSample) return unusedSample.qr_token
  return userBookings[0]?.tickets[0]?.qr_token ?? samples[0]?.tickets[0]?.qr_token ?? 'NM-4821'
}

export function markTicketAsUsed(qrToken: string): ScannerMatch | null {
  const now = new Date().toISOString()

  const userBookings = loadBookings()
  let updatedMatch: ScannerMatch | null = null
  const nextUser = userBookings.map((b) => {
    if (!b.tickets.some((t) => t.qr_token === qrToken)) return b
    const tickets = b.tickets.map((t) => {
      if (t.qr_token !== qrToken) return t
      const nextTicket = { ...t, used: true, used_at: now }
      updatedMatch = { booking: { ...b, tickets: b.tickets }, ticket: nextTicket, isDemoSample: false }
      return nextTicket
    })
    const updatedBooking = { ...b, tickets }
    if (updatedMatch) updatedMatch = { ...updatedMatch, booking: updatedBooking }
    return updatedBooking
  })

  if (updatedMatch) {
    saveBookings(nextUser)
    return updatedMatch
  }

  const samples = loadScannerSamples()
  const nextSamples = samples.map((b) => {
    if (!b.tickets.some((t) => t.qr_token === qrToken)) return b
    const tickets = b.tickets.map((t) => {
      if (t.qr_token !== qrToken) return t
      const nextTicket = { ...t, used: true, used_at: now }
      updatedMatch = { booking: { ...b, tickets: b.tickets }, ticket: nextTicket, isDemoSample: true }
      return nextTicket
    })
    const updatedBooking = { ...b, tickets }
    if (updatedMatch) updatedMatch = { ...updatedMatch, booking: updatedBooking }
    return updatedBooking
  })

  if (updatedMatch && hasStorage()) {
    window.localStorage.setItem(SCANNER_SAMPLE_KEY, JSON.stringify(nextSamples))
    notifyStore()
  }

  return updatedMatch
}

export function formatScannerTimeSummary(booking: Booking, ticket: IssuedTicket) {
  const dateBanner = formatCheckoutDateBanner(booking.showtime.starts_at)
  const time = formatTime(booking.showtime.starts_at)
  return { dateBanner, time, seat: ticket.seat_label }
}
