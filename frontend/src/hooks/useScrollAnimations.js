import { useEffect } from 'react'

/**
 * Enables smooth, bidirectional scroll animations across the storefront:
 * - [data-reveal] elements animate in when scrolling both DOWN and UP,
 *   and reset cleanly once completely outside the viewport.
 * - Updates CSS custom properties (--scroll-progress and --scroll-y) on
 *   documentElement using requestAnimationFrame for 60fps progress bar
 *   and subtle parallax motion.
 * - Toggles `.is-scrolled` on `.crochet-header` when scrolled past 24px.
 * - Watches DOM mutations so asynchronously loaded products/categories
 *   are observed automatically.
 */
export default function useScrollAnimations(routeKey) {
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const revealElements = () => Array.from(document.querySelectorAll('[data-reveal]'))

    if (prefersReduced) {
      revealElements().forEach(el => el.classList.add('is-visible'))
      return
    }

    const root = document.documentElement
    const header = document.querySelector('.crochet-header')
    if (header && header.contains(document.activeElement) && document.activeElement !== document.body) {
      document.activeElement.blur?.()
    }
    let lastScrollY = window.scrollY || 0
    let headerOffset = 0
    let rafId = null

    const shouldKeepHeaderVisible = () => {
      if (!header) return true
      return Boolean(
        header.querySelector('.crochet-nav.open') ||
        header.querySelector('.hs-bar.open') ||
        header.querySelector('.crochet-dropdown.open') ||
        header.querySelector('input:focus, textarea:focus, select:focus, :focus-visible')
      )
    }

    const applyHeaderState = (offset, height) => {
      if (!header) return
      const ratio = height > 0 ? Math.min(1, Math.max(0, offset / height)) : 0
      header.style.setProperty('--header-offset', `${(-offset).toFixed(2)}px`)
      header.style.setProperty('--header-opacity', `${(1 - ratio * 0.15).toFixed(3)}`)
      header.classList.toggle('is-hidden', ratio > 0.98)
    }

    if (header) {
      applyHeaderState(0, header.offsetHeight || 80)
    }

    const RESET_BUFFER = 48 // strictly greater than max reveal translateY (26px)

    const resetOffscreenReveals = () => {
      const vh = window.innerHeight
      revealElements().forEach(el => {
        if (!el.classList.contains('is-visible')) return
        const rect = el.getBoundingClientRect()
        if (rect.bottom < -RESET_BUFFER || rect.top > vh + RESET_BUFFER) {
          el.classList.remove('is-visible')
        }
      })
    }

    const updateScrollMetrics = () => {
      rafId = null
      const scrollY = Math.max(0, window.scrollY || 0)
      const maxScroll = Math.max(1, root.scrollHeight - window.innerHeight)
      const progress = Math.min(1, Math.max(0, scrollY / maxScroll))

      root.style.setProperty('--scroll-progress', progress.toFixed(4))
      root.style.setProperty('--scroll-y', `${Math.min(scrollY, 1600).toFixed(1)}px`)

      if (header) {
        header.classList.toggle('is-scrolled', scrollY > 24)
        const height = header.offsetHeight || 80
        const delta = scrollY - lastScrollY

        if (scrollY <= 80 || root.classList.contains('intro-active') || shouldKeepHeaderVisible()) {
          headerOffset = 0
        } else {
          // Gently track scroll delta (slightly eased) for ultra-smooth glide in both directions
          headerOffset = Math.min(height, Math.max(0, headerOffset + delta * 0.85))
        }

        applyHeaderState(headerOffset, height)
      }

      resetOffscreenReveals()
      lastScrollY = scrollY
    }

    const onScroll = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(updateScrollMetrics)
      }
    }

    // Two-zone hysteresis prevents an IntersectionObserver feedback loop where
    // resetting transform: translateY(26px) moves the element back into view and
    // causes blinking right at the top/bottom edge of the viewport.
    const io = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible')
          }
        })
      },
      {
        threshold: 0.05,
        rootMargin: '-20px 0px -20px 0px'
      }
    )

    const observed = new WeakSet()

    const observeAll = () => {
      revealElements().forEach(el => {
        if (!observed.has(el)) {
          observed.add(el)
          io.observe(el)
        }
      })
    }

    observeAll()
    updateScrollMetrics()

    // Immediately reveal elements already visible in the initial viewport
    const initialFrame = window.requestAnimationFrame(() => {
      const vh = window.innerHeight
      revealElements().forEach(el => {
        const rect = el.getBoundingClientRect()
        if (rect.top < vh * 0.96 && rect.bottom > 0) {
          el.classList.add('is-visible')
        }
      })
    })

    // Observe newly mounted nodes (e.g., products/categories fetched from API)
    const mo = new MutationObserver(() => {
      observeAll()
      onScroll()
    })
    const main = document.querySelector('main') || document.body
    mo.observe(main, { childList: true, subtree: true })

    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })

    return () => {
      io.disconnect()
      mo.disconnect()
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      window.cancelAnimationFrame(initialFrame)
      if (rafId !== null) window.cancelAnimationFrame(rafId)
      if (header) {
        header.classList.remove('is-scrolled')
        header.classList.remove('is-hidden')
        header.style.removeProperty('--header-offset')
        header.style.removeProperty('--header-opacity')
      }
    }
  }, [routeKey])
}
