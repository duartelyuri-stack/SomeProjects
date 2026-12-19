'use client'

import { useEffect, useState } from 'react'
import {
  Calendar,
  Clock,
  DoorOpen,
  Eye,
  EyeOff,
  Film,
  Lock,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  formatCheckoutDateBanner,
  formatDuration,
  formatMZN,
  formatTime,
  fromMaputoDateAndTime,
  maputoDayBounds,
  posterSrc,
  sanitizePosterUrl,
  toMaputoDateAndTime,
  VISIBILITY_LABELS,
  type MovieVisibility,
  type MovieWithShowtimes,
  type Showtime,
  type ShowtimeFormat,
} from '@/lib/cinema'
import {
  loadEffectiveCatalogMovies,
  loadRooms,
  saveCatalogMovies,
  saveRooms,
  STAFF_DEMO_PIN,
  subscribeDemoStore,
} from '@/lib/demo-store'

const PIN_SESSION_KEY = 'numetro_staff_pin_ok'
const VISIBILITY_OPTIONS: MovieVisibility[] = ['em_cartaz', 'em_breve', 'oculto']

function todayMaputoDate() {
  return toMaputoDateAndTime(maputoDayBounds().start.toISOString()).date
}

function clampTwoDigits(raw: string, max: number) {
  const digits = raw.replace(/\D/g, '').slice(0, 2)
  if (!digits) return ''
  const num = Number(digits)
  if (num > max) return String(max).padStart(2, '0')
  return digits
}

function padTwo(raw: string, fallback: string, max: number) {
  const n = Number(raw)
  if (raw === '' || Number.isNaN(n)) return fallback
  return String(Math.max(0, Math.min(max, n))).padStart(2, '0')
}

function resizeImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Falha ao ler imagem'))
    reader.onload = () => {
      const img = new window.Image()
      img.onerror = () => reject(new Error('Imagem inválida'))
      img.onload = () => {
        const maxW = 540
        const scale = img.width > maxW ? maxW / img.width : 1
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(img.width * scale)
        canvas.height = Math.round(img.height * scale)
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          resolve(String(reader.result))
          return
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL('image/jpeg', 0.82))
      }
      img.src = String(reader.result)
    }
    reader.readAsDataURL(file)
  })
}

export default function AdminPage() {
  const [mounted, setMounted] = useState(false)
  const [unlocked, setUnlocked] = useState(false)
  const [pinInput, setPinInput] = useState('')
  const [pinError, setPinError] = useState('')

  const [movies, setMovies] = useState<MovieWithShowtimes[]>([])
  const [rooms, setRooms] = useState<string[]>([])
  const [newRoomName, setNewRoomName] = useState('')
  const [statusMessage, setStatusMessage] = useState('')

  // Add Movie form state
  const [title, setTitle] = useState('')
  const [genre, setGenre] = useState('')
  const [durationHours, setDurationHours] = useState('1')
  const [durationMinutes, setDurationMinutes] = useState('55')
  const [ageDigits, setAgeDigits] = useState('12')
  const [defaultRoom, setDefaultRoom] = useState('Sala 1')
  const [visibility, setVisibility] = useState<MovieVisibility>('em_cartaz')
  const [synopsis, setSynopsis] = useState('')
  const [posterUrl, setPosterUrl] = useState('')
  const [uploadError, setUploadError] = useState('')

  useEffect(() => {
    try {
      if (typeof window !== 'undefined' && window.sessionStorage.getItem(PIN_SESSION_KEY) === '1') {
        setUnlocked(true)
      }
    } catch {
      // ignore storage restrictions
    }
    const sync = () => {
      const loadedMovies = loadEffectiveCatalogMovies()
      const loadedRooms = loadRooms()
      setMovies(loadedMovies)
      setRooms(loadedRooms)
      setDefaultRoom((curr) => (loadedRooms.includes(curr) ? curr : loadedRooms[0] ?? 'Sala 1'))
    }
    sync()
    setMounted(true)
    return subscribeDemoStore(sync)
  }, [])

  function flashStatus(msg: string) {
    setStatusMessage(msg)
    window.setTimeout(() => {
      setStatusMessage((curr) => (curr === msg ? '' : curr))
    }, 3500)
  }

  function handlePinSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (pinInput.trim() === STAFF_DEMO_PIN) {
      setPinError('')
      setUnlocked(true)
      try {
        window.sessionStorage.setItem(PIN_SESSION_KEY, '1')
      } catch {
        // ignore storage restrictions
      }
    } else {
      setPinError('PIN incorreto. Use 2026 para esta demonstração.')
    }
  }

  function handleLock() {
    try {
      window.sessionStorage.removeItem(PIN_SESSION_KEY)
    } catch {
      // ignore storage restrictions
    }
    setUnlocked(false)
    setPinInput('')
  }

  function handleAddRoom(e: React.FormEvent) {
    e.preventDefault()
    const clean = newRoomName.trim()
    if (!clean) return
    if (rooms.some((r) => r.toLowerCase() === clean.toLowerCase())) {
      flashStatus(`A sala "${clean}" já existe.`)
      return
    }
    const next = [...rooms, clean]
    saveRooms(next)
    setRooms(next)
    setNewRoomName('')
    flashStatus(`Sala "${clean}" adicionada.`)
  }

  function handleRemoveRoom(room: string) {
    if (rooms.length <= 1) {
      flashStatus('É necessário manter pelo menos uma sala configurada.')
      return
    }
    const next = rooms.filter((r) => r !== room)
    saveRooms(next)
    setRooms(next)
    if (defaultRoom === room) setDefaultRoom(next[0])
    flashStatus(`Sala "${room}" removida.`)
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadError('')
    try {
      const dataUrl = await resizeImageToDataUrl(file)
      setPosterUrl(dataUrl)
    } catch {
      setUploadError('Não foi possível processar esta imagem.')
    }
  }

  function handleAddMovie(e: React.FormEvent) {
    e.preventDefault()
    const cleanTitle = title.trim()
    const cleanGenre = genre.trim() || 'Drama'
    const hrs = Math.max(0, Math.min(9, Number(durationHours) || 0))
    const mins = Math.max(0, Math.min(59, Number(durationMinutes) || 0))
    const totalMinutes = Math.max(15, hrs * 60 + mins)
    const cleanAge = ageDigits.replace(/\D/g, '').slice(0, 2) || '12'
    if (!cleanTitle) return

    const currentFeatured =
      movies.find((m) => m.is_featured) ??
      movies.find((m) => (m.visibility ?? 'em_cartaz') === 'em_cartaz' && m.showtimes.length > 0) ??
      movies[0]

    const newMovie: MovieWithShowtimes = {
      id: `cms-movie-${Date.now().toString(36)}`,
      title: cleanTitle,
      genre: cleanGenre,
      duration_min: totalMinutes,
      rating: `M/${cleanAge}`,
      visibility,
      default_screen: defaultRoom,
      is_featured: !currentFeatured,
      synopsis: synopsis.trim() || undefined,
      poster_url: posterUrl.trim() ? sanitizePosterUrl(posterUrl) : '/placeholder.svg',
      showtimes: [],
    }

    const preserved = movies.map((m) =>
      currentFeatured && m.id === currentFeatured.id ? { ...m, is_featured: true } : m,
    )
    const next = [newMovie, ...preserved]
    const saved = saveCatalogMovies(next)
    setMovies(next)

    setTitle('')
    setGenre('')
    setDurationHours('1')
    setDurationMinutes('55')
    setAgeDigits('12')
    setVisibility('em_cartaz')
    setSynopsis('')
    setPosterUrl('')
    flashStatus(
      saved
        ? `Filme "${cleanTitle}" (${defaultRoom}) adicionado ao cartaz.`
        : 'Espaço local cheio: reduza o tamanho da imagem para guardar permanentemente.',
    )
  }

  function updateMovie(movieId: string, updater: (movie: MovieWithShowtimes) => MovieWithShowtimes) {
    const next = movies.map((m) => (m.id === movieId ? updater(m) : m))
    saveCatalogMovies(next)
    setMovies(next)
  }

  function handleSetFeatured(movieId: string, movieTitle: string) {
    const next = movies.map((m) => {
      if (m.id === movieId) {
        return {
          ...m,
          is_featured: true,
          visibility: m.visibility === 'oculto' || m.visibility === 'em_breve' ? 'em_cartaz' : (m.visibility ?? 'em_cartaz'),
        }
      }
      return { ...m, is_featured: false }
    })
    saveCatalogMovies(next)
    setMovies(next)
    flashStatus(`"${movieTitle}" definido como filme principal na página inicial.`)
  }

  function handleDeleteMovie(movieId: string, movieTitle: string) {
    const next = movies.filter((m) => m.id !== movieId)
    saveCatalogMovies(next)
    setMovies(next)
    flashStatus(`Filme "${movieTitle}" removido.`)
  }

  function handleUpdateCatalog() {
    saveCatalogMovies(movies)
    saveRooms(rooms)
    flashStatus('Catálogo atualizado e sincronizado com a página pública.')
  }

  if (!mounted) {
    return (
      <div className="grid min-h-screen place-items-center bg-background px-4 py-10 text-foreground">
        <div className="w-full max-w-sm rounded-2xl border bg-card p-6 text-center shadow-2xl">
          <p className="font-display text-xl font-extrabold uppercase tracking-tight">
            Nu Metro <span className="text-primary">Staff CMS</span>
          </p>
          <p className="mt-2 text-xs text-muted-foreground">A carregar painel…</p>
        </div>
      </div>
    )
  }

  if (!unlocked) {
    return (
      <div className="grid min-h-screen place-items-center bg-background px-4 py-10 text-foreground">
        <div className="w-full max-w-sm rounded-2xl border bg-card p-6 shadow-2xl">
          <div className="mb-6 flex flex-col items-center gap-2 text-center">
            <div className="grid size-12 place-items-center rounded-2xl bg-primary/15 text-primary">
              <Lock aria-hidden="true" className="size-5" />
            </div>
            <h1 className="font-display text-2xl font-extrabold uppercase tracking-tight">
              Nu Metro <span className="text-primary">Staff CMS</span>
            </h1>
            <p className="text-xs text-muted-foreground">
              Acesso interno de programação e redes sociais
            </p>
            <span className="rounded-full border border-border bg-secondary/70 px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
              Protótipo de Demonstração
            </span>
          </div>

          <form onSubmit={handlePinSubmit} className="flex flex-col gap-4">
            <div>
              <label htmlFor="staff-pin" className="mb-1.5 block text-sm font-medium">
                PIN de acesso
              </label>
              <input
                id="staff-pin"
                type="password"
                inputMode="numeric"
                autoFocus
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                placeholder="••••"
                className="h-12 w-full rounded-xl border bg-secondary/60 px-4 text-center font-mono text-xl tracking-[0.4em] text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
              />
              {pinError && <p className="mt-1.5 text-xs text-destructive">{pinError}</p>}
            </div>
            <button
              type="submit"
              className="h-11 rounded-xl bg-primary font-semibold text-primary-foreground transition-all hover:brightness-110"
            >
              Entrar no CMS
            </button>
            <p className="text-center text-xs text-muted-foreground">
              PIN de demonstração: <span className="font-mono font-semibold text-foreground">2026</span>
            </p>
          </form>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b bg-card/85 px-4 py-3.5 backdrop-blur sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="grid size-9 place-items-center rounded-xl bg-primary/15 text-primary">
              <Film aria-hidden="true" className="size-4" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-xl font-extrabold uppercase tracking-tight">
                  Nu Metro <span className="text-primary">Programação CMS</span>
                </h1>
                <span className="rounded-full border border-border bg-secondary/70 px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                  Protótipo de Demonstração
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                Alterações sincronizadas em tempo real com a página pública
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors hover:border-primary hover:text-primary"
            >
              <Eye aria-hidden="true" className="size-3.5" />
              Ver Cartaz Público
            </a>
            <button
              type="button"
              onClick={handleUpdateCatalog}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-primary/40 bg-primary/10 px-3 text-xs font-semibold text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
            >
              <RefreshCw aria-hidden="true" className="size-3.5" />
              Atualizar Catálogo
            </button>
            <button
              type="button"
              onClick={handleLock}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium text-muted-foreground transition-colors hover:border-destructive/60 hover:text-destructive"
            >
              <LogOut aria-hidden="true" className="size-3.5" />
              Bloquear
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[380px_1fr]">
        <section aria-labelledby="add-movie-title" className="h-fit rounded-2xl border bg-card p-5 lg:sticky lg:top-24">
          <h2 id="add-movie-title" className="font-display text-2xl font-bold uppercase tracking-tight">
            Adicionar Filme
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Publique estreias ou agende títulos para apresentar novas sessões.
          </p>

          <form onSubmit={handleAddMovie} className="mt-5 flex flex-col gap-4">
            <div>
              <label htmlFor="m-title" className="mb-1 block text-xs font-medium">
                Título *
              </label>
              <input
                id="m-title"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex.: Duna: Parte Três"
                className={inputCls}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="m-genre" className="mb-1 block text-xs font-medium">
                  Género
                </label>
                <input
                  id="m-genre"
                  value={genre}
                  onChange={(e) => setGenre(e.target.value)}
                  placeholder="Acção · Ficção"
                  className={inputCls}
                />
              </div>

              <div>
                <label htmlFor="m-rating" className="mb-1 block text-xs font-medium">
                  Idade mínima (2 dígitos)
                </label>
                <div className="flex">
                  <span className="inline-flex items-center rounded-l-lg border border-r-0 bg-secondary px-2.5 text-xs font-semibold text-muted-foreground">
                    M/
                  </span>
                  <input
                    id="m-rating"
                    type="text"
                    inputMode="numeric"
                    required
                    maxLength={2}
                    value={ageDigits}
                    onChange={(e) => setAgeDigits(e.target.value.replace(/\D/g, '').slice(0, 2))}
                    placeholder="12"
                    className={cn(inputCls, 'rounded-l-none font-mono tabular-nums')}
                  />
                </div>
              </div>
            </div>

            <div>
              <span className="mb-1 block text-xs font-medium">Duração (Horas e Minutos)</span>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex">
                  <input
                    id="m-dur-hours"
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    aria-label="Horas de duração"
                    value={durationHours}
                    onChange={(e) => setDurationHours(e.target.value.replace(/\D/g, '').slice(0, 1))}
                    placeholder="1"
                    className={cn(inputCls, 'rounded-r-none text-center font-mono tabular-nums')}
                  />
                  <span className="inline-flex items-center rounded-r-lg border border-l-0 bg-secondary px-2.5 text-xs text-muted-foreground">
                    h
                  </span>
                </div>
                <div className="flex">
                  <input
                    id="m-dur-mins"
                    type="text"
                    inputMode="numeric"
                    maxLength={2}
                    aria-label="Minutos de duração"
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(clampTwoDigits(e.target.value, 59))}
                    onBlur={() => setDurationMinutes((v) => padTwo(v, '00', 59))}
                    placeholder="55"
                    className={cn(inputCls, 'rounded-r-none text-center font-mono tabular-nums')}
                  />
                  <span className="inline-flex items-center rounded-r-lg border border-l-0 bg-secondary px-2.5 text-xs text-muted-foreground">
                    min
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="m-room" className="mb-1 block text-xs font-medium">
                  Sala de exibição
                </label>
                <select
                  id="m-room"
                  value={defaultRoom}
                  onChange={(e) => setDefaultRoom(e.target.value)}
                  className={inputCls}
                >
                  {rooms.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="m-visibility" className="mb-1 block text-xs font-medium">
                  Visibilidade
                </label>
                <select
                  id="m-visibility"
                  value={visibility}
                  onChange={(e) => setVisibility(e.target.value as MovieVisibility)}
                  className={inputCls}
                >
                  {VISIBILITY_OPTIONS.map((v) => (
                    <option key={v} value={v}>
                      {VISIBILITY_LABELS[v]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="m-synopsis" className="mb-1 block text-xs font-medium">
                Sinopse
              </label>
              <textarea
                id="m-synopsis"
                rows={3}
                value={synopsis}
                onChange={(e) => setSynopsis(e.target.value)}
                placeholder="Breve descrição para o público..."
                className="w-full rounded-lg border bg-secondary/60 px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="m-poster" className="mb-1 block text-xs font-medium">
                URL do cartaz ou carregar imagem
              </label>
              <input
                id="m-poster"
                value={posterUrl.startsWith('data:image/') ? '' : posterUrl}
                onChange={(e) => setPosterUrl(e.target.value)}
                placeholder="/movies/mare-vermelha.png ou https://..."
                className={inputCls}
              />
              <div className="mt-2 flex items-center gap-3">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border bg-secondary/50 px-3 py-2 text-xs font-medium transition-colors hover:border-primary hover:text-primary">
                  <Upload aria-hidden="true" className="size-3.5" />
                  Carregar ficheiro
                  <input type="file" accept="image/*" onChange={handleFileUpload} className="sr-only" />
                </label>
                {posterUrl && (
                  <button
                    type="button"
                    onClick={() => setPosterUrl('')}
                    className="text-xs text-muted-foreground hover:text-foreground"
                  >
                    Limpar imagem
                  </button>
                )}
              </div>
              {uploadError && <p className="mt-1 text-xs text-destructive">{uploadError}</p>}

              {posterUrl && (
                <div className="mt-3 flex items-center gap-3 rounded-lg border bg-background p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={sanitizePosterUrl(posterUrl)}
                    alt="Pré-visualização do cartaz"
                    className="aspect-[2/3] w-12 rounded object-cover"
                  />
                  <span className="text-xs text-muted-foreground">Pré-visualização do cartaz</span>
                </div>
              )}
            </div>

            <button
              type="submit"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 font-semibold text-primary-foreground transition-all hover:brightness-110"
            >
              <Plus aria-hidden="true" className="size-4" />
              Guardar Filme
            </button>
          </form>
        </section>

        <div className="flex flex-col gap-6">
          <section aria-labelledby="rooms-setup-title" className="rounded-2xl border bg-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <DoorOpen aria-hidden="true" className="size-4 text-primary" />
                <h2 id="rooms-setup-title" className="font-display text-xl font-bold uppercase tracking-tight">
                  Configuração de Salas
                </h2>
              </div>
              <span className="text-xs text-muted-foreground">
                Selecione a sala de exibição em cada filme ou adicione novas salas
              </span>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {rooms.map((room) => (
                <span
                  key={room}
                  className="inline-flex items-center gap-1.5 rounded-lg border bg-background px-3 py-1.5 text-xs font-medium"
                >
                  {room}
                  {rooms.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveRoom(room)}
                      aria-label={`Remover ${room}`}
                      className="text-muted-foreground transition-colors hover:text-destructive"
                    >
                      <X className="size-3" />
                    </button>
                  )}
                </span>
              ))}
            </div>

            <form onSubmit={handleAddRoom} className="mt-4 flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={newRoomName}
                onChange={(e) => setNewRoomName(e.target.value)}
                placeholder="Ex.: Sala VIP, IMAX, Sala 7"
                aria-label="Nome da nova sala"
                className={cn(inputCls, 'sm:max-w-xs')}
              />
              <button
                type="submit"
                className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-primary/40 bg-secondary px-4 text-xs font-semibold text-foreground transition-colors hover:border-primary hover:bg-primary hover:text-primary-foreground"
              >
                <Plus aria-hidden="true" className="size-3.5" />
                Adicionar Sala
              </button>
            </form>
          </section>

          <section aria-label="Lista de filmes e sessões" className="flex flex-col gap-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-2xl font-bold uppercase tracking-tight">
                  Filmes em Programação ({movies.length})
                </h2>
                <p className="text-xs text-muted-foreground">
                  Escolha a sala de exibição, altere a visibilidade ou configure sessões com horas e minutos.
                </p>
              </div>
              {statusMessage && (
                <p role="status" className="rounded-full bg-primary/15 px-3 py-1 text-xs font-semibold text-primary">
                  {statusMessage}
                </p>
              )}
            </div>

            {movies.length === 0 ? (
              <div className="rounded-2xl border border-dashed p-12 text-center text-sm text-muted-foreground">
                Nenhum filme cadastrado. Adicione um novo filme ao lado e clique em Atualizar Catálogo.
              </div>
            ) : (
              <div className="flex flex-col gap-5">
                {(() => {
                  const featuredId =
                    movies.find((m) => m.is_featured)?.id ??
                    movies.find((m) => (m.visibility ?? 'em_cartaz') === 'em_cartaz' && m.showtimes.length > 0)?.id ??
                    movies.find((m) => (m.visibility ?? 'em_cartaz') === 'em_cartaz')?.id
                  return movies.map((movie) => (
                    <AdminMovieCard
                      key={movie.id}
                      movie={movie}
                      isFeatured={movie.id === featuredId}
                      rooms={rooms}
                      onSetFeatured={() => handleSetFeatured(movie.id, movie.title)}
                      onUpdate={(updater) => updateMovie(movie.id, updater)}
                      onDelete={() => handleDeleteMovie(movie.id, movie.title)}
                      onFlash={flashStatus}
                    />
                  ))
                })()}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  )
}

function AdminMovieCard({
  movie,
  isFeatured,
  rooms,
  onSetFeatured,
  onUpdate,
  onDelete,
  onFlash,
}: {
  movie: MovieWithShowtimes
  isFeatured: boolean
  rooms: string[]
  onSetFeatured: () => void
  onUpdate: (updater: (m: MovieWithShowtimes) => MovieWithShowtimes) => void
  onDelete: () => void
  onFlash: (msg: string) => void
}) {
  const currentVisibility: MovieVisibility = movie.visibility ?? 'em_cartaz'
  const currentRoom = movie.showtimes[0]?.screen_name ?? movie.default_screen ?? rooms[0] ?? 'Sala 1'
  const roomOptions = rooms.includes(currentRoom) ? rooms : [currentRoom, ...rooms]

  const [confirmDelete, setConfirmDelete] = useState(false)

  // Add showtime inputs (24h hours + minutes)
  const [newDate, setNewDate] = useState(todayMaputoDate)
  const [newHour, setNewHour] = useState('18')
  const [newMinute, setNewMinute] = useState('30')
  const [newScreen, setNewScreen] = useState(currentRoom)
  const [newFormat, setNewFormat] = useState<ShowtimeFormat>('2D')
  const [newPrice, setNewPrice] = useState('350')

  // Edit showtime state
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editDate, setEditDate] = useState('')
  const [editHour, setEditHour] = useState('')
  const [editMinute, setEditMinute] = useState('')
  const [editScreen, setEditScreen] = useState('')
  const [editFormat, setEditFormat] = useState<ShowtimeFormat>('2D')
  const [editPrice, setEditPrice] = useState('')

  function handleMovieRoomChange(selectedRoom: string) {
    setNewScreen(selectedRoom)
    onUpdate((m) => ({
      ...m,
      default_screen: selectedRoom,
      showtimes: m.showtimes.map((s) => ({ ...s, screen_name: selectedRoom })),
    }))
    onFlash(`"${movie.title}" atribuído à ${selectedRoom}.`)
  }

  function handleAddShowtime(e: React.FormEvent) {
    e.preventDefault()
    if (!newDate) return
    const hh = padTwo(newHour, '18', 23)
    const mm = padTwo(newMinute, '30', 59)
    const timeStr = `${hh}:${mm}`
    const startsAt = fromMaputoDateAndTime(newDate, timeStr)
    const created: Showtime = {
      id: `cms-st-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      movie_id: movie.id,
      screen_name: newScreen || currentRoom,
      starts_at: startsAt,
      format: newFormat,
      price_mzn: Math.max(50, Number(newPrice) || 350),
    }
    onUpdate((m) => ({
      ...m,
      default_screen: m.default_screen ?? created.screen_name,
      showtimes: [...m.showtimes, created].sort(
        (a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime(),
      ),
    }))
    onFlash(`Sessão das ${timeStr} (${created.screen_name}) adicionada a "${movie.title}".`)
  }

  function startEditShowtime(s: Showtime) {
    const { date, time } = toMaputoDateAndTime(s.starts_at)
    const [hh, mm] = time.split(':')
    setEditingId(s.id)
    setEditDate(date)
    setEditHour(hh ?? '18')
    setEditMinute(mm ?? '00')
    setEditScreen(s.screen_name)
    setEditFormat(s.format)
    setEditPrice(String(s.price_mzn))
  }

  function saveEditedShowtime(showtimeId: string) {
    if (!editDate) return
    const hh = padTwo(editHour, '18', 23)
    const mm = padTwo(editMinute, '00', 59)
    const startsAt = fromMaputoDateAndTime(editDate, `${hh}:${mm}`)
    onUpdate((m) => ({
      ...m,
      showtimes: m.showtimes
        .map((s) =>
          s.id === showtimeId
            ? {
                ...s,
                starts_at: startsAt,
                screen_name: editScreen || currentRoom,
                format: editFormat,
                price_mzn: Math.max(50, Number(editPrice) || 350),
              }
            : s,
        )
        .sort((a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime()),
    }))
    setEditingId(null)
    onFlash('Sessão atualizada.')
  }

  function removeShowtime(showtimeId: string) {
    onUpdate((m) => ({
      ...m,
      showtimes: m.showtimes.filter((s) => s.id !== showtimeId),
    }))
    onFlash('Sessão removida.')
  }

  return (
    <article className="rounded-2xl border bg-card p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <div className="aspect-[2/3] w-20 shrink-0 overflow-hidden rounded-lg border bg-secondary">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={posterSrc(movie)}
            alt={movie.title}
            className="h-full w-full object-cover"
          />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="font-display text-2xl font-bold uppercase leading-tight">{movie.title}</h3>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {movie.rating} · {movie.genre} · {formatDuration(movie.duration_min)} · {currentRoom}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onSetFeatured}
                aria-pressed={isFeatured}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors',
                  isFeatured
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'bg-background text-muted-foreground hover:border-primary hover:text-primary',
                )}
              >
                <Star aria-hidden="true" className={cn('size-3.5', isFeatured && 'fill-current')} />
                {isFeatured ? 'Filme Principal' : 'Definir como Principal'}
              </button>

              <label className="inline-flex items-center gap-1.5 rounded-lg border bg-background px-2 py-1 text-xs">
                <DoorOpen aria-hidden="true" className="size-3.5 text-primary" />
                <span className="sr-only">Sala de exibição</span>
                <select
                  value={currentRoom}
                  onChange={(e) => handleMovieRoomChange(e.target.value)}
                  className="bg-transparent text-xs font-semibold text-foreground focus:outline-none"
                >
                  {roomOptions.map((r) => (
                    <option key={r} value={r} className="bg-card text-foreground">
                      {r}
                    </option>
                  ))}
                </select>
              </label>

              <div role="group" aria-label={`Visibilidade de ${movie.title}`} className="inline-flex rounded-lg border bg-background p-0.5">
                {VISIBILITY_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      onUpdate((m) => ({ ...m, visibility: opt }))
                      onFlash(`"${movie.title}" marcado como ${VISIBILITY_LABELS[opt]}.`)
                    }}
                    className={cn(
                      'inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors',
                      currentVisibility === opt
                        ? opt === 'oculto'
                          ? 'bg-secondary text-foreground'
                          : 'bg-primary text-primary-foreground'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {opt === 'oculto' && <EyeOff aria-hidden="true" className="size-3" />}
                    {VISIBILITY_LABELS[opt]}
                  </button>
                ))}
              </div>

              {confirmDelete ? (
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    onClick={onDelete}
                    className="rounded-lg bg-destructive px-2.5 py-1 text-xs font-semibold text-white"
                  >
                    Confirmar
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="rounded-lg border px-2 py-1 text-xs text-muted-foreground"
                  >
                    Cancelar
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  aria-label={`Eliminar ${movie.title}`}
                  className="grid size-8 place-items-center rounded-lg border text-muted-foreground transition-colors hover:border-destructive hover:text-destructive"
                >
                  <Trash2 className="size-3.5" />
                </button>
              )}
            </div>
          </div>

          {movie.synopsis && (
            <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted-foreground">{movie.synopsis}</p>
          )}
        </div>
      </div>

      <div className="mt-5 border-t pt-4">
        <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
          Sessões ({movie.showtimes.length})
        </p>

        {movie.showtimes.length > 0 && (
          <ul className="mb-4 flex flex-col gap-2">
            {movie.showtimes.map((s) => {
              const isEditing = editingId === s.id
              const editRoomList = rooms.includes(editScreen) ? rooms : [editScreen, ...rooms]
              if (isEditing) {
                return (
                  <li key={s.id} className="grid grid-cols-2 gap-2 rounded-xl border border-primary/40 bg-background p-3 sm:grid-cols-6">
                    <input
                      type="date"
                      value={editDate}
                      onChange={(e) => setEditDate(e.target.value)}
                      aria-label="Data da sessão"
                      className={smallInputCls}
                    />
                    <div className="flex items-center gap-1">
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={2}
                        value={editHour}
                        onChange={(e) => setEditHour(clampTwoDigits(e.target.value, 23))}
                        onBlur={() => setEditHour((v) => padTwo(v, '18', 23))}
                        aria-label="Hora (HH)"
                        placeholder="HH"
                        className={cn(smallInputCls, 'px-1.5 text-center font-mono tabular-nums')}
                      />
                      <span className="text-xs font-bold text-muted-foreground">:</span>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={2}
                        value={editMinute}
                        onChange={(e) => setEditMinute(clampTwoDigits(e.target.value, 59))}
                        onBlur={() => setEditMinute((v) => padTwo(v, '00', 59))}
                        aria-label="Minutos (MM)"
                        placeholder="MM"
                        className={cn(smallInputCls, 'px-1.5 text-center font-mono tabular-nums')}
                      />
                    </div>
                    <select
                      value={editScreen}
                      onChange={(e) => setEditScreen(e.target.value)}
                      aria-label="Sala"
                      className={smallInputCls}
                    >
                      {editRoomList.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                    <select
                      value={editFormat}
                      onChange={(e) => setEditFormat(e.target.value as ShowtimeFormat)}
                      aria-label="Formato"
                      className={smallInputCls}
                    >
                      <option value="2D">2D</option>
                      <option value="3D">3D</option>
                    </select>
                    <input
                      type="number"
                      min={50}
                      value={editPrice}
                      onChange={(e) => setEditPrice(e.target.value)}
                      aria-label="Preço em MZN"
                      className={smallInputCls}
                    />
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => saveEditedShowtime(s.id)}
                        className="inline-flex h-9 items-center gap-1 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground"
                      >
                        <Save className="size-3.5" />
                        Guardar
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        aria-label="Cancelar edição"
                        className="grid size-9 place-items-center rounded-lg border text-muted-foreground"
                      >
                        <X className="size-3.5" />
                      </button>
                    </div>
                  </li>
                )
              }

              return (
                <li
                  key={s.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-background/70 px-3 py-2 text-xs"
                >
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="inline-flex items-center gap-1 font-semibold text-foreground">
                      <Calendar aria-hidden="true" className="size-3.5 text-primary" />
                      {formatCheckoutDateBanner(s.starts_at)}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono font-semibold tabular-nums text-primary">
                      <Clock aria-hidden="true" className="size-3.5" />
                      {formatTime(s.starts_at)}
                    </span>
                    <span className="text-muted-foreground">{s.screen_name}</span>
                    <span className="rounded bg-secondary px-1.5 py-0.5 font-semibold">{s.format}</span>
                    <span className="font-semibold">{formatMZN(s.price_mzn)}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => startEditShowtime(s)}
                      aria-label={`Editar sessão ${formatTime(s.starts_at)}`}
                      className="grid size-7 place-items-center rounded-md border text-muted-foreground transition-colors hover:border-primary hover:text-primary"
                    >
                      <Pencil className="size-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeShowtime(s.id)}
                      aria-label={`Remover sessão ${formatTime(s.starts_at)}`}
                      className="grid size-7 place-items-center rounded-md border text-muted-foreground transition-colors hover:border-destructive hover:text-destructive"
                    >
                      <Trash2 className="size-3" />
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
        )}

        <form onSubmit={handleAddShowtime} className="grid grid-cols-2 gap-2 rounded-xl border border-dashed bg-background/40 p-3 sm:grid-cols-6">
          <input
            type="date"
            required
            value={newDate}
            onChange={(e) => setNewDate(e.target.value)}
            aria-label="Nova data"
            className={smallInputCls}
          />
          <div className="flex items-center gap-1">
            <input
              type="text"
              inputMode="numeric"
              required
              maxLength={2}
              value={newHour}
              onChange={(e) => setNewHour(clampTwoDigits(e.target.value, 23))}
              onBlur={() => setNewHour((v) => padTwo(v, '18', 23))}
              aria-label="Hora da sessão (00-23)"
              placeholder="HH"
              className={cn(smallInputCls, 'px-1.5 text-center font-mono tabular-nums')}
            />
            <span className="text-xs font-bold text-muted-foreground">:</span>
            <input
              type="text"
              inputMode="numeric"
              required
              maxLength={2}
              value={newMinute}
              onChange={(e) => setNewMinute(clampTwoDigits(e.target.value, 59))}
              onBlur={() => setNewMinute((v) => padTwo(v, '00', 59))}
              aria-label="Minutos da sessão (00-59)"
              placeholder="MM"
              className={cn(smallInputCls, 'px-1.5 text-center font-mono tabular-nums')}
            />
          </div>
          <select
            value={rooms.includes(newScreen) ? newScreen : rooms[0] ?? newScreen}
            onChange={(e) => setNewScreen(e.target.value)}
            aria-label="Sala"
            className={smallInputCls}
          >
            {roomOptions.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          <select
            value={newFormat}
            onChange={(e) => setNewFormat(e.target.value as ShowtimeFormat)}
            aria-label="Formato"
            className={smallInputCls}
          >
            <option value="2D">2D</option>
            <option value="3D">3D</option>
          </select>
          <input
            type="number"
            min={50}
            value={newPrice}
            onChange={(e) => setNewPrice(e.target.value)}
            placeholder="350"
            aria-label="Preço em MZN"
            className={smallInputCls}
          />
          <button
            type="submit"
            className="inline-flex h-9 items-center justify-center gap-1 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground transition-all hover:brightness-110"
          >
            <Plus aria-hidden="true" className="size-3.5" />
            Sessão
          </button>
        </form>
      </div>
    </article>
  )
}

const inputCls =
  'h-10 w-full rounded-lg border bg-secondary/60 px-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none'

const smallInputCls =
  'h-9 w-full rounded-lg border bg-secondary/60 px-2.5 text-xs text-foreground focus:border-primary focus:outline-none'
