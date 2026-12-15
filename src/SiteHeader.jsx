import { useState } from 'react'
import { useSiteContent } from './siteContentContext'
import './SiteHeader.css'

const links = [
  { key: 'home', active: 'Home', href: '/#home' },
  { key: 'services', active: 'Services', href: '/?page=services' },
  { key: 'fleet', active: 'Fleet', href: '/fleet.html' },
  { key: 'about', active: 'About us', href: '/about.html' },
  { key: 'contact', active: 'Contact', href: '/contact.html' },
]

export function SiteHeader({ active = 'Home', onBook }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const { content } = useSiteContent()
  const handleBook = (event) => {
    setMenuOpen(false)
    if (onBook) onBook(event)
  }

  return (
    <header className="site-header">
      <div className="container site-header__inner">
        <a className="brand" href="/#home" aria-label="BURDA home">
          <img className="brand__logo" src={content.global.logo} alt="" />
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
              className={active === link.active ? 'navigation__active' : undefined}
              aria-current={active === link.active ? 'page' : undefined}
              href={link.href}
              key={link.key}
              onClick={() => setMenuOpen(false)}
            >
              {content.global.navigation[link.key]}
            </a>
          ))}
        </nav>
        <a
          className="button button--primary header-booking"
          href="/?booking=access"
          onClick={handleBook}
        >
          {content.global.bookingCta} <span aria-hidden="true">↗</span>
        </a>
      </div>
    </header>
  )
}
