import { useState } from 'react'

const navigation = [
  { label: 'Home', href: '/#home', page: 'home' },
  { label: 'Services', href: '/?page=services', page: 'services' },
  { label: 'Fleet', href: '/fleet.html', page: 'fleet' },
  { label: 'About us', href: '/about.html', page: 'about' },
  { label: 'Booking', href: '/?booking=vehicle', page: 'booking', mobileOnly: true },
  { label: 'Contact', href: '/contact.html' },
]

export function SiteHeader({ activePage }) {
  const [menuOpen, setMenuOpen] = useState(false)

  function closeMenu() {
    setMenuOpen(false)
  }

  return (
    <header className="subpage-header">
      <div className="subpage-width subpage-header__inner">
        <a className="subpage-brand" href="/#home" aria-label="BURDA home">
          <img src="/images/burda-logo-header.png" alt="" />
        </a>
        <button
          className={`subpage-menu-toggle${menuOpen ? ' subpage-menu-toggle--open' : ''}`}
          type="button"
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={menuOpen}
          aria-controls="subpage-navigation"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span />
          <span />
          <span />
        </button>
        <nav
          className={`subpage-navigation${menuOpen ? ' subpage-navigation--open' : ''}`}
          id="subpage-navigation"
          aria-label="Main navigation"
        >
          {navigation.map((item) => (
            <a
              className={[
                item.page === activePage ? 'is-active' : '',
                item.mobileOnly ? 'subpage-navigation__mobile-only' : '',
              ].filter(Boolean).join(' ') || undefined}
              href={item.href}
              aria-current={item.page === activePage ? 'page' : undefined}
              key={item.label}
              onClick={closeMenu}
            >
              {item.label}
            </a>
          ))}
        </nav>
        <a className="subpage-button subpage-button--primary subpage-header__cta" href="/?booking=vehicle">
          Book a vehicle <span aria-hidden="true">↗</span>
        </a>
      </div>
    </header>
  )
}

export function SiteFooter() {
  return (
    <footer className="subpage-footer">
      <div className="subpage-width">
        <a className="subpage-brand subpage-brand--footer" href="/#home" aria-label="BURDA home">
          <img src="/images/burda-logo-footer.png" alt="" />
        </a>
        <p className="subpage-footer__motto">Ride safe. Ride BURDA.</p>
        <nav className="subpage-footer__navigation" aria-label="Footer navigation">
          {navigation.map((item) => (
            <a href={item.href} key={item.label}>{item.label}</a>
          ))}
        </nav>
        <p className="subpage-footer__copyright">
          © BURDA Car Rentals &amp; Logistics. All rights reserved.
        </p>
      </div>
    </footer>
  )
}
