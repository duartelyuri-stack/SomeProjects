'use server'

import { randomBytes } from 'node:crypto'
import { getAdminClient, getPublicClient } from './supabase/server'
import { buildMockCatalog, isMockId, mockTakenSeats } from './mock-data'
import {
  fallbackCodeFromOrderId,
  MAX_SEATS,
  maputoDayBounds,
  PAYMENT_METHODS,
  SEAT_LABEL_PATTERN,
  sortSeats,
  WHATSAPP_PATTERN,
  type Booking,
  type Catalog,
  type CreateBookingInput,
  type CreateBookingResult,
  type Movie,
  type MovieWithShowtimes,
  type Showtime,
} from './cinema'

const MOVIE_COLUMNS = 'id, title, genre, duration_min, rating, poster_url'
const SHOWTIME_COLUMNS = 'id, movie_id, screen_name, starts_at, format, price_mzn'
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Today's remaining sessions. Falls back to mock data until Supabase is configured and seeded. */
export async function getCatalog(): Promise<Catalog> {
  const supabase = getPublicClient()
  if (!supabase) return buildMockCatalog()

  const { end } = maputoDayBounds()
  const { data, error } = await supabase
    .from('movies')
    .select(`${MOVIE_COLUMNS}, showtimes(${SHOWTIME_COLUMNS})`)
    .gte('showtimes.starts_at', new Date().toISOString())
    .lt('showtimes.starts_at', end.toISOString())
    .order('title')
    .order('starts_at', { referencedTable: 'showtimes' })

  if (error || !data || data.length === 0) {
    if (error) console.warn('[tickets] Supabase catalog unavailable, using mock data:', error.message)
    return buildMockCatalog()
  }

  const movies = (data as MovieWithShowtimes[]).sort(
    (a, b) => Number(b.showtimes.length > 0) - Number(a.showtimes.length > 0),
  )
  return { source: 'supabase', movies }
}

/** Seat labels already sold for a showtime. */
export async function getTakenSeats(showtimeId: string): Promise<string[]> {
  if (typeof showtimeId !== 'string') return []
  if (isMockId(showtimeId)) return mockTakenSeats(showtimeId)
  if (!UUID_PATTERN.test(showtimeId)) return []

  const supabase = getAdminClient()
  if (!supabase) return []

  const { data, error } = await supabase.from('tickets').select('seat_label').eq('showtime_id', showtimeId)
  if (error) {
    console.error('[tickets] Failed to load taken seats:', error.message)
    throw new Error('Não foi possível carregar os lugares.')
  }
  return data.map((row) => row.seat_label as string)
}

function parseInput(input: CreateBookingInput): CreateBookingInput | null {
  if (!input || typeof input !== 'object') return null
  const { showtime_id, seat_labels, buyer_name, whatsapp, payment_method } = input
  if (typeof showtime_id !== 'string' || showtime_id.length > 100) return null
  if (!Array.isArray(seat_labels) || seat_labels.length < 1 || seat_labels.length > MAX_SEATS) return null
  if (!seat_labels.every((s) => typeof s === 'string' && SEAT_LABEL_PATTERN.test(s))) return null
  if (new Set(seat_labels).size !== seat_labels.length) return null
  if (typeof buyer_name !== 'string') return null
  const name = buyer_name.trim()
  if (name.length < 3 || name.length > 120) return null
  if (typeof whatsapp !== 'string' || !WHATSAPP_PATTERN.test(whatsapp)) return null
  if (!PAYMENT_METHODS.includes(payment_method)) return null
  return { showtime_id, seat_labels: sortSeats(seat_labels), buyer_name: name, whatsapp, payment_method }
}

/**
 * Creates an order plus one ticket per seat. Prices are always read server-side.
 * Real orders start as `pending`; mark them `paid` from your payment provider's verified callback.
 */
export async function createBooking(rawInput: CreateBookingInput): Promise<CreateBookingResult> {
  const input = parseInput(rawInput)
  if (!input) return { ok: false, error: 'invalid_input' }

  if (isMockId(input.showtime_id)) return createMockBooking(input)
  if (!UUID_PATTERN.test(input.showtime_id)) return { ok: false, error: 'invalid_input' }

  const supabase = getAdminClient()
  if (!supabase) return { ok: false, error: 'unavailable' }

  const { data: rows, error } = await supabase.rpc('create_order', {
    p_showtime_id: input.showtime_id,
    p_seat_labels: input.seat_labels,
    p_buyer_name: input.buyer_name,
    p_whatsapp: input.whatsapp,
    p_payment_method: input.payment_method,
  })

  if (error) {
    if (error.code === '23505') {
      const takenSeats = await getTakenSeats(input.showtime_id).catch(() => [])
      return { ok: false, error: 'seats_taken', takenSeats }
    }
    if (error.message.includes('showtime_')) return { ok: false, error: 'showtime_unavailable' }
    console.error('[tickets] create_order failed:', error.message)
    return { ok: false, error: 'unavailable' }
  }

  const created = rows as { order_id: string; total_mzn: number; status: Booking['status']; seat_label: string; qr_token: string }[]
  if (!created?.length) return { ok: false, error: 'unavailable' }

  const { data: showtime, error: showtimeError } = await supabase
    .from('showtimes')
    .select(`${SHOWTIME_COLUMNS}, movie:movies(${MOVIE_COLUMNS})`)
    .eq('id', input.showtime_id)
    .single()

  if (showtimeError || !showtime) {
    console.error('[tickets] Order created but showtime lookup failed:', showtimeError?.message)
    return { ok: false, error: 'unavailable' }
  }

  const { movie, ...showtimeRow } = showtime as unknown as Showtime & { movie: Movie }

  return {
    ok: true,
    booking: {
      order_id: created[0].order_id,
      status: created[0].status,
      total_mzn: created[0].total_mzn,
      buyer_name: input.buyer_name,
      whatsapp: input.whatsapp,
      payment_method: input.payment_method,
      movie,
      showtime: showtimeRow,
      tickets: sortSeats(created.map((r) => r.seat_label)).map((seat) => ({
        seat_label: seat,
        qr_token: created.find((r) => r.seat_label === seat)!.qr_token,
      })),
      source: 'supabase',
    },
  }
}

function createMockBooking(input: CreateBookingInput): CreateBookingResult {
  const catalog = buildMockCatalog()
  const movie = catalog.movies.find((m) => m.showtimes.some((s) => s.id === input.showtime_id))
  const showtime = movie?.showtimes.find((s) => s.id === input.showtime_id)
  if (!movie || !showtime) return { ok: false, error: 'showtime_unavailable' }

  const taken = new Set(mockTakenSeats(showtime.id))
  const clash = input.seat_labels.filter((s) => taken.has(s))
  if (clash.length) return { ok: false, error: 'seats_taken', takenSeats: [...taken] }

  const { showtimes: _showtimes, ...movieRow } = movie
  const orderId = `mock-order-${randomBytes(6).toString('hex')}`
  return {
    ok: true,
    booking: {
      order_id: orderId,
      fallback_code: fallbackCodeFromOrderId(orderId),
      status: 'paid',
      total_mzn: showtime.price_mzn * input.seat_labels.length,
      buyer_name: input.buyer_name,
      whatsapp: input.whatsapp,
      payment_method: input.payment_method,
      movie: movieRow,
      showtime,
      tickets: input.seat_labels.map((seat_label) => ({
        seat_label,
        qr_token: randomBytes(24).toString('hex'),
      })),
      source: 'mock',
    },
  }
}
