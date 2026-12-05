import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Search, X } from 'lucide-react'
import Art from './Art'
import { useStore } from '../context/StoreContext'
import { inr } from '../utils/format'

const MAX_RESULTS = 5

// Same matching rule as the Shop page: ignore case, accents, spaces and punctuation.
const normalizeSearch = value =>
  String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '')

// Highlights the part of the text the visitor typed.
function Hit({ text = '', term }) {
  const i = term ? text.toLowerCase().indexOf(term) : -1
  if (i < 0) return text
  return (
    <>
      {text.slice(0, i)}
      <mark>{text.slice(i, i + term.length)}</mark>
      {text.slice(i + term.length)}
    </>
  )
}

export default function HeaderSearch({ onOpen }) {
  const { products, categories, loading } = useStore()
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')

  const wrapRef = useRef(null)
  const inputRef = useRef(null)
  const buttonRef = useRef(null)

  const term = q.trim().toLowerCase()
  const key = normalizeSearch(q)

  // Same fields the Shop page searches: name, description and category.
  const results = useMemo(() => {
    if (!key) return []

    return products
      .filter(p =>
        normalizeSearch(`${p.name} ${p.description || ''} ${p.category}`).includes(key)
      )
      .sort(
        (a, b) =>
          Number(!normalizeSearch(a.name).includes(key)) -
          Number(!normalizeSearch(b.name).includes(key))
      )
      .slice(0, MAX_RESULTS)
  }, [products, key])

  const close = (restoreFocus = true) => {
    setOpen(false)
    setQ('')
    if (restoreFocus) buttonRef.current?.focus()
  }

  // Focus the box as soon as it opens.
  useEffect(() => {
    if (open) {
      const id = setTimeout(() => inputRef.current?.focus(), 60)
      return () => clearTimeout(id)
    }
  }, [open])

  // Close when the visitor clicks anywhere outside the search.
  useEffect(() => {
    if (!open) return

    const onDown = e => {
      if (!wrapRef.current?.contains(e.target)) close(false)
    }

    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open])

  const onKeyDown = e => {
    if (e.key === 'Escape' && open) {
      close()
      return
    }

    // Arrow keys move between the box and the result links.
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      const links = [...(wrapRef.current?.querySelectorAll('.hs-result') || [])]
      if (!links.length) return

      const at = links.indexOf(document.activeElement)
      e.preventDefault()

      if (e.key === 'ArrowDown') {
        links[Math.min(at + 1, links.length - 1)].focus()
      } else if (at <= 0) {
        inputRef.current?.focus()
      } else {
        links[at - 1].focus()
      }
    }
  }

  const onSubmit = e => {
    e.preventDefault()
    // Enter opens the best match.
    wrapRef.current?.querySelector('.hs-result')?.click()
  }

  return (
    <div className="hs" ref={wrapRef} onKeyDown={onKeyDown}>
      <button
        ref={buttonRef}
        type="button"
        className="hs-open"
        aria-label="Search products"
        aria-expanded={open}
        aria-controls="header-search"
        onClick={() => {
          onOpen?.()
          setOpen(true)
        }}
      >
        <Search size={20} />
      </button>

      <form
        id="header-search"
        role="search"
        aria-label="Search products"
        className={`hs-bar${open ? ' open' : ''}`}
        onSubmit={onSubmit}
      >
        <div className="hs-field">
          <Search size={19} className="hs-field-icon" />

          <input
            ref={inputRef}
            type="search"
            value={q}
            onChange={e => setQ(e.target.value)}
            placeholder="Search bags, flowers, toys..."
            aria-label="Search products"
            autoComplete="off"
            enterKeyHint="search"
          />

          {q && (
            <button
                type="button"
                className="hs-icon-btn"
                aria-label={q ? 'Clear search' : 'Close search'}
                onClick={() => {
                    if (q) {
                        setQ('')
                        inputRef.current?.focus()
                    } else {
                        close()
                    }
                }}
            >
                <X size={18} />
            </button>
          )}

          <button
            type="button"
            className="hs-icon-btn"
            aria-label="Close search"
            onClick={() => close()}
          >
            <X size={18} />
          </button>
        </div>
      </form>

      {open && (
        <div className="hs-panel" role="region" aria-label="Search results">
          {!key && (
            <>
              <p className="hs-title">Popular</p>
              <div className="hs-chips">
                {categories.map(name => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => {
                      setQ(name)
                      inputRef.current?.focus()
                    }}
                  >
                    {name}
                  </button>
                ))}
              </div>
            </>
          )}

          {key && loading && <p className="hs-none">Loading…</p>}

          {key && !loading && results.length === 0 && (
            <p className="hs-none">
              No pieces match “{q.trim()}”. Try another word.
            </p>
          )}

          {key && results.length > 0 && (
            <>
              <p className="hs-title">Products</p>
              <ul className="hs-list">
                {results.map(p => (
                  <li key={p.id}>
                    <Link
                      to={`/product/${p.id}`}
                      className="hs-result"
                      onClick={() => close(false)}
                    >
                      <span className="hs-thumb">
                        <Art
                          {...(p.art || {})}
                          images={p.images}
                          k={0}
                          w={120}
                          label={p.name}
                          className="size-full"
                        />
                      </span>

                      <span className="hs-name">
                        <Hit text={p.name} term={term} />
                        <small>{p.category}</small>
                      </span>

                      <span className="hs-price">{inr(p.price)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}

          <p className="hs-hint">
            {results.length > 0
              ? 'Enter opens the first result · Esc to close'
              : 'Esc to close'}
          </p>
        </div>
      )}
    </div>
  )
}