'use client'

import { useEffect, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  QrCode,
  RotateCcw,
  ScanLine,
  Search,
  ShieldAlert,
  Ticket,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { fallbackCodeFromOrderId, formatCheckoutDateBanner, formatTime } from '@/lib/cinema'
import {
  getSimulatedScanQuery,
  lookupTicketForScanner,
  markTicketAsUsed,
  resetScannerSamples,
  subscribeDemoStore,
  type ScannerMatch,
} from '@/lib/demo-store'

type ScanState =
  | { status: 'idle' }
  | { status: 'found'; match: ScannerMatch; justMarked?: boolean }
  | { status: 'not_found'; query: string }

export default function ScannerPage() {
  const [mounted, setMounted] = useState(false)
  const [manualCode, setManualCode] = useState('')
  const [scanState, setScanState] = useState<ScanState>({ status: 'idle' })
  const [lastQuery, setLastQuery] = useState<string>('')

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    return subscribeDemoStore(() => {
      if (lastQuery) {
        const refreshed = lookupTicketForScanner(lastQuery)
        if (refreshed) {
          setScanState((prev) => ({
            status: 'found',
            match: refreshed,
            justMarked: prev.status === 'found' ? prev.justMarked : false,
          }))
        }
      }
    })
  }, [lastQuery])

  function runLookup(query: string) {
    const trimmed = query.trim()
    if (!trimmed) return
    setLastQuery(trimmed)
    const match = lookupTicketForScanner(trimmed)
    if (!match) {
      setScanState({ status: 'not_found', query: trimmed })
      return
    }
    setScanState({ status: 'found', match, justMarked: false })
  }

  function handleSimulateQr() {
    const query = getSimulatedScanQuery()
    setManualCode('')
    runLookup(query)
  }

  function handleManualSubmit(e: React.FormEvent) {
    e.preventDefault()
    runLookup(manualCode)
  }

  function handleMarkUsed() {
    if (scanState.status !== 'found') return
    const updated = markTicketAsUsed(scanState.match.ticket.qr_token)
    if (updated) {
      setScanState({ status: 'found', match: updated, justMarked: true })
    }
  }

  function handleResetDemo() {
    resetScannerSamples()
    setScanState({ status: 'idle' })
    setManualCode('')
    setLastQuery('')
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b bg-card/60 px-4 py-4 backdrop-blur">
        <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="grid size-10 place-items-center rounded-xl bg-primary/15 text-primary">
              <ScanLine aria-hidden="true" className="size-5" />
            </div>
            <div>
              <p className="font-display text-xl font-extrabold uppercase leading-none tracking-tight">
                Nu Metro <span className="text-primary">Scanner</span>
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">Controlo de entrada na sala</p>
            </div>
          </div>
          <span className="rounded-full border border-border bg-secondary/70 px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
            Protótipo de Demonstração
          </span>
        </div>
      </header>

      <main className="mx-auto flex max-w-xl flex-col gap-6 px-4 py-6 sm:py-8">
        {!mounted ? (
          <section className="rounded-2xl border bg-card p-6 text-center text-sm text-muted-foreground shadow-lg">
            A carregar scanner…
          </section>
        ) : (
          <>
            <section className="rounded-2xl border bg-card p-5 shadow-lg">
          <button
            type="button"
            onClick={handleSimulateQr}
            className="flex h-16 w-full items-center justify-center gap-3 rounded-xl bg-primary px-6 font-display text-xl font-bold uppercase tracking-wide text-primary-foreground transition-all hover:brightness-110 active:scale-[0.99]"
          >
            <QrCode aria-hidden="true" className="size-6" />
            Simular Leitura QR
          </button>

          <div className="my-5 flex items-center gap-3 text-xs uppercase tracking-widest text-muted-foreground">
            <span className="h-px flex-1 bg-border" />
            <span>ou código manual</span>
            <span className="h-px flex-1 bg-border" />
          </div>

          <form onSubmit={handleManualSubmit} className="flex flex-col gap-3 sm:flex-row">
            <label htmlFor="fallback-code-input" className="sr-only">
              Código manual do bilhete
            </label>
            <input
              id="fallback-code-input"
              type="text"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value.toUpperCase())}
              placeholder="Ex.: NM-4821"
              autoCapitalize="characters"
              autoComplete="off"
              className="h-14 flex-1 rounded-xl border bg-secondary/60 px-4 font-mono text-lg font-semibold uppercase tracking-widest text-foreground placeholder:font-sans placeholder:text-sm placeholder:font-normal placeholder:tracking-normal placeholder:text-muted-foreground focus:border-primary focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex h-14 shrink-0 items-center justify-center gap-2 rounded-xl border border-primary/40 bg-secondary px-6 font-semibold text-foreground transition-colors hover:border-primary hover:bg-primary hover:text-primary-foreground"
            >
              <Search aria-hidden="true" className="size-4" />
              Verificar
            </button>
          </form>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <div className="flex flex-wrap items-center gap-2">
              <span>Testar:</span>
              <button
                type="button"
                onClick={() => {
                  setManualCode('NM-4821')
                  runLookup('NM-4821')
                }}
                className="rounded-md border bg-background px-2 py-1 font-mono font-semibold text-foreground transition-colors hover:border-primary hover:text-primary"
              >
                NM-4821
              </button>
              <button
                type="button"
                onClick={() => {
                  setManualCode('NM-7390')
                  runLookup('NM-7390')
                }}
                className="rounded-md border bg-background px-2 py-1 font-mono font-semibold text-foreground transition-colors hover:border-primary hover:text-primary"
              >
                NM-7390
              </button>
            </div>
            <button
              type="button"
              onClick={handleResetDemo}
              className="inline-flex items-center gap-1 text-muted-foreground transition-colors hover:text-foreground"
            >
              <RotateCcw aria-hidden="true" className="size-3" />
              Repor testes
            </button>
          </div>
        </section>

        {scanState.status === 'idle' && (
          <section className="flex flex-col items-center gap-3 rounded-2xl border border-dashed bg-card/40 px-6 py-12 text-center">
            <Ticket aria-hidden="true" className="size-10 text-muted-foreground/50" />
            <p className="font-medium">Pronto para validar entradas</p>
            <p className="max-w-xs text-sm text-muted-foreground">
              Toque em &ldquo;Simular Leitura QR&rdquo; ou introduza o código de 6 caracteres (ex.: NM-4821) de um
              bilhete emitido.
            </p>
          </section>
        )}

        {scanState.status === 'not_found' && (
          <section
            role="alert"
            className="flex flex-col gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-6"
          >
            <div className="flex items-center gap-3 text-amber-400">
              <AlertTriangle aria-hidden="true" className="size-7 shrink-0" />
              <h2 className="font-display text-2xl font-bold uppercase tracking-tight">Bilhete não encontrado</h2>
            </div>
            <p className="text-sm text-foreground/85">
              Nenhum bilhete corresponde a <span className="font-mono font-semibold">{scanState.query}</span>.
              Confirme o código com o cliente.
            </p>
          </section>
        )}

        {scanState.status === 'found' && (
          <ScannerResultCard
            match={scanState.match}
            justMarked={Boolean(scanState.justMarked)}
            onMarkUsed={handleMarkUsed}
            onSelectTicket={(token) => runLookup(token)}
          />
        )}
          </>
        )}
      </main>
    </div>
  )
}

function ScannerResultCard({
  match,
  justMarked,
  onMarkUsed,
  onSelectTicket,
}: {
  match: ScannerMatch
  justMarked: boolean
  onMarkUsed: () => void
  onSelectTicket: (qrToken: string) => void
}) {
  const { booking, ticket } = match
  const time = formatTime(booking.showtime.starts_at)
  const dateBanner = formatCheckoutDateBanner(booking.showtime.starts_at)
  const fallback = booking.fallback_code ?? fallbackCodeFromOrderId(booking.order_id)
  const isUsed = Boolean(ticket.used)

  return (
    <section
      role="status"
      aria-live="polite"
      className={cn(
        'flex flex-col gap-5 rounded-2xl border-2 p-6 shadow-xl',
        isUsed
          ? 'border-destructive bg-destructive/15'
          : 'border-emerald-500 bg-emerald-500/10',
      )}
    >
      <div className="flex items-start gap-3">
        {isUsed ? (
          <ShieldAlert aria-hidden="true" className="mt-0.5 size-8 shrink-0 text-destructive" />
        ) : (
          <CheckCircle2 aria-hidden="true" className="mt-0.5 size-8 shrink-0 text-emerald-400" />
        )}
        <div className="min-w-0 flex-1">
          <h2
            className={cn(
              'font-display text-2xl font-extrabold uppercase tracking-tight sm:text-3xl',
              isUsed ? 'text-destructive' : 'text-emerald-400',
            )}
          >
            {isUsed
              ? 'Bilhete Já Utilizado'
              : `Válido — Cadeira ${ticket.seat_label} · ${time}`}
          </h2>
          <p className="mt-1 text-sm text-foreground/85">
            {isUsed
              ? justMarked
                ? `Entrada registada agora para a cadeira ${ticket.seat_label}.`
                : `Este bilhete (${ticket.seat_label} · ${time}) já deu entrada anteriormente.`
              : 'Entrada autorizada para esta sessão.'}
          </p>
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-3 rounded-xl border border-foreground/10 bg-background/70 p-4 text-sm">
        <div className="col-span-2">
          <dt className="text-xs text-muted-foreground">Filme</dt>
          <dd className="font-display text-lg font-bold uppercase">{booking.movie.title}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Data e Hora</dt>
          <dd className="font-semibold">
            {dateBanner} · {time}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Sala / Formato</dt>
          <dd className="font-semibold">
            {booking.showtime.screen_name} · {booking.showtime.format}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Cadeira</dt>
          <dd className="font-semibold text-primary">{ticket.seat_label}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Código</dt>
          <dd className="font-mono font-semibold">{fallback}</dd>
        </div>
        <div className="col-span-2">
          <dt className="text-xs text-muted-foreground">Titular</dt>
          <dd className="font-medium">{booking.buyer_name}</dd>
        </div>
      </dl>

      {booking.tickets.length > 1 && (
        <div className="flex flex-col gap-2">
          <p className="text-xs font-medium text-muted-foreground">
            Lugares deste pedido ({booking.tickets.length}):
          </p>
          <div className="flex flex-wrap gap-2">
            {booking.tickets.map((t) => (
              <button
                key={t.qr_token}
                type="button"
                onClick={() => onSelectTicket(t.qr_token)}
                className={cn(
                  'rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors',
                  t.qr_token === ticket.qr_token
                    ? 'border-primary bg-primary text-primary-foreground'
                    : t.used
                      ? 'border-destructive/40 bg-destructive/10 text-destructive'
                      : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
                )}
              >
                {t.seat_label} {t.used ? '(Usado)' : '(Válido)'}
              </button>
            ))}
          </div>
        </div>
      )}

      {!isUsed && (
        <button
          type="button"
          onClick={onMarkUsed}
          className="flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-6 font-display text-lg font-bold uppercase tracking-wide text-neutral-950 transition-all hover:brightness-110 active:scale-[0.99]"
        >
          <CheckCircle2 aria-hidden="true" className="size-5" />
          Marcar como Utilizado
        </button>
      )}
    </section>
  )
}
