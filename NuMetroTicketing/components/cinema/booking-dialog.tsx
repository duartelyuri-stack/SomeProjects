'use client'

import Image from 'next/image'
import { useEffect, useMemo, useState } from 'react'
import useSWR from 'swr'
import { ArrowLeft, CheckCircle2, Clock3, Loader2, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  formatDateLabel,
  formatDuration,
  formatMZN,
  formatTime,
  MAX_SEATS,
  posterSrc,
  SEAT_HOLD_SECONDS,
  sortSeats,
  type Booking,
  type CreateBookingError,
  type MovieWithShowtimes,
  type Showtime,
} from '@/lib/cinema'
import { createBooking, getTakenSeats } from '@/lib/tickets'
import { createClientBooking, getClientTakenSeats } from '@/lib/demo-store'
import { Overlay } from './overlay'
import { SeatMap } from './seat-map'
import { CheckoutForm, type CheckoutData } from './checkout-form'
import { DigitalTicket } from './digital-ticket'

type Step = 'seats' | 'checkout' | 'confirmed'

const STEPS: { id: Step; label: string }[] = [
  { id: 'seats', label: 'Lugares' },
  { id: 'checkout', label: 'Pagamento' },
  { id: 'confirmed', label: 'Bilhete' },
]

const BOOKING_ERRORS: Record<CreateBookingError, string> = {
  invalid_input: 'Verifique os dados e tente novamente.',
  seats_taken: 'Alguns lugares acabaram de ser vendidos. Escolha outros lugares.',
  showtime_unavailable: 'Esta sessão já não está disponível.',
  unavailable: 'Não foi possível concluir a compra. Tente novamente dentro de instantes.',
}

type BookingDialogProps = {
  movie: MovieWithShowtimes
  showtime: Showtime
  catalogMovies: MovieWithShowtimes[]
  useClientStore: boolean
  soldSeats: string[]
  onClose: () => void
  onPurchased: (booking: Booking) => void
  onOpenTickets: () => void
}

export function BookingDialog({
  movie,
  showtime,
  catalogMovies,
  useClientStore,
  soldSeats,
  onClose,
  onPurchased,
  onOpenTickets,
}: BookingDialogProps) {
  const [step, setStep] = useState<Step>('seats')
  const [selected, setSelected] = useState<string[]>([])
  const [booking, setBooking] = useState<Booking | null>(null)
  const [notice, setNotice] = useState('')
  const [holdSecondsLeft, setHoldSecondsLeft] = useState(SEAT_HOLD_SECONDS - 1)
  const [isPaying, setIsPaying] = useState(false)

  const {
    data: takenSeats,
    error: seatsError,
    mutate: refreshSeats,
  } = useSWR(['taken-seats', showtime.id, useClientStore ? 'local' : 'server'], ([, id]) =>
    useClientStore ? Promise.resolve(getClientTakenSeats(id)) : getTakenSeats(id),
  )

  const occupied = useMemo(() => new Set([...(takenSeats ?? []), ...soldSeats]), [takenSeats, soldSeats])

  useEffect(() => {
    if (step !== 'checkout') return
    const timer = window.setInterval(() => {
      setHoldSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer)
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => window.clearInterval(timer)
  }, [step])

  useEffect(() => {
    if (step === 'checkout' && holdSecondsLeft === 0 && !isPaying) {
      setSelected([])
      setNotice('O tempo de reserva de 5 minutos expirou. Os lugares foram libertados — selecione novamente.')
      setStep('seats')
    }
  }, [step, holdSecondsLeft, isPaying])

  const time = formatTime(showtime.starts_at)
  const dateLabel = formatDateLabel(showtime.starts_at)
  const price = showtime.price_mzn
  const total = selected.length * price
  const stepIndex = STEPS.findIndex((s) => s.id === step)

  function toggleSeat(seat: string) {
    if (selected.includes(seat)) {
      setNotice('')
      setSelected(selected.filter((s) => s !== seat))
      return
    }
    if (selected.length >= MAX_SEATS) {
      setNotice(`Pode reservar no máximo ${MAX_SEATS} lugares por compra.`)
      return
    }
    setNotice('')
    setSelected(sortSeats([...selected, seat]))
  }

  function proceedToCheckout() {
    if (selected.length === 0) return
    setNotice('')
    setHoldSecondsLeft(SEAT_HOLD_SECONDS - 1)
    setStep('checkout')
  }

  async function handlePay(data: CheckoutData): Promise<string | null> {
    const input = {
      showtime_id: showtime.id,
      seat_labels: selected,
      buyer_name: data.name,
      whatsapp: data.phone,
      email: data.email,
      payment_method: data.method,
    }

    const result = useClientStore
      ? createClientBooking(input, catalogMovies)
      : await createBooking(input)

    if (!result.ok) {
      if (result.error === 'seats_taken') {
        const taken = new Set(result.takenSeats ?? [])
        await refreshSeats(result.takenSeats, { revalidate: true })
        setSelected((prev) => prev.filter((s) => !taken.has(s)))
        setNotice(BOOKING_ERRORS.seats_taken)
        setStep('seats')
        return null
      }
      return BOOKING_ERRORS[result.error]
    }

    const paidBooking: Booking = {
      ...result.booking,
      status: 'paid',
    }

    setBooking(paidBooking)
    onPurchased(paidBooking)
    setStep('confirmed')
    return null
  }

  const isPending = booking?.status === 'pending'

  return (
    <Overlay open onClose={onClose} labelledBy="booking-title">
      <header className="flex items-center gap-3 border-b px-4 py-3 sm:px-6">
        {step === 'checkout' ? (
          <button
            type="button"
            disabled={isPaying}
            onClick={() => setStep('seats')}
            className="grid size-9 shrink-0 place-items-center rounded-full transition-colors hover:bg-secondary disabled:opacity-40"
            aria-label="Voltar à escolha de lugares"
          >
            <ArrowLeft className="size-4" />
          </button>
        ) : null}
        <div className="min-w-0 flex-1">
          <h2 id="booking-title" className="truncate font-display text-xl font-bold uppercase tracking-tight">
            {movie.title}
          </h2>
          <p className="truncate text-xs capitalize text-muted-foreground">
            {dateLabel} · {time} · {showtime.screen_name} · {showtime.format}
          </p>
        </div>
        <ol className="hidden items-center gap-2 text-xs md:flex" aria-label="Passos da compra">
          {STEPS.map((s, i) => (
            <li key={s.id} className="flex items-center gap-2">
              <span
                aria-current={i === stepIndex ? 'step' : undefined}
                className={cn(
                  'flex items-center gap-1.5 rounded-full px-2.5 py-1 font-medium',
                  i === stepIndex && 'bg-primary text-primary-foreground',
                  i < stepIndex && 'text-primary',
                  i > stepIndex && 'text-muted-foreground',
                )}
              >
                {i + 1}. {s.label}
              </span>
              {i < STEPS.length - 1 && <span aria-hidden="true" className="h-px w-4 bg-border" />}
            </li>
          ))}
        </ol>
        <button
          type="button"
          onClick={onClose}
          className="grid size-9 shrink-0 place-items-center rounded-full transition-colors hover:bg-secondary"
          aria-label="Fechar"
        >
          <X className="size-4" />
        </button>
      </header>

      <div className="flex-1 overflow-y-auto">
        {step === 'seats' && (
          <div className="px-3 py-8 sm:px-6">
            {notice && (
              <p
                role="alert"
                className="mx-auto mb-6 max-w-xl rounded-xl border border-primary/40 bg-primary/10 px-4 py-3 text-center text-sm font-medium text-primary"
              >
                {notice}
              </p>
            )}
            {seatsError ? (
              <div className="flex flex-col items-center gap-3 py-16 text-center" role="alert">
                <p className="text-sm text-muted-foreground">Não foi possível carregar os lugares desta sessão.</p>
                <button
                  type="button"
                  onClick={() => refreshSeats()}
                  className="h-10 rounded-full border px-5 text-sm font-medium transition-colors hover:border-primary hover:text-primary"
                >
                  Tentar novamente
                </button>
              </div>
            ) : takenSeats === undefined ? (
              <p className="flex items-center justify-center gap-2 py-20 text-sm text-muted-foreground" role="status">
                <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                A carregar lugares…
              </p>
            ) : (
              <SeatMap occupied={occupied} selected={selected} onToggle={toggleSeat} />
            )}
          </div>
        )}

        {step === 'checkout' && (
          <div className="grid gap-8 px-4 py-8 sm:px-6 md:grid-cols-[1fr_280px]">
            <CheckoutForm
              showtime={showtime}
              seats={selected}
              total={total}
              holdSecondsLeft={holdSecondsLeft}
              onProcessingChange={setIsPaying}
              onSubmit={handlePay}
            />
            <OrderSummary
              movie={movie}
              showtime={showtime}
              dateLabel={dateLabel}
              time={time}
              seats={selected}
              total={total}
            />
          </div>
        )}

        {step === 'confirmed' && booking && (
          <div className="flex flex-col items-center gap-6 px-4 py-8 sm:px-6">
            <div className="flex flex-col items-center gap-2 text-center" role="status">
              {isPending ? (
                <Clock3 aria-hidden="true" className="size-10 text-primary" />
              ) : (
                <CheckCircle2 aria-hidden="true" className="size-10 text-primary" />
              )}
              <h3 className="font-display text-3xl font-bold uppercase tracking-tight text-balance">
                {isPending ? 'Reserva registada' : 'Pagamento Confirmado'}
              </h3>
              <p className="max-w-md text-sm leading-relaxed text-muted-foreground text-pretty">
                Confirmação enviada por Email/WhatsApp. Lembrete automático 2 horas antes da sessão. Alteração de
                sessão gratuita até 2h antes do filme.
              </p>
              <span className="rounded-full border border-border bg-secondary/70 px-3 py-1 text-xs text-muted-foreground">
                Protótipo de Demonstração
              </span>
            </div>
            <DigitalTicket booking={booking} />
            <div className="flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={onOpenTickets}
                className="h-10 rounded-full border px-5 text-sm font-medium transition-colors hover:border-primary hover:text-primary"
              >
                Ver Meus Bilhetes
              </button>
              <button
                type="button"
                onClick={onClose}
                className="h-10 rounded-full px-5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                Voltar ao cartaz
              </button>
            </div>
          </div>
        )}
      </div>

      {step === 'seats' && (
        <div className="sticky bottom-0 border-t bg-card/95 px-4 py-4 backdrop-blur sm:px-6">
          <p className="sr-only" aria-live="polite">
            {selected.length > 0
              ? `${selected.length} lugares selecionados: ${selected.join(', ')}. Total ${formatMZN(total)}.`
              : 'Nenhum lugar selecionado.'}
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <div className="min-w-0 flex-1">
              <p className="text-xs text-muted-foreground">
                {selected.length === 0
                  ? 'Selecione os seus lugares'
                  : `${selected.length} × ${formatMZN(price)} por bilhete`}
              </p>
              <div className="mt-1 flex flex-wrap gap-1.5">
                {selected.length === 0 ? (
                  <span className="text-sm text-muted-foreground/70">—</span>
                ) : (
                  selected.map((s) => (
                    <span
                      key={s}
                      className="rounded-md bg-primary/15 px-2 py-0.5 text-xs font-semibold text-primary"
                    >
                      {s}
                    </span>
                  ))
                )}
              </div>
            </div>
            <div className="text-right">
              <p className="text-xs text-muted-foreground">Total</p>
              <p className="font-display text-2xl font-bold tabular-nums">{formatMZN(total)}</p>
            </div>
            <button
              type="button"
              disabled={selected.length === 0}
              onClick={proceedToCheckout}
              className="h-12 w-full rounded-xl bg-primary px-8 font-semibold text-primary-foreground transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
            >
              Continuar
            </button>
          </div>
        </div>
      )}
    </Overlay>
  )
}

function OrderSummary({
  movie,
  showtime,
  dateLabel,
  time,
  seats,
  total,
}: {
  movie: MovieWithShowtimes
  showtime: Showtime
  dateLabel: string
  time: string
  seats: string[]
  total: number
}) {
  return (
    <aside aria-label="Resumo do pedido" className="h-fit rounded-xl border bg-background p-4 md:sticky md:top-0">
      <div className="flex gap-3">
        <div className="relative aspect-[2/3] w-16 shrink-0 overflow-hidden rounded-md">
          <Image src={posterSrc(movie)} alt="" fill sizes="64px" className="object-cover" />
        </div>
        <div className="min-w-0">
          <p className="font-display text-lg font-bold uppercase leading-tight">{movie.title}</p>
          <p className="text-xs text-muted-foreground">
            {movie.rating} · {formatDuration(movie.duration_min)}
          </p>
        </div>
      </div>
      <dl className="mt-4 flex flex-col gap-2 border-t pt-4 text-sm">
        <SummaryRow label="Data" value={<span className="capitalize">{dateLabel}</span>} />
        <SummaryRow label="Sessão" value={`${time} · ${showtime.screen_name}`} />
        <SummaryRow label="Lugares" value={seats.join(', ')} />
        <SummaryRow label="Bilhetes" value={`${seats.length} × ${formatMZN(showtime.price_mzn)}`} />
      </dl>
      <div className="mt-4 flex items-baseline justify-between border-t pt-4">
        <span className="text-sm text-muted-foreground">Total</span>
        <span className="font-display text-2xl font-bold text-primary">{formatMZN(total)}</span>
      </div>
    </aside>
  )
}

function SummaryRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  )
}
