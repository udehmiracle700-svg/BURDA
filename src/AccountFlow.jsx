import { useEffect, useState } from 'react'
import { SiteFooter } from './SiteChrome'
import { apiRequest, bookingAccessUrl, bookingReturnUrl } from './data/api'
import './AccountFlow.css'
import './Subpages.css'

export function AccountHeader() {
  return (
    <header className="account-header">
      <div className="account-header__inner">
        <a href="/#home">← Back to BURDA</a>
      </div>
    </header>
  )
}

export function AccountFormBrand() {
  return (
    <a className="subpage-brand account-form-brand" href="/#home" aria-label="BURDA home">
      <img src="/images/burda-logo.png" alt="" />
    </a>
  )
}

export function BookingAuthCheck() {
  return (
    <div className="subpage account-flow-page">
      <AccountHeader />
      <main className="booking-access">
        <section className="booking-access__card" aria-live="polite">
          <AccountFormBrand />
          <p className="subpage-eyebrow">YOUR NEXT JOURNEY, SIMPLIFIED</p>
          <h1>Checking your account.</h1>
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}

export function BookingAccess({ serviceType, initialValues = {}, initialMessage = '' }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState(initialMessage)

  useEffect(() => {
    let active = true
    apiRequest('/auth/me')
      .then(({ user: currentUser }) => {
        if (active) setUser(currentUser)
      })
      .catch((error) => {
        if (active && error.status !== 401) {
          setMessage('We could not connect to your account. Please try again.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  async function handleLogout() {
    setMessage('')
    try {
      await apiRequest('/auth/logout', { method: 'POST', body: {} })
      setUser(null)
    } catch (error) {
      setMessage(error.message)
    }
  }

  return (
    <div className="subpage account-flow-page">
      <AccountHeader />
      <main className="booking-access">
        <section className="booking-access__card" aria-labelledby="booking-access-title">
          <AccountFormBrand />
          <p className="subpage-eyebrow">YOUR NEXT JOURNEY, SIMPLIFIED</p>
          <h1 id="booking-access-title">Let’s get you on your way.</h1>
          <p className="booking-access__copy">
            {user
              ? `Welcome back, ${user.firstName}. Continue to arrange your next journey.`
              : serviceType
                ? `Continue with ${serviceType.toLowerCase()} by logging in or creating an account.`
              : 'Log in to book your ride, or sign up if you are new to BURDA.'}
          </p>
          <div className="booking-access__actions">
            {user ? (
              <>
                <a className="booking-access__button booking-access__button--primary" href={bookingReturnUrl()}>
                  Continue to booking <span aria-hidden="true">↗</span>
                </a>
                <button className="booking-access__button booking-access__button--secondary" onClick={handleLogout} type="button">
                  Use another account
                </button>
              </>
            ) : (
              <>
                <a className="booking-access__button booking-access__button--primary" href={bookingAccessUrl(initialValues)}>
                  Log in to book your ride <span aria-hidden="true">↗</span>
                </a>
                <a className="booking-access__button booking-access__button--secondary" href={bookingAccessUrl(initialValues, 'register.html')}>
                  Sign up if you’re new <span aria-hidden="true">↗</span>
                </a>
              </>
            )}
          </div>
          {(loading || message) && (
            <p className="booking-access__notice" aria-live="polite">
              {loading ? 'Checking your account…' : message}
            </p>
          )}
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}
