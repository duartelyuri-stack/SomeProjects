'use client'

import Image from 'next/image'
import { Clock } from 'lucide-react'
import {
  formatDuration,
  formatsOf,
  posterSrc,
  type MovieWithShowtimes,
  type Showtime,
} from '@/lib/cinema'
import { ShowtimeButtons } from './showtime-buttons'

type HeroProps = {
  movie: MovieWithShowtimes
  onSelectShowtime: (movie: MovieWithShowtimes, showtime: Showtime) => void
}

export function Hero({ movie, onSelectShowtime }: HeroProps) {
  const screen = movie.showtimes[0]?.screen_name ?? movie.default_screen
  const formats = formatsOf(movie.showtimes)
  return (
    <section aria-labelledby="hero-title" className="relative isolate overflow-hidden">
      <Image
        src={movie.banner_url ?? posterSrc(movie)}
        alt=""
        fill
        priority
        sizes="100vw"
        className="-z-20 object-cover object-center"
      />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-background via-background/80 to-background/10" />
      <div className="absolute inset-x-0 bottom-0 -z-10 h-40 bg-gradient-to-t from-background to-transparent" />

      <div className="mx-auto flex min-h-[560px] max-w-7xl flex-col justify-end gap-6 px-4 pb-14 pt-24 sm:px-6 md:min-h-[640px] md:justify-center md:pb-24">
        <p className="font-display text-sm font-semibold uppercase tracking-[0.3em] text-primary">
          Estreia da semana{formats ? ` · ${formats}` : ''}
        </p>
        <h1
          id="hero-title"
          className="max-w-2xl font-display text-6xl font-extrabold uppercase leading-[0.9] tracking-tight text-balance sm:text-7xl md:text-8xl"
        >
          {movie.title}
        </h1>
        <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
          <span className="rounded border border-foreground/30 px-1.5 py-0.5 text-xs font-semibold text-foreground">
            {movie.rating}
          </span>
          <span>{movie.genre}</span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1">
            <Clock aria-hidden="true" className="size-3.5" />
            {formatDuration(movie.duration_min)}
          </span>
          {screen && (
            <>
              <span aria-hidden="true">·</span>
              <span>{screen}</span>
            </>
          )}
        </div>
        {movie.synopsis && (
          <p className="max-w-xl leading-relaxed text-foreground/80 text-pretty">{movie.synopsis}</p>
        )}
        <div className="flex flex-col gap-3">
          <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
            Sessões de hoje — escolha um horário
          </p>
          <ShowtimeButtons movie={movie} onSelect={onSelectShowtime} size="lg" />
        </div>
      </div>
    </section>
  )
}
