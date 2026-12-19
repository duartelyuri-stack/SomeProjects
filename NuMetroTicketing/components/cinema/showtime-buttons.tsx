'use client'

import { cn } from '@/lib/utils'
import { formatCheckoutDateBanner, formatTime, maputoDayBounds, type MovieWithShowtimes, type Showtime } from '@/lib/cinema'

type ShowtimeButtonsProps = {
  movie: MovieWithShowtimes
  onSelect: (movie: MovieWithShowtimes, showtime: Showtime) => void
  size?: 'sm' | 'lg'
}

export function ShowtimeButtons({ movie, onSelect, size = 'sm' }: ShowtimeButtonsProps) {
  if (movie.showtimes.length === 0) {
    return <p className="text-sm text-muted-foreground">Sem mais sessões hoje.</p>
  }

  const { start, end } = maputoDayBounds()

  return (
    <ul className="flex flex-wrap gap-2" aria-label={`Horários de ${movie.title}`}>
      {movie.showtimes.map((showtime) => {
        const time = formatTime(showtime.starts_at)
        const ts = new Date(showtime.starts_at).getTime()
        const isToday = ts >= start.getTime() && ts < end.getTime()
        const dateTag = isToday ? null : formatCheckoutDateBanner(showtime.starts_at).split(', ')[1]
        return (
          <li key={showtime.id}>
            <button
              type="button"
              onClick={() => onSelect(movie, showtime)}
              aria-label={`${movie.title}, sessão das ${time}${dateTag ? ` (${dateTag})` : ''}`}
              className={cn(
                'rounded-md border font-medium tabular-nums transition-all hover:-translate-y-0.5 hover:border-primary hover:bg-primary hover:text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
                size === 'lg'
                  ? 'border-foreground/25 bg-background/40 px-5 py-2.5 text-base backdrop-blur'
                  : 'border-border bg-secondary/50 px-3 py-1.5 text-sm',
              )}
            >
              {dateTag ? `${dateTag} · ${time}` : time}
            </button>
          </li>
        )
      })}
    </ul>
  )
}
