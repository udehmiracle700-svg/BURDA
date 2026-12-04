import { useState } from 'react'
import './SiteHeader.css'

const links = [
  { label: 'Home', href: '/#home' },
  { label: 'Services', href: '/?page=services' },
  { label: 'Fleet', href: '/fleet.html' },
  { label: 'About us', href: '/about.html' },
  { label: 'Booking', href: '/?booking=vehicle' },
  { label: 'Contact', href: '/contact.html' },
]

export function SiteHeader({ active = 'Home', onBook }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const handleBook = (event) => {
    setMenuOpen(false)
    if (onBook) onBook(event)
  }

  return (
    <header className="site-header">
      <div className="container site-header__inner">
        <a className="brand" href="/#home" aria-label="BURDA home">
          <img className="brand__logo" src="/images/burda-logo.png" alt="" />
        </a>
        <button
          className={`menu-toggle site-menu-toggle${menuOpen ? ' site-menu-toggle--open' : ''}`}
          type="button"
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span />
          <span />
          <span />
        </button>
        <nav
          className={`navigation${menuOpen ? ' navigation--open' : ''}`}
          id="mobile-navigation"
          aria-label="Main navigation"
        >
          {links.map((link) => (
            <a
              className={[
                active === link.label ? 'navigation__active' : '',
                link.label === 'Booking' ? 'navigation__mobile-only' : '',
              ].filter(Boolean).join(' ') || undefined}
              aria-current={active === link.label ? 'page' : undefined}
              href={link.href}
              key={link.label}
              onClick={() => setMenuOpen(false)}
            >
              {link.label}
            </a>
          ))}
        </nav>
        <a
          className="button button--primary header-booking"
          href="/?booking=vehicle"
          onClick={handleBook}
        >
          Book a vehicle <span aria-hidden="true">↗</span>
        </a>
      </div>
    </header>
  )
}
