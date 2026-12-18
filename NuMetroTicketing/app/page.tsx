import { connection } from 'next/server'
import { CinemaApp } from '@/components/cinema/cinema-app'
import { getCatalog } from '@/lib/tickets'

export default async function Page() {
  await connection()
  const catalog = await getCatalog()
  return <CinemaApp catalog={catalog} />
}
