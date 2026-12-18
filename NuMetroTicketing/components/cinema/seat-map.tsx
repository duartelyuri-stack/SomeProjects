'use client'

import { X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { ROWS, SEATS_PER_ROW } from '@/lib/cinema'

type SeatMapProps = {
  occupied: Set<string>
  selected: string[]
  onToggle: (seat: string) => void
}

const LEFT_BLOCK = Array.from({ length: SEATS_PER_ROW / 2 }, (_, i) => i + 1)
const RIGHT_BLOCK = Array.from({ length: SEATS_PER_ROW / 2 }, (_, i) => i + 1 + SEATS_PER_ROW / 2)

export function SeatMap({ occupied, selected, onToggle }: SeatMapProps) {
  return (
    <div className="flex flex-col items-center gap-8">
      <div className="flex w-full max-w-lg flex-col items-center gap-2" aria-hidden="true">
        <div className="h-8 w-full rounded-[50%/100%_100%_0_0] border-t-4 border-primary shadow-[0_-14px_40px_-12px_var(--color-primary)]" />
        <span className="-mt-5 text-[11px] font-semibold uppercase tracking-[0.5em] text-muted-foreground">
          Ecrã
        </span>
      </div>

      <div
        role="group"
        aria-label="Mapa de lugares da sala"
        className="flex flex-col gap-1.5 sm:gap-2"
      >
        {ROWS.map((row) => (
          <div key={row} className="flex items-center gap-1 sm:gap-2">
            <RowLabel row={row} />
            <div className="flex gap-1 sm:gap-1.5">
              {LEFT_BLOCK.map((n) => (
                <Seat
                  key={n}
                  id={`${row}${n}`}
                  occupied={occupied.has(`${row}${n}`)}
                  selected={selected.includes(`${row}${n}`)}
                  onToggle={onToggle}
                />
              ))}
            </div>
            <div className="w-3 sm:w-6" aria-hidden="true" />
            <div className="flex gap-1 sm:gap-1.5">
              {RIGHT_BLOCK.map((n) => (
                <Seat
                  key={n}
                  id={`${row}${n}`}
                  occupied={occupied.has(`${row}${n}`)}
                  selected={selected.includes(`${row}${n}`)}
                  onToggle={onToggle}
                />
              ))}
            </div>
            <RowLabel row={row} />
          </div>
        ))}
      </div>

      <ul className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-xs text-muted-foreground">
        <LegendItem label="Disponível">
          <span className="size-4 rounded-t-md rounded-b-sm bg-seat ring-1 ring-foreground/10" />
        </LegendItem>
        <LegendItem label="Selecionado">
          <span className="size-4 rounded-t-md rounded-b-sm bg-primary" />
        </LegendItem>
        <LegendItem label="Ocupado">
          <span className="grid size-4 place-items-center rounded-t-md rounded-b-sm bg-seat-occupied">
            <X className="size-3 text-muted-foreground/60" />
          </span>
        </LegendItem>
      </ul>
    </div>
  )
}

function RowLabel({ row }: { row: string }) {
  return (
    <span aria-hidden="true" className="w-4 text-center text-xs font-semibold text-muted-foreground">
      {row}
    </span>
  )
}

function LegendItem({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <li className="flex items-center gap-2">
      {children}
      {label}
    </li>
  )
}

type SeatProps = {
  id: string
  occupied: boolean
  selected: boolean
  onToggle: (seat: string) => void
}

function Seat({ id, occupied, selected, onToggle }: SeatProps) {
  const status = occupied ? 'ocupado' : selected ? 'selecionado' : 'disponível'
  return (
    <button
      type="button"
      disabled={occupied}
      aria-pressed={occupied ? undefined : selected}
      aria-label={`Lugar ${id}, ${status}`}
      onClick={() => onToggle(id)}
      className={cn(
        'grid size-6 place-items-center rounded-t-lg rounded-b-sm text-[10px] font-semibold tabular-nums transition-all sm:size-9 sm:text-xs',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
        occupied && 'cursor-not-allowed bg-seat-occupied text-muted-foreground/50',
        !occupied && !selected &&
          'bg-seat text-muted-foreground ring-1 ring-foreground/10 hover:-translate-y-0.5 hover:bg-primary/30 hover:text-foreground',
        selected && 'bg-primary text-primary-foreground shadow-[0_0_16px_-2px_var(--color-primary)]',
      )}
    >
      {occupied ? (
        <X aria-hidden="true" className="size-3 sm:size-3.5" />
      ) : (
        <span aria-hidden="true" className="hidden sm:inline">
          {id.slice(1)}
        </span>
      )}
    </button>
  )
}
