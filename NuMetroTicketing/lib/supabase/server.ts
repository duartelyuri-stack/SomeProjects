import 'server-only'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

let publicClient: SupabaseClient | null = null
let adminClient: SupabaseClient | null = null

const supabaseUrl = () => process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL

const clientOptions = { auth: { persistSession: false, autoRefreshToken: false } }

/** Anon-key client: can only read `movies` and `showtimes` (public RLS policies). */
export function getPublicClient() {
  const url = supabaseUrl()
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  if (!url || !key) return null
  publicClient ??= createClient(url, key, clientOptions)
  return publicClient
}

/** Service-role client for `orders` / `tickets`. Server-only; never expose to the browser. */
export function getAdminClient() {
  const url = supabaseUrl()
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY
  if (!url || !key) return null
  adminClient ??= createClient(url, key, clientOptions)
  return adminClient
}
