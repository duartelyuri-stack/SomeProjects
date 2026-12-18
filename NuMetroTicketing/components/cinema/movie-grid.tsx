'use client'

import Image from 'next/image'
import { Clock } from 'lucide-react'
import {
  formatDuration,
  formatMZN,
  formatsOf,
  lowestPrice,
  posterSrc,
  type MovieWithShowtimes,
  type Showtime,
} from '@/lib/cinema'
import { ShowtimeButtons } from './showtime-buttons'

type SelectShowtime = (movie: MovieWithShowtimes, showtime: Showtime) => void

type MovieGridProps = {
  movies: MovieWithShowtimes[]
  query: string
  onSelectShowtime: SelectShowtime
}

export function MovieGrid({ movies, query, onSelectShowtime }: MovieGridProps) {
  const fromPrice = lowestPrice(movies.flatMap((m) => m.showtimes))
  return (
    <section id="cartaz" aria-labelledby="cartaz-title" className="mx-auto max-w-7xl scroll-mt-24 px-4 py-14 sm:px-6">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b pb-5">
        <div>
          <p className="font-display text-sm font-semibold uppercase tracking-[0.3em] text-primary">
            Em exibição
          </p>
          <h2 id="cartaz-title" className="font-display text-4xl font-bold uppercase tracking-tight sm:text-5xl">
            Cartaz
          </h2>
        </div>
        {fromPrice !== null && (
          <p className="text-sm text-muted-foreground">
            Bilhetes desde <span className="font-semibold text-foreground">{formatMZN(fromPrice)}</span>
          </p>
        )}
      </div>

      {movies.length === 0 ? (
        <p className="py-16 text-center text-muted-foreground" role="status">
          Nenhum filme encontrado para &ldquo;{query}&rdquo;.
        </p>
      ) : (
        <ul className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {movies.map((movie) => (
            <li key={movie.id}>
              <MovieCard movie={movie} onSelectShowtime={onSelectShowtime} />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function MovieCard({
  movie,
  onSelectShowtime,
}: {
  movie: MovieWithShowtimes
  onSelectShowtime: SelectShowtime
}) {
  const formats = formatsOf(movie.showtimes)
  const screen = movie.showtimes[0]?.screen_name
  return (
    <article className="group flex h-full flex-col gap-4">
      <div className="relative aspect-[2/3] overflow-hidden rounded-xl bg-secondary ring-1 ring-border">
        <Image
          src={posterSrc(movie)}
          alt={`Cartaz do filme ${movie.title}`}
          fill
          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-background/90 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
        <span className="absolute left-3 top-3 rounded-md bg-background/80 px-2 py-1 text-xs font-semibold backdrop-blur">
          {movie.rating}
        </span>
        {formats && (
          <span className="absolute right-3 top-3 rounded-md bg-primary px-2 py-1 text-xs font-semibold text-primary-foreground">
            {formats}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-3">
        <div>
          <h3 className="font-display text-2xl font-bold uppercase leading-tight tracking-tight">{movie.title}</h3>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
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
          </p>
        </div>
        <ShowtimeButtons movie={movie} onSelect={onSelectShowtime} />
      </div>
    </article>
  )
}
