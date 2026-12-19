'use client'

import { useEffect, useMemo, useState } from 'react'
import type { Booking, Catalog, MovieWithShowtimes, Showtime } from '@/lib/cinema'
import {
  getSavedCatalogMovies,
  loadBookings,
  loadEffectiveCatalogMovies,
  subscribeDemoStore,
} from '@/lib/demo-store'
import { SiteHeader } from './site-header'
import { Hero } from './hero'
import { MovieGrid } from './movie-grid'
import { BookingDialog } from './booking-dialog'
import { MyTicketsPanel } from './my-tickets-panel'
import { SiteFooter } from './site-footer'

type Session = { movie: MovieWithShowtimes; showtime: Showtime }

export function CinemaApp({ catalog }: { catalog: Catalog }) {
  const [query, setQuery] = useState('')
  const [session, setSession] = useState<Session | null>(null)
  const [movies, setMovies] = useState<MovieWithShowtimes[]>(catalog.movies)
  const [hasLocalCatalog, setHasLocalCatalog] = useState(false)
  const [bookings, setBookings] = useState<Booking[]>([])
  const [ticketsOpen, setTicketsOpen] = useState(false)

  useEffect(() => {
    const sync = () => {
      const saved = getSavedCatalogMovies()
      setHasLocalCatalog(saved !== null)
      setMovies(loadEffectiveCatalogMovies(catalog.movies))
      setBookings(loadBookings())
    }
    sync()
    return subscribeDemoStore(sync)
  }, [catalog.movies])

  const inTheaters = useMemo(
    () => movies.filter((m) => (m.visibility ?? 'em_cartaz') === 'em_cartaz'),
    [movies],
  )

  const comingSoon = useMemo(
    () => movies.filter((m) => m.visibility === 'em_breve'),
    [movies],
  )

  const featured = useMemo(
    () =>
      inTheaters.find((m) => m.is_featured) ??
      inTheaters.find((m) => m.showtimes.length > 0) ??
      inTheaters[0] ??
      null,
    [inTheaters],
  )

  const filteredInTheaters = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return inTheaters
    return inTheaters.filter(
      (m) => m.title.toLowerCase().includes(q) || m.genre.toLowerCase().includes(q),
    )
  }, [query, inTheaters])

  const filteredComingSoon = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return comingSoon
    return comingSoon.filter(
      (m) => m.title.toLowerCase().includes(q) || m.genre.toLowerCase().includes(q),
    )
  }, [query, comingSoon])

  const soldSeats = useMemo(() => {
    const map: Record<string, string[]> = {}
    for (const b of bookings) {
      map[b.showtime.id] = [...(map[b.showtime.id] ?? []), ...b.tickets.map((t) => t.seat_label)]
    }
    return map
  }, [bookings])

  const openSession = (movie: MovieWithShowtimes, showtime: Showtime) => setSession({ movie, showtime })

  return (
    <>
      <SiteHeader
        query={query}
        onQueryChange={setQuery}
        ticketCount={bookings.length}
        onOpenTickets={() => setTicketsOpen(true)}
      />
      <main>
        {featured && <Hero movie={featured} onSelectShowtime={openSession} />}
        <MovieGrid
          movies={filteredInTheaters}
          comingSoonMovies={filteredComingSoon}
          query={query}
          onSelectShowtime={openSession}
        />
      </main>
      <SiteFooter />

      {session && (
        <BookingDialog
          key={session.showtime.id}
          movie={session.movie}
          showtime={session.showtime}
          catalogMovies={movies}
          useClientStore={catalog.source === 'mock' || hasLocalCatalog}
          soldSeats={soldSeats[session.showtime.id] ?? []}
          onClose={() => setSession(null)}
          onPurchased={() => setBookings(loadBookings())}
          onOpenTickets={() => {
            setSession(null)
            setTicketsOpen(true)
          }}
        />
      )}
      <MyTicketsPanel open={ticketsOpen} bookings={bookings} onClose={() => setTicketsOpen(false)} />
    </>
  )
}
