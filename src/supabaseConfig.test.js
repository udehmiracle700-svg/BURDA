import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  getSupabaseAuthConfigurationError,
  isSupabasePasswordSetupCallback,
  isSupabasePublicKey,
  normalizeSupabaseProjectUrl,
} from './supabaseConfig.js'

test('normalizes Supabase REST and Auth endpoints to the project root', () => {
  assert.equal(normalizeSupabaseProjectUrl('https://project.supabase.co/rest/v1/'), 'https://project.supabase.co')
  assert.equal(normalizeSupabaseProjectUrl('https://project.supabase.co/auth/v1'), 'https://project.supabase.co')
})

test('recognizes invitation and password-recovery callbacks from query or hash', () => {
  assert.equal(isSupabasePasswordSetupCallback('', '#type=invite&access_token=token'), true)
  assert.equal(isSupabasePasswordSetupCallback('?type=recovery', ''), true)
  assert.equal(isSupabasePasswordSetupCallback('?page=services', ''), false)
})

test('accepts public Supabase keys and rejects secret or placeholder keys', () => {
  const anonJwt = `header.${Buffer.from(JSON.stringify({ role: 'anon' })).toString('base64url')}.signature`
  assert.equal(isSupabasePublicKey('sb_publishable_example'), true)
  assert.equal(isSupabasePublicKey(anonJwt), true)
  assert.equal(isSupabasePublicKey('sb_secret_do_not_use'), false)
  assert.equal(isSupabasePublicKey('YOUR_SUPABASE_KEY'), false)
})

test('explains unsafe Supabase secret-key configuration without echoing it', () => {
  const error = getSupabaseAuthConfigurationError(
    'https://project.supabase.co',
    'sb_secret_do_not_echo_this',
  )
  assert.match(error, /Rotate that key/)
  assert.doesNotMatch(error, /do_not_echo_this/)
})
