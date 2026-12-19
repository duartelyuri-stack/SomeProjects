import {
  maputoDayBounds,
  ROWS,
  SEATS_PER_ROW,
  type Catalog,
  type MovieWithShowtimes,
  type ShowtimeFormat,
} from './cinema'

export const MOCK_ID_PREFIX = 'mock-'

type MockMovie = Omit<MovieWithShowtimes, 'showtimes'> & {
  screen_name: string
  format: ShowtimeFormat
  price_mzn: number
  times: string[]
}

const DEFAULT_MOVIES: MockMovie[] = [
  {
    id: 'mock-mare-vermelha',
    title: 'Maré Vermelha',
    genre: 'Acção · Thriller',
    duration_min: 128,
    rating: 'M/16',
    poster_url: '/movies/mare-vermelha.png',
    banner_url: '/movies/mare-vermelha-banner.png',
    visibility: 'em_cartaz',
    is_featured: true,
    synopsis:
      'Um ex-mergulhador da marinha regressa à costa de Inhambane para travar uma rede de contrabando que transformou o oceano no seu campo de batalha.',
    screen_name: 'Sala 1',
    format: '2D',
    price_mzn: 350,
    times: ['14:30', '17:15', '20:00', '22:30'],
  },
  {
    id: 'mock-ecos-do-indico',
    title: 'Ecos do Índico',
    genre: 'Drama',
    duration_min: 112,
    rating: 'M/12',
    poster_url: '/movies/ecos-do-indico.png',
    visibility: 'em_cartaz',
    synopsis:
      'Um velho pescador e a neta partem numa última viagem de dhow, entre memórias, segredos de família e o mar que os une.',
    screen_name: 'Sala 3',
    format: '2D',
    price_mzn: 350,
    times: ['13:00', '15:45', '18:30'],
  },
  {
    id: 'mock-orbita-zero',
    title: 'Órbita Zero',
    genre: 'Ficção Científica',
    duration_min: 141,
    rating: 'M/12',
    poster_url: '/movies/orbita-zero.png',
    visibility: 'em_cartaz',
    synopsis:
      'Sozinha numa estação à deriva, uma engenheira tem doze horas para impedir que a Terra perca contacto com a última colónia humana.',
    screen_name: 'Sala 2',
    format: '3D',
    price_mzn: 450,
    times: ['14:00', '17:30', '21:00'],
  },
  {
    id: 'mock-ilha-das-lanternas',
    title: 'A Ilha das Lanternas',
    genre: 'Animação · Família',
    duration_min: 98,
    rating: 'M/6',
    poster_url: '/movies/ilha-das-lanternas.png',
    visibility: 'em_cartaz',
    synopsis:
      'Kiara descobre uma criatura luminosa que guarda o segredo da ilha onde as lanternas nunca se apagam.',
    screen_name: 'Sala 4',
    format: '2D',
    price_mzn: 350,
    times: ['10:30', '12:45', '15:00', '17:15'],
  },
  {
    id: 'mock-noite-em-mafalala',
    title: 'Noite em Mafalala',
    genre: 'Crime · Policial',
    duration_min: 119,
    rating: 'M/16',
    poster_url: '/movies/noite-em-mafalala.png',
    visibility: 'em_cartaz',
    synopsis:
      'Numa noite de chuva, um inspector veterano percorre as ruelas da Mafalala atrás de uma testemunha que todos querem silenciar.',
    screen_name: 'Sala 5',
    format: '2D',
    price_mzn: 350,
    times: ['16:00', '19:15', '21:45'],
  },
  {
    id: 'mock-kanimambo',
    title: 'Kanimambo',
    genre: 'Comédia',
    duration_min: 104,
    rating: 'M/12',
    poster_url: '/movies/kanimambo.png',
    visibility: 'em_cartaz',
    synopsis: 'Quatro amigos, um chapa avariado e 1.200 km até Pemba para chegar a tempo ao casamento do ano.',
    screen_name: 'Sala 6',
    format: '2D',
    price_mzn: 350,
    times: ['14:30', '17:00', '19:45'],
  },
]

export function isMockId(id: string) {
  return id.startsWith(MOCK_ID_PREFIX)
}

export function buildMockCatalog(): Catalog {
  const { start } = maputoDayBounds()
  const movies = DEFAULT_MOVIES.map(({ screen_name, format, price_mzn, times, ...movie }) => ({
    ...movie,
    showtimes: times.map((time) => {
      const [h, m] = time.split(':').map(Number)
      return {
        id: `mock-st-${movie.id.slice(MOCK_ID_PREFIX.length)}-${time.replace(':', '')}`,
        movie_id: movie.id,
        screen_name,
        starts_at: new Date(start.getTime() + (h * 60 + m) * 60_000).toISOString(),
        format,
        price_mzn,
      }
    }),
  }))
  return { source: 'mock', movies }
}

function seededRandom(seed: string) {
  let h = 2166136261
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return () => {
    h += 0x6d2b79f5
    let t = h
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function mockTakenSeats(showtimeId: string) {
  const random = seededRandom(showtimeId)
  const taken: string[] = []
  for (const row of ROWS) {
    for (let n = 1; n <= SEATS_PER_ROW; n++) {
      if (random() < 0.28) taken.push(`${row}${n}`)
    }
  }
  return taken
}
