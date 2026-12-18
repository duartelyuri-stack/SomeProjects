'use client'

import { useEffect, useEffectEvent, useRef } from 'react'
import { cn } from '@/lib/utils'

type OverlayProps = {
  open: boolean
  onClose: () => void
  labelledBy: string
  side?: 'center' | 'right'
  className?: string
  children: React.ReactNode
}

export function Overlay({
  open,
  onClose,
  labelledBy,
  side = 'center',
  className,
  children,
}: OverlayProps) {
  const panelRef = useRef<HTMLDivElement>(null)
  const handleKey = useEffectEvent((event: KeyboardEvent) => {
    if (event.key === 'Escape') onClose()
  })

  useEffect(() => {
    if (!open) return
    const previous = document.activeElement as HTMLElement | null
    document.body.style.overflow = 'hidden'
    panelRef.current?.focus()
    const listener = (e: KeyboardEvent) => handleKey(e)
    window.addEventListener('keydown', listener)
    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', listener)
      previous?.focus()
    }
  }, [open])

  if (!open) return null

  return (
    <div
      className={cn(
        'fixed inset-0 z-50 flex',
        side === 'center' ? 'items-stretch justify-center sm:items-center sm:p-6' : 'justify-end',
      )}
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className="absolute inset-0 bg-background/80 backdrop-blur-sm animate-in fade-in-0"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        tabIndex={-1}
        className={cn(
          'relative flex w-full flex-col overflow-hidden bg-card shadow-2xl outline-none',
          side === 'center'
            ? 'max-w-4xl animate-in fade-in-0 zoom-in-95 sm:max-h-[92vh] sm:rounded-2xl sm:border'
            : 'max-w-md border-l animate-in slide-in-from-right',
          className,
        )}
      >
        {children}
      </div>
    </div>
  )
}
