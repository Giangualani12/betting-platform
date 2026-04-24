import { createClient } from '@supabase/supabase-js'
import type { Database } from './types'

const OPTS = { auth: { autoRefreshToken: false, persistSession: false } } as const

// Typed admin client — for reads with full type inference
export function createAdminClient() {
  return createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    OPTS
  )
}

// Untyped admin client — for writes where the generated Update type resolves to never
export function createRawAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    OPTS
  )
}
