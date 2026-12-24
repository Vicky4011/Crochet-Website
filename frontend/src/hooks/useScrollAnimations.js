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
    let rafId = null

    const updateScrollMetrics = () => {
      rafId = null
      const scrollY = window.scrollY || 0
      const maxScroll = Math.max(1, root.scrollHeight - window.innerHeight)
      const progress = Math.min(1, Math.max(0, scrollY / maxScroll))

      root.style.setProperty('--scroll-progress', progress.toFixed(4))
      root.style.setProperty('--scroll-y', `${Math.min(scrollY, 1600).toFixed(1)}px`)

      if (header) {
        header.classList.toggle('is-scrolled', scrollY > 24)
      }
    }

    const onScroll = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(updateScrollMetrics)
      }
    }

    // Symmetric intersection observer so scrolling down and scrolling back up
    // trigger and replay the exact same animation at both edges.
    const io = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          const el = entry.target
          if (entry.isIntersecting) {
            el.classList.add('is-visible')
          } else {
            el.classList.remove('is-visible')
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
      if (header) header.classList.remove('is-scrolled')
    }
  }, [routeKey])
}
