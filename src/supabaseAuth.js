import { AuthClient } from '@supabase/auth-js'
import {
  getSupabaseAuthConfigurationError,
  isSupabasePasswordSetupCallback as hasPasswordSetupCallback,
  normalizeSupabaseProjectUrl,
} from './supabaseConfig'

const projectUrl = normalizeSupabaseProjectUrl(import.meta.env.VITE_SUPABASE_URL)
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim()
export const supabaseAuthConfigurationError = getSupabaseAuthConfigurationError(projectUrl, anonKey)
export const isSupabasePasswordSetupCallback = hasPasswordSetupCallback(
  window.location.search,
  window.location.hash,
)

let supabaseAuthClient = null

export function getSupabaseAuth() {
  if (supabaseAuthConfigurationError) return null
  if (!supabaseAuthClient) {
    supabaseAuthClient = new AuthClient({
      url: `${projectUrl}/auth/v1`,
      headers: { apikey: anonKey },
      storageKey: 'burda-admin-auth',
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true,
    })
  }
  return supabaseAuthClient
}
