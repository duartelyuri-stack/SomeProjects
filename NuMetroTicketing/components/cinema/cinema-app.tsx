'use client'

import { useMemo, useState } from 'react'
import type { Booking, Catalog, MovieWithShowtimes, Showtime } from '@/lib/cinema'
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
  const [bookings, setBookings] = useState<Booking[]>([])
  const [ticketsOpen, setTicketsOpen] = useState(false)

  const featured = catalog.movies[0] ?? null

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return catalog.movies
    return catalog.movies.filter(
      (m) => m.title.toLowerCase().includes(q) || m.genre.toLowerCase().includes(q),
    )
  }, [query, catalog.movies])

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
        <MovieGrid movies={filtered} query={query} onSelectShowtime={openSession} />
      </main>
      <SiteFooter />

      {session && (
        <BookingDialog
          key={session.showtime.id}
          movie={session.movie}
          showtime={session.showtime}
          soldSeats={soldSeats[session.showtime.id] ?? []}
          onClose={() => setSession(null)}
          onPurchased={(b) => setBookings((prev) => [b, ...prev])}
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
