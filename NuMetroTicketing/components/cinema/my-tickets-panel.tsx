'use client'

import { useState } from 'react'
import { ArrowLeft, ChevronRight, Ticket as TicketIcon, X } from 'lucide-react'
import { formatDateLabel, formatTime, type Booking } from '@/lib/cinema'
import { Overlay } from './overlay'
import { DigitalTicket, orderReference } from './digital-ticket'

type MyTicketsPanelProps = {
  open: boolean
  bookings: Booking[]
  onClose: () => void
}

export function MyTicketsPanel({ open, bookings, onClose }: MyTicketsPanelProps) {
  const [activeId, setActiveId] = useState<string | null>(null)
  const active = bookings.find((b) => b.order_id === activeId) ?? null

  function close() {
    setActiveId(null)
    onClose()
  }

  return (
    <Overlay open={open} onClose={close} labelledBy="tickets-title" side="right">
      <header className="flex items-center gap-3 border-b px-5 py-4">
        {active && (
          <button
            type="button"
            onClick={() => setActiveId(null)}
            className="grid size-9 place-items-center rounded-full transition-colors hover:bg-secondary"
            aria-label="Voltar à lista de bilhetes"
          >
            <ArrowLeft className="size-4" />
          </button>
        )}
        <h2 id="tickets-title" className="flex-1 font-display text-2xl font-bold uppercase tracking-tight">
          Meus Bilhetes
        </h2>
        <button
          type="button"
          onClick={close}
          className="grid size-9 place-items-center rounded-full transition-colors hover:bg-secondary"
          aria-label="Fechar"
        >
          <X className="size-4" />
        </button>
      </header>

      <div className="flex-1 overflow-y-auto p-5">
        {active ? (
          <DigitalTicket key={active.order_id} booking={active} />
        ) : bookings.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-20 text-center">
            <TicketIcon aria-hidden="true" className="size-10 text-muted-foreground/50" />
            <p className="font-medium">Ainda não tem bilhetes</p>
            <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">
              Escolha um filme do cartaz e uma sessão para comprar o seu primeiro bilhete.
            </p>
            <button
              type="button"
              onClick={close}
              className="mt-2 h-10 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition-all hover:brightness-110"
            >
              Ver cartaz
            </button>
          </div>
        ) : (
          <ul className="flex flex-col gap-3">
            {bookings.map((b) => (
              <li key={b.order_id}>
                <button
                  type="button"
                  onClick={() => setActiveId(b.order_id)}
                  className="flex w-full items-center gap-4 rounded-xl border bg-background p-4 text-left transition-colors hover:border-primary/60"
                >
                  <div className="flex w-14 shrink-0 flex-col items-center rounded-lg bg-primary/15 py-2 text-primary">
                    <span className="font-display text-xl font-bold tabular-nums leading-none">
                      {formatTime(b.showtime.starts_at)}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-lg font-bold uppercase leading-tight">{b.movie.title}</p>
                    <p className="truncate text-xs capitalize text-muted-foreground">
                      {formatDateLabel(b.showtime.starts_at)} · {b.showtime.screen_name} ·{' '}
                      {b.tickets.map((t) => t.seat_label).join(', ')}
                    </p>
                    <p className="mt-1 font-mono text-xs text-muted-foreground">
                      {orderReference(b)}
                      {b.status === 'pending' ? ' · pendente' : ''}
                    </p>
                  </div>
                  <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Overlay>
  )
}
