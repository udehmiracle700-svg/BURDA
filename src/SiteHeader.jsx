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
        <nav className="navigation" aria-label="Main navigation">
          {links.filter((link) => link.label !== 'Booking').map((link) => (
            <a
              className={active === link.label ? 'navigation__active' : undefined}
              aria-current={active === link.label ? 'page' : undefined}
              href={link.href}
              key={link.label}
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
      {menuOpen && (
        <div
          className="mobile-menu"
          id="mobile-navigation"
          role="dialog"
          aria-modal="true"
          aria-label="BURDA navigation"
        >
          <button
            className="mobile-menu__close site-menu-toggle site-menu-toggle--open"
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setMenuOpen(false)}
          >
            <span />
            <span />
            <span />
          </button>
          <p className="eyebrow">BURDA / EXPLORE</p>
          <nav aria-label="Mobile navigation">
            {links.map((link) => (
              <a
                aria-current={active === link.label ? 'page' : undefined}
                href={link.href}
                key={link.label}
                onClick={() => setMenuOpen(false)}
              >
                {link.label}
              </a>
            ))}
          </nav>
          <p className="mobile-menu__motto">Ride safe.<br />Ride BURDA.</p>
        </div>
      )}
    </header>
  )
}
