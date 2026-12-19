'use client'

import { Search, Ticket } from 'lucide-react'

type SiteHeaderProps = {
  query: string
  onQueryChange: (value: string) => void
  ticketCount: number
  onOpenTickets: () => void
}

export function SiteHeader({ query, onQueryChange, ticketCount, onOpenTickets }: SiteHeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-4 py-3 sm:flex-nowrap sm:gap-6 sm:px-6">
        <a href="#" className="flex shrink-0 items-baseline gap-1.5" aria-label="Nu Metro Maputo, início">
          <span className="font-display text-2xl font-extrabold uppercase tracking-tight">
            Nu Metro
          </span>
          <span className="font-display text-sm font-semibold uppercase tracking-[0.25em] text-primary">
            Maputo
          </span>
        </a>

        <form
          role="search"
          className="order-3 w-full sm:order-none sm:ml-auto sm:max-w-sm"
          onSubmit={(e) => {
            e.preventDefault()
            document.getElementById('cartaz')?.scrollIntoView({ behavior: 'smooth' })
          }}
        >
          <label htmlFor="movie-search" className="sr-only">
            Pesquisar filmes
          </label>
          <div className="relative">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <input
              id="movie-search"
              type="search"
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              placeholder="Pesquisar filme ou género…"
              suppressHydrationWarning
              className="h-10 w-full rounded-full border bg-secondary/60 pl-9 pr-4 text-sm text-foreground placeholder:text-muted-foreground transition-colors focus:border-primary focus:bg-secondary focus:outline-none"
            />
          </div>
        </form>

        <button
          type="button"
          onClick={onOpenTickets}
          className="ml-auto inline-flex h-10 shrink-0 items-center gap-2 rounded-full border border-primary/40 px-4 text-sm font-medium text-primary transition-colors hover:bg-primary hover:text-primary-foreground sm:ml-0"
        >
          <Ticket aria-hidden="true" className="size-4" />
          Meus Bilhetes
          {ticketCount > 0 && (
            <span className="grid size-5 place-items-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
              {ticketCount}
            </span>
          )}
        </button>
      </div>
    </header>
  )
}
