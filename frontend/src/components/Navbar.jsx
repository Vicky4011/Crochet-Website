import { useState, useEffect, useRef } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { Menu, X, Plus } from 'lucide-react'
import { useStore } from '../context/StoreContext'
import HeaderSearch from './HeaderSearch'

export default function Navbar() {
  const { settings, categories } = useStore()
  const [menuOpen, setMenuOpen] = useState(false)
  const [dropOpen, setDropOpen] = useState(false)
  const dropRef = useRef(null)
  const timer = useRef(null)

  const cls = ({ isActive }) =>
    `crochet-nav-link ${isActive ? 'active' : ''}`

  const closeAll = () => {
    setMenuOpen(false)
    setDropOpen(false)
  }

  // Hover opens on desktop (small delay on leave so it doesn't flicker)
  const canHover = () =>
    window.matchMedia('(hover: hover) and (min-width: 601px)').matches

  const hoverOpen = () => {
    if (!canHover()) return
    clearTimeout(timer.current)
    setDropOpen(true)
  }

  const hoverClose = () => {
    if (!canHover()) return
    timer.current = setTimeout(() => setDropOpen(false), 150)
  }

  // Click: toggles on touch/mobile, stays open on desktop (already opened by hover)
  const handleClick = () => {
    if (canHover()) setDropOpen(true)
    else setDropOpen(o => !o)
  }

  // Close on outside click or Escape
  useEffect(() => {
    const onDown = e => {
      if (dropRef.current && !dropRef.current.contains(e.target)) {
        setDropOpen(false)
      }
    }
    const onKey = e => e.key === 'Escape' && setDropOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
      clearTimeout(timer.current)
    }
  }, [])

  return (
    <header className="crochet-header">

      <div className="crochet-header-inner">

        <Link to="/" className="crochet-brand" onClick={closeAll}>
          <span className="crochet-brand-icon">
            <img src="/logo.jpg" alt="" className="crochet-brand-logo" />
          </span>

          <span>
            <strong>{settings.businessName || 'Crochet By Balki'}</strong>
            <small>HANDMADE WITH LOVE</small>
          </span>
        </Link>

        <div className="crochet-header-tools">

        <nav className={`crochet-nav ${menuOpen ? 'open' : ''}`}>

          <NavLink to="/" end className={cls} onClick={closeAll}>
            Home
          </NavLink>

          <NavLink to="/shop" end className={cls} onClick={closeAll}>
            Shop
          </NavLink>

          <div
            ref={dropRef}
            className={`crochet-dropdown ${dropOpen ? 'open' : ''}`}
            onMouseEnter={hoverOpen}
            onMouseLeave={hoverClose}
          >
            <button
              type="button"
              className="crochet-nav-link crochet-dropdown-btn"
              aria-haspopup="true"
              aria-expanded={dropOpen}
              onClick={handleClick}
            >
              Shop by category
              <Plus size={13} className="crochet-dropdown-icon" />
            </button>

            <div className="crochet-dropdown-wrap">
              <ul className="crochet-dropdown-menu">
                <li>
                  <Link to="/shop" onClick={closeAll}>All categories</Link>
                </li>

                {categories.map(c => (
                  <li key={c}>
                    <Link
                      to={`/shop?cat=${encodeURIComponent(c)}`}
                      onClick={closeAll}
                    >
                      {c}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <Link to="/#story" className="crochet-nav-link" onClick={closeAll}>
            Our Story
          </Link>

          <Link to="/#footer" className="crochet-nav-link" onClick={closeAll}>
            Contact
          </Link>

        </nav>

        <HeaderSearch onOpen={closeAll} />

        <button
          className="crochet-menu-toggle"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle navigation"
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X size={23} /> : <Menu size={23} />}
        </button>

        </div>

      </div>

      <div className="scroll-progress-track" aria-hidden="true">
        <div className="scroll-progress-bar" />
      </div>

    </header>
  )
}