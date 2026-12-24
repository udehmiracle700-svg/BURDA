export function normalizeSupabaseProjectUrl(value) {
  return value?.trim()
    .replace(/\/+$/, '')
    .replace(/\/(?:rest|auth)\/v1$/i, '')
}

export function isSupabasePasswordSetupCallback(search, hash) {
  const searchType = new URLSearchParams(search).get('type')
  const hashType = new URLSearchParams(hash.replace(/^#/, '')).get('type')
  return [searchType, hashType].some((type) => type === 'invite' || type === 'recovery')
}

function isValidSupabaseProjectUrl(value) {
  try {
    const url = new URL(value)
    return (url.protocol === 'https:' || (url.protocol === 'http:' && url.hostname === 'localhost'))
      && url.pathname === '/'
      && !url.search
      && !url.hash
  } catch {
    return false
  }
}

export function isSupabasePublicKey(value) {
  if (!value || /(YOUR_|PLACEHOLDER|CHANGE_ME)/i.test(value) || value.startsWith('sb_secret_')) {
    return false
  }

  if (value.startsWith('sb_publishable_')) return true

  const segments = value.split('.')
  if (segments.length !== 3) return false

  try {
    const payload = segments[1]
      .replace(/-/g, '+')
      .replace(/_/g, '/')
      .padEnd(Math.ceil(segments[1].length / 4) * 4, '=')
    return JSON.parse(atob(payload)).role === 'anon'
  } catch {
    return false
  }
}

export function getSupabaseAuthConfigurationError(projectUrl, publicKey) {
  if (!projectUrl || !isValidSupabaseProjectUrl(projectUrl)) {
    return 'Set VITE_SUPABASE_URL to the Supabase project URL from Project Settings > API.'
  }

  if (publicKey?.startsWith('sb_secret_')) {
    return 'VITE_SUPABASE_ANON_KEY contains a secret key. Rotate that key in Supabase and use a publishable or legacy anon key here.'
  }

  if (!isSupabasePublicKey(publicKey)) {
    return 'Set VITE_SUPABASE_ANON_KEY to a Supabase publishable key or legacy anon key.'
  }

  return ''
}
