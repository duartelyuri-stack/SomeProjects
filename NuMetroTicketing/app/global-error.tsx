'use client'

import { useEffect } from 'react'

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('[NuMetro] Global error:', error)
  }, [error])

  return (
    <html lang="pt" className="bg-background text-foreground">
      <body className="antialiased">
        <div className="grid min-h-screen place-items-center bg-background px-4 py-12 text-foreground">
          <div className="flex w-full max-w-md flex-col items-center gap-4 rounded-2xl border bg-card p-6 text-center shadow-2xl">
            <h1 className="font-display text-2xl font-extrabold uppercase tracking-tight">
              Ocorreu um erro inesperado
            </h1>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Não foi possível carregar a aplicação. Tente novamente.
            </p>
            <div className="mt-2 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => reset()}
                className="inline-flex h-10 items-center rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition-all hover:brightness-110"
              >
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
      </body>
    </html>
  )
}
