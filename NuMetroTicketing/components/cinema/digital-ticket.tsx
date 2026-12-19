'use client'

import Image from 'next/image'
import { useRef, useState } from 'react'
import { QRCodeCanvas } from 'qrcode.react'
import { Download } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  fallbackCodeFromOrderId,
  formatDateLabel,
  formatDuration,
  formatMZN,
  formatTime,
  PAYMENT_LABELS,
  posterSrc,
  type Booking,
} from '@/lib/cinema'

export function orderReference(booking: Booking) {
  return booking.fallback_code ?? fallbackCodeFromOrderId(booking.order_id)
}

export function DigitalTicket({ booking }: { booking: Booking }) {
  const qrRef = useRef<HTMLCanvasElement>(null)
  const [activeSeat, setActiveSeat] = useState(booking.tickets[0]?.seat_label)
  const ticket = booking.tickets.find((t) => t.seat_label === activeSeat) ?? booking.tickets[0]

  const time = formatTime(booking.showtime.starts_at)
  const dateLabel = formatDateLabel(booking.showtime.starts_at)
  const reference = orderReference(booking)
  const isPending = booking.status === 'pending'

  if (!ticket) return null

  function handleDownload() {
    const qr = qrRef.current
    if (!qr || !ticket) return
    const canvas = document.createElement('canvas')
    const w = 640
    const h = 1000
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.fillStyle = '#16161a'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#f2b33d'
    ctx.fillRect(0, 0, w, 10)

    ctx.fillStyle = '#f7f6f3'
    ctx.font = 'bold 34px sans-serif'
    ctx.fillText('NU METRO', 48, 80)
    ctx.fillStyle = '#f2b33d'
    ctx.font = '600 18px sans-serif'
    ctx.fillText('MAPUTO', 238, 80)

    ctx.fillStyle = '#f7f6f3'
    ctx.font = 'bold 44px sans-serif'
    ctx.fillText(booking.movie.title.toUpperCase(), 48, 160)

    const rows: [string, string][] = [
      ['Data', dateLabel],
      ['Sessão', `${time} · ${booking.showtime.screen_name} · ${booking.showtime.format}`],
      ['Lugar', ticket.seat_label],
      ['Titular', booking.buyer_name],
      ['Pagamento', `${formatMZN(booking.total_mzn)} · ${PAYMENT_LABELS[booking.payment_method]}${isPending ? ' · pendente' : ''}`],
    ]
    rows.forEach(([label, value], i) => {
      const y = 230 + i * 64
      ctx.fillStyle = '#a3a3ab'
      ctx.font = '16px sans-serif'
      ctx.fillText(label.toUpperCase(), 48, y)
      ctx.fillStyle = '#f7f6f3'
      ctx.font = '600 24px sans-serif'
      ctx.fillText(value, 48, y + 30)
    })

    ctx.setLineDash([10, 10])
    ctx.strokeStyle = '#3a3a42'
    ctx.beginPath()
    ctx.moveTo(32, 580)
    ctx.lineTo(w - 32, 580)
    ctx.stroke()

    ctx.fillStyle = '#ffffff'
    ctx.fillRect(w / 2 - 150, 620, 300, 300)
    ctx.drawImage(qr, w / 2 - 130, 640, 260, 260)

    ctx.fillStyle = '#f7f6f3'
    ctx.font = 'bold 28px monospace'
    ctx.textAlign = 'center'
    ctx.fillText(`${reference} · ${ticket.seat_label}`, w / 2, 965)

    const link = document.createElement('a')
    link.download = `bilhete-${reference}-${ticket.seat_label}.png`
    link.href = canvas.toDataURL('image/png')
    link.click()
  }

  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-4">
      <article
        aria-label={`Bilhete ${reference}, lugar ${ticket.seat_label}`}
        className="overflow-hidden rounded-2xl border bg-background shadow-[0_30px_80px_-30px_var(--color-primary)]"
      >
        <div className="h-1.5 bg-primary" />
        <div className="flex gap-4 p-5">
          <div className="relative aspect-[2/3] w-20 shrink-0 overflow-hidden rounded-md">
            <Image src={posterSrc(booking.movie)} alt="" fill sizes="80px" className="object-cover" />
          </div>
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-widest text-muted-foreground">
              {booking.movie.rating} · {formatDuration(booking.movie.duration_min)}
            </p>
            <h3 className="font-display text-2xl font-bold uppercase leading-tight">{booking.movie.title}</h3>
            <p className="mt-1 text-sm capitalize text-muted-foreground">{dateLabel}</p>
          </div>
        </div>
        <dl className="grid grid-cols-3 gap-3 border-t px-5 py-4 text-sm">
          <div>
            <dt className="text-xs text-muted-foreground">Sessão</dt>
            <dd className="font-semibold tabular-nums">{time}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Sala</dt>
            <dd className="font-semibold">{booking.showtime.screen_name.replace('Sala ', '')}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Lugar</dt>
            <dd className="font-semibold">{ticket.seat_label}</dd>
          </div>
          <div className="col-span-2">
            <dt className="text-xs text-muted-foreground">Titular</dt>
            <dd className="truncate font-semibold">{booking.buyer_name}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Total</dt>
            <dd className="font-semibold">{formatMZN(booking.total_mzn)}</dd>
          </div>
        </dl>

        {booking.tickets.length > 1 && (
          <div className="border-t px-5 py-3">
            <p id={`seats-${booking.order_id}`} className="mb-2 text-xs text-muted-foreground">
              {booking.tickets.length} bilhetes — um QR por lugar
            </p>
            <div role="group" aria-labelledby={`seats-${booking.order_id}`} className="flex flex-wrap gap-1.5">
              {booking.tickets.map((t) => (
                <button
                  key={t.seat_label}
                  type="button"
                  onClick={() => setActiveSeat(t.seat_label)}
                  aria-pressed={t.seat_label === ticket.seat_label}
                  className={cn(
                    'rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors',
                    t.seat_label === ticket.seat_label
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'hover:border-primary/60',
                  )}
                >
                  {t.seat_label}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="relative border-t border-dashed px-5 pb-6 pt-6">
          <span aria-hidden="true" className="absolute -left-3 -top-3 size-6 rounded-full bg-card" />
          <span aria-hidden="true" className="absolute -right-3 -top-3 size-6 rounded-full bg-card" />
          <div className="flex flex-col items-center gap-3">
            {isPending ? (
              <p className="rounded-full bg-primary/15 px-3 py-1 text-xs font-semibold text-primary">
                Pagamento pendente
              </p>
            ) : ticket.used ? (
              <p className="rounded-full bg-destructive/15 px-3 py-1 text-xs font-semibold text-destructive">
                Bilhete Utilizado
              </p>
            ) : null}
            <div className="rounded-xl bg-foreground p-3">
              <QRCodeCanvas
                ref={qrRef}
                value={ticket.qr_token}
                size={176}
                level="M"
                bgColor="#ffffff"
                fgColor="#111114"
                role="img"
                aria-label={`Código QR do lugar ${ticket.seat_label}`}
              />
            </div>
            <div className="flex flex-col items-center gap-1 rounded-lg border bg-secondary/45 px-4 py-2 text-center">
              <span className="text-[11px] uppercase tracking-wider text-muted-foreground">
                Código manual de entrada
              </span>
              <p className="font-mono text-xl font-bold tracking-widest text-primary">
                {reference}
              </p>
              <span className="text-xs text-muted-foreground">Cadeira {ticket.seat_label}</span>
            </div>
            <p className="text-center text-xs text-muted-foreground">
              Mostre o QR ou indique o código {reference} à entrada da sala. Chegue 15 minutos antes.
            </p>
          </div>
        </div>
      </article>
      <button
        type="button"
        onClick={handleDownload}
        className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 font-semibold text-primary-foreground transition-all hover:brightness-110"
      >
        <Download aria-hidden="true" className="size-4" />
        Descarregar bilhete {booking.tickets.length > 1 ? ticket.seat_label : ''}
      </button>
    </div>
  )
}
