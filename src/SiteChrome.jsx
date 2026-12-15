import { useState } from 'react'
import { useSiteContent } from './siteContentContext'
import './SiteFooter.css'

const navigation = [
  { key: 'home', href: '/#home', page: 'home' },
  { key: 'services', href: '/?page=services', page: 'services' },
  { key: 'fleet', href: '/fleet.html', page: 'fleet' },
  { key: 'about', href: '/about.html', page: 'about' },
  { key: 'contact', href: '/contact.html' },
]

export function SiteHeader({ activePage }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const { content } = useSiteContent()

  function closeMenu() {
    setMenuOpen(false)
  }

  return (
    <header className="subpage-header">
      <div className="subpage-width subpage-header__inner">
        <a className="subpage-brand" href="/#home" aria-label="BURDA home">
          <img src={content.global.logo} alt="" />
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
              ].filter(Boolean).join(' ') || undefined}
              href={item.href}
              aria-current={item.page === activePage ? 'page' : undefined}
              key={item.key}
              onClick={closeMenu}
            >
              {content.global.navigation[item.key]}
            </a>
          ))}
        </nav>
        <a className="subpage-button subpage-button--primary subpage-header__cta" href="/?booking=access">
          {content.global.bookingCta} <span aria-hidden="true">↗</span>
        </a>
      </div>
    </header>
  )
}

export function SiteFooter() {
  const { content } = useSiteContent()

  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <a className="site-footer__brand" href="/#home" aria-label="BURDA home">
          <img src={content.global.logo} alt="" />
        </a>
        <p className="site-footer__motto">{content.footer.tagline}</p>
        <nav className="site-footer__navigation" aria-label="Footer navigation">
          <a href="/#home">{content.global.navigation.home}</a>
          <a href="/?page=services">{content.global.navigation.services}</a>
          <a href="/fleet.html">{content.global.navigation.fleet}</a>
          <a href="/about.html">{content.global.navigation.about}</a>
          <a href="/?booking=access">{content.global.navigation.booking}</a>
          <a href="/contact.html">{content.global.navigation.contact}</a>
        </nav>
        <p className="site-footer__copyright">
          {content.footer.copyright}
        </p>
      </div>
    </footer>
  )
}
