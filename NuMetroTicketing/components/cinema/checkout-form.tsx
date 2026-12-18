'use client'

import { useState } from 'react'
import { CreditCard, Loader2, Lock, Smartphone } from 'lucide-react'
import { cn } from '@/lib/utils'
import { formatMZN, PAYMENT_LABELS, type PaymentMethod } from '@/lib/cinema'

export type CheckoutData = {
  name: string
  phone: string
  method: PaymentMethod
}

type CheckoutFormProps = {
  total: number
  onSubmit: (data: CheckoutData) => Promise<string | null>
}

const METHODS: { id: PaymentMethod; hint: string; icon: typeof Smartphone }[] = [
  { id: 'mpesa', hint: 'Vodacom · 84 / 85', icon: Smartphone },
  { id: 'emola', hint: 'Movitel · 86 / 87', icon: Smartphone },
  { id: 'card', hint: 'Visa · Mastercard', icon: CreditCard },
]

type Errors = Partial<Record<'name' | 'phone' | 'wallet' | 'card' | 'expiry' | 'cvv', string>>

const digits = (value: string) => value.replace(/\D/g, '')

export function CheckoutForm({ total, onSubmit }: CheckoutFormProps) {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [method, setMethod] = useState<PaymentMethod>('mpesa')
  const [wallet, setWallet] = useState('')
  const [card, setCard] = useState('')
  const [expiry, setExpiry] = useState('')
  const [cvv, setCvv] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [processing, setProcessing] = useState(false)
  const [submitError, setSubmitError] = useState('')

  function validate(): Errors {
    const next: Errors = {}
    if (name.trim().length < 3) next.name = 'Indique o seu nome completo.'
    if (!/^8[2-7]\d{7}$/.test(digits(phone))) next.phone = 'Número inválido. Ex.: 84 123 4567'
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
    const next = validate()
    setErrors(next)
    if (Object.keys(next).length > 0) return
    setProcessing(true)
    setSubmitError('')
    try {
      const error = await onSubmit({ name: name.trim(), phone: digits(phone), method })
      if (error) {
        setSubmitError(error)
        setProcessing(false)
      }
    } catch {
      setSubmitError('Não foi possível concluir a compra. Tente novamente.')
      setProcessing(false)
    }
  }

  const isWallet = method !== 'card'

  return (
    <form id="checkout-form" onSubmit={handleSubmit} noValidate className="flex flex-col gap-8">
      <fieldset className="flex flex-col gap-4" disabled={processing}>
        <legend className="mb-4 font-display text-xl font-bold uppercase tracking-tight">Os seus dados</legend>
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
              Enviaremos o bilhete para este número via WhatsApp.
            </p>
          )}
        </Field>
      </fieldset>

      <fieldset className="flex flex-col gap-4" disabled={processing}>
        <legend className="mb-4 font-display text-xl font-bold uppercase tracking-tight">Método de pagamento</legend>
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
              <span className="flex items-center justify-between">
                <span className="font-semibold">{PAYMENT_LABELS[id]}</span>
                <Icon aria-hidden="true" className={cn('size-4', method === id ? 'text-primary' : 'text-muted-foreground')} />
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
              Receberá um pedido de confirmação no telemóvel. Introduza o seu PIN para concluir.
            </p>
          </Field>
        ) : (
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <Field id="card" label="Número do cartão" error={errors.card}>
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
        {submitError && (
          <p role="alert" className="rounded-lg border border-destructive/40 px-3 py-2 text-sm text-destructive">
            {submitError}
          </p>
        )}
        <button
          type="submit"
          disabled={processing}
          className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-primary px-6 font-semibold text-primary-foreground transition-all hover:brightness-110 disabled:opacity-70"
        >
          {processing ? (
            <>
              <Loader2 aria-hidden="true" className="size-4 animate-spin" />
              {isWallet ? 'A aguardar confirmação no telemóvel…' : 'A processar pagamento…'}
            </>
          ) : (
            <>Pagar {formatMZN(total)}</>
          )}
        </button>
        <p className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
          <Lock aria-hidden="true" className="size-3" />
          Pagamento seguro e encriptado
        </p>
      </div>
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
