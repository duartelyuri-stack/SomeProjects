'use client'

import { useState } from 'react'
import { CheckCircle2, Clock3, CreditCard, Loader2, Lock, Smartphone } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  formatCheckoutDateBanner,
  formatMZN,
  formatTime,
  PAYMENT_LABELS,
  type PaymentMethod,
  type Showtime,
} from '@/lib/cinema'

export type CheckoutData = {
  name: string
  phone: string
  email?: string
  method: PaymentMethod
}

type CheckoutFormProps = {
  showtime: Showtime
  seats: string[]
  total: number
  holdSecondsLeft: number
  onProcessingChange?: (processing: boolean) => void
  onSubmit: (data: CheckoutData) => Promise<string | null>
}

const METHODS: { id: PaymentMethod; hint: string; icon: typeof Smartphone }[] = [
  { id: 'mpesa', hint: 'Vodacom · 84 / 85', icon: Smartphone },
  { id: 'emola', hint: 'Movitel · 86 / 87', icon: Smartphone },
  { id: 'card', hint: 'Visa · Mastercard', icon: CreditCard },
]

type Errors = Partial<Record<'name' | 'phone' | 'email' | 'wallet' | 'card' | 'expiry' | 'cvv', string>>

const digits = (value: string) => value.replace(/\D/g, '')

function formatCountdown(totalSeconds: number) {
  const s = Math.max(0, totalSeconds)
  const mins = Math.floor(s / 60)
  const secs = s % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

export function CheckoutForm({
  showtime,
  seats,
  total,
  holdSecondsLeft,
  onProcessingChange,
  onSubmit,
}: CheckoutFormProps) {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [confirmedDetails, setConfirmedDetails] = useState(false)
  const [method, setMethod] = useState<PaymentMethod>('mpesa')
  const [wallet, setWallet] = useState('')
  const [card, setCard] = useState('')
  const [expiry, setExpiry] = useState('')
  const [cvv, setCvv] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [processing, setProcessing] = useState(false)
  const [submitError, setSubmitError] = useState('')

  const dateBanner = formatCheckoutDateBanner(showtime.starts_at)
  const time = formatTime(showtime.starts_at)
  const seatWord = seats.length === 1 ? 'Cadeira' : 'Cadeiras'
  const summaryLine = `${dateBanner} · ${time} · ${seatWord} ${seats.join(', ')}`
  const ticketCountLabel = `${seats.length} ${seats.length === 1 ? 'bilhete' : 'bilhetes'}`
  const isUrgent = holdSecondsLeft <= 60

  function validate(): Errors {
    const next: Errors = {}
    if (name.trim().length < 3) next.name = 'Indique o seu nome completo.'
    if (!/^8[2-7]\d{7}$/.test(digits(phone))) next.phone = 'Número inválido. Ex.: 84 123 4567'
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = 'Indique um endereço de email válido.'
    }
    if (method === 'mpesa' && wallet && !/^8[45]\d{7}$/.test(digits(wallet)))
      next.wallet = 'O número M-Pesa deve começar por 84 ou 85.'
    if (method === 'emola' && wallet && !/^8[67]\d{7}$/.test(digits(wallet)))
      next.wallet = 'O número e-Mola deve começar por 86 ou 87.'
    if (method === 'card') {
      if (digits(card).length < 16) next.card = 'Número do cartão incompleto.'
      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(expiry)) next.expiry = 'Use o formato MM/AA.'
      if (!/^\d{3,4}$/.test(cvv)) next.cvv = 'CVV inválido.'
    }
    return next
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!confirmedDetails) return
    const next = validate()
    setErrors(next)
    if (Object.keys(next).length > 0) return

    setProcessing(true)
    onProcessingChange?.(true)
    setSubmitError('')

    try {
      // Simulated 2-second payment confirmation delay for the demo
      await new Promise((resolve) => setTimeout(resolve, 2000))
      const error = await onSubmit({
        name: name.trim(),
        phone: digits(phone),
        email: email.trim() || undefined,
        method,
      })
      if (error) {
        setSubmitError(error)
        setProcessing(false)
        onProcessingChange?.(false)
      }
    } catch {
      setSubmitError('Não foi possível concluir a compra. Tente novamente.')
      setProcessing(false)
      onProcessingChange?.(false)
    }
  }

  const isWallet = method !== 'card'

  return (
    <form id="checkout-form" onSubmit={handleSubmit} noValidate className="flex flex-col gap-7">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary/10 px-4 py-3">
        <div
          role="timer"
          aria-live="off"
          className={cn(
            'flex items-center gap-2 text-sm font-semibold tabular-nums',
            isUrgent ? 'text-destructive' : 'text-primary',
          )}
        >
          <Clock3 aria-hidden="true" className="size-4 shrink-0" />
          <span>Cadeiras reservadas por {formatCountdown(holdSecondsLeft)}</span>
        </div>
        <span className="rounded-full border border-border bg-background/70 px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
          Protótipo de Demonstração
        </span>
      </div>

      <fieldset className="flex flex-col gap-4" disabled={processing}>
        <legend className="mb-3 font-display text-xl font-bold uppercase tracking-tight">1. Os seus dados</legend>
        <Field id="name" label="Nome completo" error={errors.name}>
          <input
            id="name"
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex.: Ana Machava"
            aria-invalid={!!errors.name}
            aria-describedby={errors.name ? 'name-error' : undefined}
            className={inputClass}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="phone" label="Telemóvel / WhatsApp" error={errors.phone}>
            <div className="flex">
              <span className="inline-flex items-center rounded-l-lg border border-r-0 bg-secondary px-3 text-sm text-muted-foreground">
                +258
              </span>
              <input
                id="phone"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="84 123 4567"
                aria-invalid={!!errors.phone}
                aria-describedby={errors.phone ? 'phone-error' : 'phone-hint'}
                className={cn(inputClass, 'rounded-l-none')}
              />
            </div>
            {!errors.phone && (
              <p id="phone-hint" className="text-xs text-muted-foreground">
                Receberá o bilhete por WhatsApp.
              </p>
            )}
          </Field>

          <Field id="email" label="Email (opcional)" error={errors.email}>
            <input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ana@exemplo.co.mz"
              aria-invalid={!!errors.email}
              aria-describedby={errors.email ? 'email-error' : undefined}
              className={inputClass}
            />
          </Field>
        </div>
      </fieldset>

      <section aria-label="Confirmação da sessão e lugares" className="rounded-xl border bg-secondary/35 p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            Resumo a confirmar
          </p>
          <p className="text-sm font-semibold text-foreground">
            {ticketCountLabel} · <span className="text-primary">{formatMZN(total)}</span>
          </p>
        </div>
        <p className="mt-2 font-display text-xl font-bold uppercase tracking-tight text-foreground sm:text-2xl">
          {summaryLine}
        </p>

        <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-lg border border-border/80 bg-background/60 p-3 transition-colors hover:border-primary/60">
          <input
            type="checkbox"
            checked={confirmedDetails}
            disabled={processing}
            onChange={(e) => setConfirmedDetails(e.target.checked)}
            className="mt-0.5 size-4 shrink-0 accent-[var(--color-primary)]"
          />
          <span className="text-sm font-medium leading-snug text-foreground">
            Confirmo a data, hora e cadeiras selecionadas
          </span>
        </label>
      </section>

      {!confirmedDetails ? (
        <div className="rounded-xl border border-dashed px-4 py-5 text-center text-sm text-muted-foreground">
          Confirme a quantidade de bilhetes, o total em MZN, a data e as cadeiras acima para avançar para o pagamento.
        </div>
      ) : (
        <>
          <fieldset className="flex flex-col gap-4 animate-in fade-in-0 duration-200" disabled={processing}>
            <legend className="mb-3 font-display text-xl font-bold uppercase tracking-tight">
              2. Método de pagamento
            </legend>
            <div role="radiogroup" aria-label="Método de pagamento" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {METHODS.map(({ id, hint, icon: Icon }) => (
                <label
                  key={id}
                  className={cn(
                    'relative flex cursor-pointer flex-col gap-2 rounded-xl border p-4 transition-colors hover:border-primary/60',
                    method === id ? 'border-primary bg-primary/10' : 'bg-secondary/40',
                  )}
                >
                  <input
                    type="radio"
                    name="method"
                    value={id}
                    checked={method === id}
                    onChange={() => {
                      setMethod(id)
                      setErrors({})
                    }}
                    className="sr-only"
                  />
                  <span className="flex items-center justify-between gap-2">
                    <span className="font-semibold">{PAYMENT_LABELS[id]}</span>
                    <Icon
                      aria-hidden="true"
                      className={cn('size-4 shrink-0', method === id ? 'text-primary' : 'text-muted-foreground')}
                    />
                  </span>
                  <span className="text-xs text-muted-foreground">{hint}</span>
                  <span
                    aria-hidden="true"
                    className={cn(
                      'absolute -right-px -top-px size-3 rounded-bl-lg rounded-tr-xl',
                      method === id ? 'bg-primary' : 'bg-transparent',
                    )}
                  />
                </label>
              ))}
            </div>

            {isWallet ? (
              <Field
                id="wallet"
                label={`Número ${PAYMENT_LABELS[method]} (opcional)`}
                error={errors.wallet}
              >
                <input
                  id="wallet"
                  type="tel"
                  inputMode="numeric"
                  value={wallet}
                  onChange={(e) => setWallet(e.target.value)}
                  placeholder="Usaremos o telemóvel acima se vazio"
                  aria-invalid={!!errors.wallet}
                  aria-describedby={errors.wallet ? 'wallet-error' : undefined}
                  className={inputClass}
                />
                <p className="text-xs text-muted-foreground">
                  Simulação de pedido de confirmação no telemóvel ({PAYMENT_LABELS[method]}).
                </p>
              </Field>
            ) : (
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <Field id="card" label="Número do cartão (VISA / Mastercard)" error={errors.card}>
                    <input
                      id="card"
                      inputMode="numeric"
                      autoComplete="cc-number"
                      value={card}
                      onChange={(e) =>
                        setCard(digits(e.target.value).slice(0, 16).replace(/(\d{4})(?=\d)/g, '$1 '))
                      }
                      placeholder="0000 0000 0000 0000"
                      aria-invalid={!!errors.card}
                      aria-describedby={errors.card ? 'card-error' : undefined}
                      className={cn(inputClass, 'tabular-nums')}
                    />
                  </Field>
                </div>
                <Field id="expiry" label="Validade" error={errors.expiry}>
                  <input
                    id="expiry"
                    inputMode="numeric"
                    autoComplete="cc-exp"
                    value={expiry}
                    onChange={(e) => {
                      const d = digits(e.target.value).slice(0, 4)
                      setExpiry(d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d)
                    }}
                    placeholder="MM/AA"
                    aria-invalid={!!errors.expiry}
                    aria-describedby={errors.expiry ? 'expiry-error' : undefined}
                    className={inputClass}
                  />
                </Field>
                <Field id="cvv" label="CVV" error={errors.cvv}>
                  <input
                    id="cvv"
                    inputMode="numeric"
                    autoComplete="cc-csc"
                    value={cvv}
                    onChange={(e) => setCvv(digits(e.target.value).slice(0, 4))}
                    placeholder="123"
                    aria-invalid={!!errors.cvv}
                    aria-describedby={errors.cvv ? 'cvv-error' : undefined}
                    className={inputClass}
                  />
                </Field>
              </div>
            )}
          </fieldset>

          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2 rounded-lg border border-primary/25 bg-background/80 px-3 py-2 text-xs font-semibold uppercase tracking-wide text-foreground">
              <CheckCircle2 aria-hidden="true" className="size-4 shrink-0 text-primary" />
              <span>{summaryLine}</span>
            </div>

            {submitError && (
              <p role="alert" className="rounded-lg border border-destructive/40 px-3 py-2 text-sm text-destructive">
                {submitError}
              </p>
            )}

            <button
              type="submit"
              disabled={processing || !confirmedDetails}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-primary px-6 font-semibold text-primary-foreground transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {processing ? (
                <>
                  <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                  {isWallet
                    ? `A processar pagamento via ${PAYMENT_LABELS[method]}…`
                    : 'A processar pagamento via VISA / Mastercard…'}
                </>
              ) : (
                <>Pagar {formatMZN(total)}</>
              )}
            </button>

            <p className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
              <Lock aria-hidden="true" className="size-3" />
              Pagamento simulado · Protótipo de Demonstração
            </p>
          </div>
        </>
      )}
    </form>
  )
}

const inputClass =
  'h-11 w-full rounded-lg border bg-secondary/60 px-3 text-sm text-foreground placeholder:text-muted-foreground transition-colors focus:border-primary focus:outline-none aria-invalid:border-destructive'

function Field({
  id,
  label,
  error,
  children,
}: {
  id: string
  label: string
  error?: string
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}
