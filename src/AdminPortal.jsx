import { useEffect, useState } from 'react'
import { AdminPreview } from './AdminPreview'
import { getSupabaseAuth, supabaseAuthConfigurationError } from './supabaseAuth'
import { useSiteContent } from './siteContentContext'
import './AdminPreview.css'

function isAdmin(user) {
  return user?.app_metadata?.role === 'admin'
}

function AdminSignIn({ accessStatus }) {
  const supabaseAuth = getSupabaseAuth()
  const { content } = useSiteContent()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    if (!supabaseAuth) {
      setErrorMessage('Admin authentication is not configured. Set the Supabase project URL and publishable/anon key, then restart the app.')
      return
    }

    setSubmitting(true)
    setErrorMessage('')

    try {
      const { error } = await supabaseAuth.signInWithPassword({ email, password })
      if (error) {
        setErrorMessage(`Sign-in failed: ${error.message}`)
        return
      }

      const { data, error: userError } = await supabaseAuth.getUser()
      if (userError) {
        setErrorMessage(`Could not verify the signed-in account: ${userError.message}`)
        return
      }

      if (!isAdmin(data.user)) {
        const { error: signOutError } = await supabaseAuth.signOut()
        setErrorMessage(
          signOutError
            ? `This account is not authorized for BURDA administration. Sign-out also failed: ${signOutError.message}`
            : 'This account is not authorized for BURDA administration.',
        )
        return
      }

      window.location.replace('/admin')
    } catch (error) {
      const message = error instanceof Error ? error.message : 'An unexpected error occurred.'
      setErrorMessage(`Sign-in could not be completed: ${message}`)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="admin-auth-page">
      <section className="admin-auth-card" aria-labelledby="admin-auth-title">
        <a className="admin-auth-brand" href="/#home" aria-label="BURDA home">
          <img src={content.global.logo} alt="" />
        </a>
        <p className="eyebrow">BURDA OPERATIONS</p>
        <h1 id="admin-auth-title">Admin sign in</h1>
        <p className="admin-auth-description">
          Sign in with an authorized BURDA administrator account.
        </p>
        {accessStatus === 'forbidden' && (
          <p className="admin-auth-error" role="alert">
            This signed-in account does not have administrator access. Use an authorized account.
          </p>
        )}
        {errorMessage && <p className="admin-auth-error" role="alert">{errorMessage}</p>}
        <form className="admin-auth-form" onSubmit={handleSubmit}>
          <label htmlFor="admin-email">Email address</label>
          <input
            autoComplete="username"
            autoFocus
            id="admin-email"
            onChange={(event) => setEmail(event.target.value)}
            required
            type="email"
            value={email}
          />
          <label htmlFor="admin-password">Password</label>
          <input
            autoComplete="current-password"
            id="admin-password"
            onChange={(event) => setPassword(event.target.value)}
            required
            type="password"
            value={password}
          />
          <button className="button button--primary" disabled={submitting} type="submit">
            {submitting ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
        <a className="admin-auth-home" href="/admin/reset-password">Set or reset your password</a>
        <a className="admin-auth-home" href="/#home">Return to BURDA</a>
      </section>
    </main>
  )
}

export function AdminPasswordSetupPage() {
  const supabaseAuth = getSupabaseAuth()
  const [status, setStatus] = useState(supabaseAuth ? 'checking' : 'unavailable')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    if (!supabaseAuth) return undefined

    let active = true
    async function verifySetupSession() {
      try {
        const { data: { session }, error: sessionError } = await supabaseAuth.getSession()
        if (!active) return
        if (sessionError) {
          setErrorMessage(sessionError.message)
          setStatus('error')
          return
        }
        if (!session) {
          setStatus('expired')
          return
        }

        const { data, error: userError } = await supabaseAuth.getUser()
        if (!active) return
        if (userError) {
          setErrorMessage(userError.message)
          setStatus('error')
        } else if (!isAdmin(data.user)) {
          await supabaseAuth.signOut()
          setStatus('forbidden')
        } else {
          setEmail(data.user.email || '')
          setStatus('ready')
        }
      } catch (error) {
        if (!active) return
        setErrorMessage(error instanceof Error ? error.message : 'An unexpected error occurred.')
        setStatus('error')
      }
    }

    verifySetupSession()
    return () => {
      active = false
    }
  }, [])

  async function handleSubmit(event) {
    event.preventDefault()
    if (password.length < 8) {
      setErrorMessage('Use a password with at least 8 characters.')
      return
    }
    if (password !== confirmPassword) {
      setErrorMessage('The passwords do not match.')
      return
    }

    setSubmitting(true)
    setErrorMessage('')
    try {
      const { data, error } = await supabaseAuth.updateUser({ password })
      if (error) {
        setErrorMessage(`Password update failed: ${error.message}`)
      } else if (!isAdmin(data.user)) {
        setErrorMessage('This account is not authorized for BURDA administration.')
        await supabaseAuth.signOut()
      } else {
        window.location.replace('/admin')
      }
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'An unexpected error occurred.')
    } finally {
      setSubmitting(false)
    }
  }

  if (status !== 'ready') {
    const message = status === 'checking'
      ? 'Verifying your password setup link…'
      : status === 'expired'
        ? 'This setup link is invalid, expired, or already used. Request a fresh link below.'
        : status === 'forbidden'
          ? 'This account does not have administrator access.'
          : status === 'unavailable'
            ? supabaseAuthConfigurationError
            : `Could not verify this setup link: ${errorMessage}`
    return (
      <AdminAuthMessage error={status !== 'checking'}>
        {message}
        {status === 'expired' && (
          <> <a href="/admin/reset-password">Request a fresh password link</a>.</>
        )}
      </AdminAuthMessage>
    )
  }

  return (
    <main className="admin-auth-page">
      <section className="admin-auth-card" aria-labelledby="admin-password-title">
        <p className="eyebrow">BURDA OPERATIONS</p>
        <h1 id="admin-password-title">Set admin password</h1>
        <p className="admin-auth-description">Choose a password for {email || 'your administrator account'}.</p>
        {errorMessage && <p className="admin-auth-error" role="alert">{errorMessage}</p>}
        <form className="admin-auth-form" onSubmit={handleSubmit}>
          <label htmlFor="admin-new-password">New password</label>
          <input
            autoComplete="new-password"
            id="admin-new-password"
            minLength={8}
            onChange={(event) => setPassword(event.target.value)}
            required
            type="password"
            value={password}
          />
          <label htmlFor="admin-confirm-password">Confirm password</label>
          <input
            autoComplete="new-password"
            id="admin-confirm-password"
            onChange={(event) => setConfirmPassword(event.target.value)}
            required
            type="password"
            value={confirmPassword}
          />
          <button className="button button--primary" disabled={submitting} type="submit">
            {submitting ? 'Saving password…' : 'Set password'}
          </button>
        </form>
        <a className="admin-auth-home" href="/admin/login">Return to admin sign in</a>
      </section>
    </main>
  )
}

export function AdminPasswordResetPage() {
  const supabaseAuth = getSupabaseAuth()
  const [email, setEmail] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [submitted, setSubmitted] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    if (!supabaseAuth) {
      setErrorMessage(supabaseAuthConfigurationError)
      return
    }

    setSubmitting(true)
    setErrorMessage('')
    try {
      const { error } = await supabaseAuth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/admin/set-password`,
      })
      if (error) {
        setErrorMessage(`Could not send a password link: ${error.message}`)
      } else {
        setSubmitted(true)
      }
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'An unexpected error occurred.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="admin-auth-page">
      <section className="admin-auth-card" aria-labelledby="admin-reset-title">
        <p className="eyebrow">BURDA OPERATIONS</p>
        <h1 id="admin-reset-title">Get a password link</h1>
        <p className="admin-auth-description">
          Enter your administrator email and Supabase will send a secure password setup link.
        </p>
        {errorMessage && <p className="admin-auth-error" role="alert">{errorMessage}</p>}
        {submitted ? (
          <p className="admin-auth-description" role="status">
            If the account exists, a password link has been sent. Check your inbox and spam folder.
          </p>
        ) : (
          <form className="admin-auth-form" onSubmit={handleSubmit}>
            <label htmlFor="admin-reset-email">Email address</label>
            <input
              autoComplete="username"
              id="admin-reset-email"
              onChange={(event) => setEmail(event.target.value)}
              required
              type="email"
              value={email}
            />
            <button className="button button--primary" disabled={submitting} type="submit">
              {submitting ? 'Sending link…' : 'Send password link'}
            </button>
          </form>
        )}
        <a className="admin-auth-home" href="/admin/login">Return to admin sign in</a>
      </section>
    </main>
  )
}

function AdminAuthMessage({ children, error = false }) {
  return (
    <main className="admin-auth-page">
      <section className="admin-auth-card" aria-live="polite">
        <p className="eyebrow">BURDA OPERATIONS</p>
        <h1>{error ? 'Admin access unavailable' : 'Checking admin access…'}</h1>
        <p className={error ? 'admin-auth-error' : 'admin-auth-description'}>{children}</p>
        {error && <a className="admin-auth-home" href="/#home">Return to BURDA</a>}
      </section>
    </main>
  )
}

export function AdminPortal({ loginOnly = false, section, bookingId, vehicleId }) {
  const supabaseAuth = getSupabaseAuth()
  const [access, setAccess] = useState(() => (
    supabaseAuth ? { status: 'checking' } : { status: 'configuration-error' }
  ))

  useEffect(() => {
    if (!supabaseAuth) return undefined

    let active = true
    let authChangedDuringCheck = false
    const { data: { subscription } } = supabaseAuth.onAuthStateChange((event, session) => {
      if (event === 'INITIAL_SESSION') return
      authChangedDuringCheck = true

      if (!session) {
        setAccess({ status: 'signed-out' })
      } else if (isAdmin(session.user)) {
        setAccess({
          status: 'authorized',
          email: session.user.email || '',
          accessToken: session.access_token,
        })
      } else {
        setAccess({ status: 'forbidden' })
      }
    })

    async function checkExistingSession() {
      try {
        const { data: { session }, error: sessionError } = await supabaseAuth.getSession()
        if (!active || authChangedDuringCheck) return
        if (sessionError) {
          setAccess({ status: 'error', message: sessionError.message })
          return
        }
        if (!session) {
          setAccess({ status: 'signed-out' })
          return
        }

        const { data, error: userError } = await supabaseAuth.getUser()
        if (!active || authChangedDuringCheck) return
        if (userError) {
          setAccess({ status: 'error', message: userError.message })
        } else if (isAdmin(data.user)) {
          setAccess({
            status: 'authorized',
            email: data.user.email || '',
            accessToken: session.access_token,
          })
        } else {
          setAccess({ status: 'forbidden' })
        }
      } catch (error) {
        if (!active || authChangedDuringCheck) return
        const message = error instanceof Error ? error.message : 'An unexpected error occurred.'
        setAccess({ status: 'error', message })
      }
    }

    checkExistingSession()
    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (loginOnly && access.status === 'authorized') {
      window.location.replace('/admin')
    } else if (!loginOnly && access.status === 'signed-out') {
      window.location.replace('/admin/login')
    } else if (!loginOnly && access.status === 'forbidden') {
      window.location.replace('/admin/login')
    }
  }, [access.status, loginOnly])

  if (access.status === 'checking' || (!loginOnly && access.status === 'signed-out')) {
    return <AdminAuthMessage>One moment while we verify your session.</AdminAuthMessage>
  }

  if (access.status === 'configuration-error') {
    return (
      <AdminAuthMessage error>
        {supabaseAuthConfigurationError} Keep secret keys out of VITE_ variables. Restart
        npm run dev after updating .env.local.
      </AdminAuthMessage>
    )
  }

  if (access.status === 'error') {
    return <AdminAuthMessage error>Could not verify your session: {access.message}</AdminAuthMessage>
  }

  if (loginOnly || access.status === 'forbidden') {
    return <AdminSignIn accessStatus={access.status} />
  }

  async function handleSignOut() {
    try {
      const { error } = await supabaseAuth.signOut()
      if (error) {
        setAccess({ status: 'error', message: `Sign-out failed: ${error.message}` })
        return
      }
      window.location.replace('/admin/login')
    } catch (error) {
      const message = error instanceof Error ? error.message : 'An unexpected error occurred.'
      setAccess({ status: 'error', message: `Sign-out failed: ${message}` })
    }
  }

  return (
    <AdminPreview
      bookingId={bookingId}
      accessToken={access.accessToken}
      email={access.email}
      onSignOut={handleSignOut}
      section={section}
      vehicleId={vehicleId}
    />
  )
}
