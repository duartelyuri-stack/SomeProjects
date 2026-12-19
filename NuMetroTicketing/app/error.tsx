'use client'

import { useEffect } from 'react'
import { AlertTriangle, RotateCcw } from 'lucide-react'

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('[NuMetro] Client error:', error)
  }, [error])

  function handleResetAndRetry() {
    reset()
  }

  return (
    <div className="grid min-h-screen place-items-center bg-background px-4 py-12 text-foreground">
      <div className="flex w-full max-w-md flex-col items-center gap-4 rounded-2xl border bg-card p-6 text-center shadow-2xl">
        <div className="grid size-12 place-items-center rounded-2xl bg-destructive/15 text-destructive">
          <AlertTriangle aria-hidden="true" className="size-6" />
        </div>
        <h1 className="font-display text-2xl font-extrabold uppercase tracking-tight">
          Ocorreu um erro inesperado
        </h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Não foi possível apresentar esta secção. Tente recarregar a página.
        </p>
        <div className="mt-2 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={handleResetAndRetry}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition-all hover:brightness-110"
          >
            <RotateCcw aria-hidden="true" className="size-4" />
            Tentar novamente
          </button>
          <a
            href="/"
            className="inline-flex h-10 items-center rounded-xl border px-5 text-sm font-medium transition-colors hover:border-primary hover:text-primary"
          >
            Voltar ao início
          </a>
        </div>
      </div>
    </div>
  )
}
