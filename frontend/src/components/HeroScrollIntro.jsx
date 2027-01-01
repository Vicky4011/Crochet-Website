import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { ChevronDown } from 'lucide-react'
import { useStore } from '../context/StoreContext'
import { optimizeImage } from '../utils/img'

const INTRO_CARDS = [
  { src: '/intro/tulips.jpg', alt: 'Handmade crochet blue and white tulips', lane: -1, rot: -4, yShift: -4, showcaseX: -41, showcaseY: 2, showcaseRot: -5 },
  { src: '/intro/lingam.jpg', alt: 'Handmade crochet Shiva Lingam', lane: 1, rot: 4, yShift: 3, showcaseX: -25, showcaseY: -5, showcaseRot: -2 },
  { src: '/intro/heart.jpg', alt: 'Handmade crochet red heart plushie', lane: -1, rot: -3, yShift: 2, showcaseX: -8, showcaseY: 4, showcaseRot: 1.5 },
  { src: '/intro/elephant.jpg', alt: 'Handmade crochet white elephant', lane: 1, rot: 3.5, yShift: -3, showcaseX: 9, showcaseY: -4, showcaseRot: -1.5 },
  { src: '/intro/spiderman.jpg', alt: 'Handmade crochet Spider-Man plushie', lane: -1, rot: -3.5, yShift: -2, showcaseX: 25.5, showcaseY: 4, showcaseRot: 2.5 },
  { src: '/intro/bouquet.jpg', alt: 'Handmade crochet tulip bouquet', lane: 1, rot: 4.5, yShift: 2, showcaseX: 41.5, showcaseY: -2, showcaseRot: 5 }
]

const DOTS = [
  { x: 8, y: 18, s: 7, c: '#d89b94', d: 0.7 },
  { x: 18, y: 72, s: 5, c: '#89977b', d: 1.1 },
  { x: 27, y: 12, s: 6, c: '#c9a68b', d: 0.5 },
  { x: 38, y: 84, s: 8, c: '#e3b5ae', d: 1.3 },
  { x: 47, y: 24, s: 5, c: '#9ba88d', d: 0.8 },
  { x: 58, y: 78, s: 7, c: '#c9827c', d: 1.0 },
  { x: 66, y: 15, s: 6, c: '#b8a090', d: 0.6 },
  { x: 76, y: 68, s: 9, c: '#e3c0b9', d: 1.2 },
  { x: 84, y: 22, s: 5, c: '#89977b', d: 0.9 },
  { x: 92, y: 75, s: 7, c: '#c9827c', d: 0.7 },
  { x: 13, y: 46, s: 4, c: '#c9827c', d: 1.4 },
  { x: 88, y: 48, s: 5, c: '#c9a68b', d: 1.1 },
  { x: 52, y: 90, s: 6, c: '#a7b49a', d: 0.6 },
  { x: 33, y: 54, s: 4, c: '#d8a69f', d: 1.2 }
]

const FLOWERS = [
  { char: '✿', x: 11, y: 20, s: 34, c: '#d89b94', d: 0.9, spin: 90 },
  { char: '✽', x: 86, y: 18, s: 38, c: '#89977b', d: 0.7, spin: -110 },
  { char: '✿', x: 7, y: 78, s: 28, c: '#c9a68b', d: 1.2, spin: -80 },
  { char: '✽', x: 91, y: 74, s: 32, c: '#d89b94', d: 1.1, spin: 120 },
  { char: '✿', x: 48, y: 11, s: 22, c: '#9ba88d', d: 0.8, spin: 70 },
  { char: '✦', x: 24, y: 84, s: 18, c: '#c9827c', d: 1.3, spin: 160 },
  { char: '✦', x: 74, y: 14, s: 16, c: '#c9a68b', d: 1.0, spin: -140 },
  { char: '✿', x: 64, y: 87, s: 24, c: '#e0aba4', d: 0.9, spin: 95 }
]
const clamp01 = v => Math.min(1, Math.max(0, v))
const lerp = (a, b, t) => a + (b - a) * t
const easeOutCubic = t => 1 - Math.pow(1 - t, 3)
const easeInOutCubic = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

/**
 * Locked full-viewport 3D photo-card scroll intro using the user's original
 * high-resolution crochet photos. Intercepts wheel/keyboard scroll right in
 * place so the page stays pixel-locked until the entire animation completes,
 * then unlocks natural page scrolling seamlessly.
 */
export default function HeroScrollIntro({ children }) {
  const { settings } = useStore()
  const { hash } = useLocation()
  const introUrls = settings?.introImageUrls || []
  const wrapperRef = useRef(null)
  const cardRefs = useRef([])
  const dotRefs = useRef([])
  const flowerRefs = useRef([])
  const yarnPathRef = useRef(null)
  const orbRefs = useRef([])
  const introTitleRef = useRef(null)
  const galleryLayerRef = useRef(null)
  const heroLayerRef = useRef(null)
  const hintRef = useRef(null)
  const targetRef = useRef(0)
  const scheduleRef = useRef(null)
  const completeIntroRef = useRef(null)

  const [disabled, setDisabled] = useState(() => {
    if (typeof window === 'undefined') return false
    return (
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      window.matchMedia('(max-width: 768px)').matches
    )
  })

  useEffect(() => {
    const root = document.documentElement

    const mqReduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    const mqMobile = window.matchMedia('(max-width: 768px)')
    const syncDisabled = () => setDisabled(mqReduced.matches || mqMobile.matches)
    mqReduced.addEventListener?.('change', syncDisabled)
    mqMobile.addEventListener?.('change', syncDisabled)

    if (disabled) {
      root.classList.remove('intro-active')
      return () => {
        mqReduced.removeEventListener?.('change', syncDisabled)
        mqMobile.removeEventListener?.('change', syncDisabled)
      }
    }

    const wrapper = wrapperRef.current
    if (!wrapper) return

    let targetProgress = 0
    let currentProgress = 0
    let rafId = null

    // Total virtual scroll pixels needed to play through the entire intro smoothly
    const TOTAL_SCROLL_PX = 2200

    const renderFrame = p => {
      // Hide footer and lock header pinned while intro animation is still in progress
      const active = p < 0.995
      root.classList.toggle('intro-active', active)

      const isMobile = window.innerWidth <= 700
      const count = INTRO_CARDS.length

      // Smoothly move parallax confetti dots
      dotRefs.current.forEach((el, i) => {
        if (!el) return
        const dot = DOTS[i]
        const driftY = (p - 0.5) * -140 * dot.d
        const driftX = Math.sin(p * Math.PI * 2 + i) * 14
        el.style.transform = `translate3d(${driftX.toFixed(1)}px, ${driftY.toFixed(1)}px, 0)`
      })

      // Gently rotate & drift decorative flowers & sparkles
      flowerRefs.current.forEach((el, i) => {
        if (!el) return
        const fl = FLOWERS[i]
        const driftY = (p - 0.5) * -110 * fl.d
        const driftX = Math.cos(p * Math.PI * 1.5 + i) * 16
        const rot = p * fl.spin
        const sc = 0.92 + Math.sin(p * Math.PI + i) * 0.12
        el.style.transform = `translate3d(${driftX.toFixed(1)}px, ${driftY.toFixed(1)}px, 0) rotate(${rot.toFixed(1)}deg) scale(${sc.toFixed(3)})`
      })

      // Drift ambient pastel glow orbs
      orbRefs.current.forEach((el, i) => {
        if (!el) return
        const dir = i % 2 === 0 ? 1 : -1
        const tx = Math.sin(p * Math.PI + i) * 34 * dir
        const ty = (p - 0.5) * -70 * dir
        el.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0)`
      })

      // Draw the winding crochet yarn thread as the user scrolls
      if (yarnPathRef.current) {
        const len = yarnPathRef.current.dataset.len
          ? Number(yarnPathRef.current.dataset.len)
          : yarnPathRef.current.getTotalLength()
        if (!yarnPathRef.current.dataset.len) {
          yarnPathRef.current.dataset.len = String(len)
          yarnPathRef.current.style.strokeDasharray = `${len}`
        }
        const drawT = clamp01(p / 0.85)
        yarnPathRef.current.style.strokeDashoffset = `${(len * (1 - drawT)).toFixed(1)}`
      }

      // Fade out opening welcome title smoothly as you start scrolling (0.00 -> 0.16)
      if (introTitleRef.current) {
        const titleFade = 1 - easeInOutCubic(clamp01(p / 0.16))
        introTitleRef.current.style.opacity = titleFade.toFixed(3)
        introTitleRef.current.style.transform = `translate3d(0, ${((1 - titleFade) * -28).toFixed(1)}px, 0) scale(${lerp(0.95, 1, titleFade).toFixed(4)})`
      }

      // Update each high-res photo card
      cardRefs.current.forEach((el, i) => {
        if (!el) return
        const card = INTRO_CARDS[i]

        // 1. Fly-through phase: continuous staggered glide with zero snap at p = 0
        const start = -0.10 + i * 0.068
        const flySpan = 0.34
        const flyT = clamp01((p - start) / flySpan)

        // 2. Gather slowly & gracefully into the balanced 6-card showcase row (0.38 -> 0.68)
        const gatherT = easeInOutCubic(clamp01((p - 0.38) / 0.30))

        // 3. HOLD window (0.68 -> 0.80): all 6 cards stay aligned together with a gentle float!
        const holdBreath = gatherT > 0.5 && p < 0.82 ? Math.sin((p - 0.68) * Math.PI * 5 + i * 0.7) * 1.1 : 0

        // 4. Part outward smoothly in sync with the hero blooming in (0.80 -> 0.94)
        const partT = easeInOutCubic(clamp01((p - 0.80) / 0.14))

        // Fly-through coordinates (framing cards start cleanly outside the welcome card)
        const flyEase = easeInOutCubic(flyT)
        const startX = i === 0 ? (isMobile ? -34 : -31) : i === 1 ? (isMobile ? 35 : 32) : card.lane * 8
        const laneOffset = card.lane * (isMobile ? 28 : 34)
        let flyX = lerp(startX, laneOffset * 1.65, flyEase)
        if (flyT > 0.72) {
          flyX += card.lane * ((flyT - 0.72) / 0.28) * (isMobile ? 38 : 26)
        }
        const flyY = card.yShift + (flyT - 0.5) * -14
        const flyScale =
          flyT < 0.55
            ? lerp(0.38, isMobile ? 0.98 : 1.05, easeOutCubic(flyT / 0.55))
            : lerp(isMobile ? 0.98 : 1.05, isMobile ? 1.24 : 1.38, (flyT - 0.55) / 0.45)
        const flyRot = lerp(card.rot * -1.0, card.rot * 1.15, flyEase)

        let flyOpacity = 0
        if (flyT > 0 && flyT < 0.2) flyOpacity = easeOutCubic(flyT / 0.2)
        else if (flyT >= 0.2 && flyT <= 0.76) flyOpacity = 1
        else if (flyT > 0.76) flyOpacity = 1 - easeInOutCubic((flyT - 0.76) / 0.24)

        // Showcase arc coordinates
        const showX = isMobile ? (i % 2 === 0 ? -24 : 24) : card.showcaseX
        const showY = isMobile ? (Math.floor(i / 2) - 1) * 24 : card.showcaseY
        const showScale = isMobile ? 0.62 : 0.72
        const showRot = card.showcaseRot

        // Blend fly-through -> showcase arc (with subtle breathing float during hold)
        let x = lerp(flyX, showX, gatherT)
        let y = lerp(flyY, showY + holdBreath, gatherT)
        let scale = lerp(flyScale, showScale, gatherT)
        let rot = lerp(flyRot, showRot, gatherT)
        let opacity = lerp(flyOpacity, 1, gatherT)

        // Blend showcase arc -> clean curtain parting
        const sideDir = card.showcaseX < 0 ? -1 : 1
        x += sideDir * partT * (isMobile ? 48 : 34)
        y += partT * -8
        scale *= lerp(1, 0.88, partT)
        rot += sideDir * partT * 8
        opacity *= 1 - partT

        // Z-index keeps foreground cards overlapping cleanly during fly-through
        const z = gatherT > 0.25 ? count - Math.abs(i - 2.5) : Math.round(flyScale * 100)

        el.style.transform = `translate3d(${x.toFixed(2)}vw, ${y.toFixed(2)}vh, 0) scale(${scale.toFixed(4)}) rotate(${rot.toFixed(2)}deg)`
        el.style.opacity = clamp01(opacity).toFixed(3)
        el.style.zIndex = String(Math.round(z))
        el.style.visibility = opacity < 0.01 ? 'hidden' : 'visible'
      })

      // Keep the living background visible the whole time — only fade out the cards layer
      if (galleryLayerRef.current) {
        const galleryFade = 1 - easeInOutCubic(clamp01((p - 0.84) / 0.12))
        galleryLayerRef.current.style.opacity = galleryFade.toFixed(3)
        galleryLayerRef.current.style.visibility = galleryFade < 0.01 ? 'hidden' : 'visible'
      }

      // Hero blooms crisply into center RIGHT inside the exact same living background
      if (heroLayerRef.current) {
        const heroRaw = clamp01((p - 0.78) / 0.17)
        const heroT = easeOutCubic(heroRaw)
        heroLayerRef.current.style.opacity = heroT.toFixed(3)
        heroLayerRef.current.style.pointerEvents = heroT > 0.45 ? 'auto' : 'none'
        heroLayerRef.current.style.transform =
          heroT >= 0.995
            ? 'none'
            : `translate3d(0, ${((1 - heroT) * 24).toFixed(1)}px, 0) scale(${lerp(0.975, 1, heroT).toFixed(4)})`
      }

      if (hintRef.current) {
        const hintOpacity = clamp01(1 - p / 0.08)
        hintRef.current.style.opacity = hintOpacity.toFixed(3)
        hintRef.current.style.pointerEvents = hintOpacity > 0.2 ? 'auto' : 'none'
      }
    }

    const tick = () => {
      targetProgress = targetRef.current
      const diff = targetProgress - currentProgress
      if (Math.abs(diff) > 0.0005) {
        currentProgress += diff * 0.11
      } else {
        currentProgress = targetProgress
      }

      renderFrame(currentProgress)

      if (Math.abs(targetProgress - currentProgress) > 0.0005) {
        rafId = window.requestAnimationFrame(tick)
      } else {
        rafId = null
      }
    }

    const scheduleTick = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(tick)
      }
    }
    scheduleRef.current = scheduleTick

    const stepProgress = deltaPx => {
      targetRef.current = clamp01(targetRef.current + deltaPx / TOTAL_SCROLL_PX)
      targetProgress = targetRef.current
      scheduleTick()
    }

    // Ignore wheel events while typing inside an input or scrolling inside an open header menu/panel
    const isScrollableOverlay = target => {
      if (!(target instanceof Element)) return false
      return Boolean(
        target.closest('.hs-panel') ||
        target.closest('.crochet-dropdown-menu') ||
        target.closest('input, textarea, select')
      )
    }

    const onWheel = e => {
      if (isScrollableOverlay(e.target)) return
      const atTop = (window.scrollY || 0) <= 2

      // Scrolling down while intro is not yet finished -> lock page & advance animation
      if (e.deltaY > 0 && targetRef.current < 1) {
        e.preventDefault()
        if (!atTop) window.scrollTo({ top: 0, behavior: 'instant' })
        stepProgress(e.deltaY)
        return
      }

      // Scrolling up while at the top of the page -> reverse animation back toward welcome card
      if (e.deltaY < 0 && atTop && targetRef.current > 0) {
        e.preventDefault()
        stepProgress(e.deltaY)
      }
    }

    const onKeyDown = e => {
      if (isScrollableOverlay(e.target)) return
      const atTop = (window.scrollY || 0) <= 2
      const downKeys = ['ArrowDown', 'PageDown', ' ', 'Spacebar']
      const upKeys = ['ArrowUp', 'PageUp']

      if (downKeys.includes(e.key) && targetRef.current < 1) {
        e.preventDefault()
        if (!atTop) window.scrollTo({ top: 0, behavior: 'instant' })
        stepProgress(e.key === 'ArrowDown' ? 140 : 320)
      } else if (upKeys.includes(e.key) && atTop && targetRef.current > 0) {
        e.preventDefault()
        stepProgress(e.key === 'ArrowUp' ? -140 : -320)
      }
    }

    const completeIntro = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId)
        rafId = null
      }
      targetRef.current = 1
      targetProgress = 1
      currentProgress = 1
      renderFrame(1)
    }
    completeIntroRef.current = completeIntro

    const onResize = () => renderFrame(currentProgress)

    // If the user drags the scrollbar directly while intro isn't finished, hold at top
    const onNativeScroll = () => {
      if (targetRef.current < 1 && (window.scrollY || 0) > 0) {
        window.scrollTo({ top: 0, behavior: 'instant' })
      }
    }

    // Always start cleanly at the welcome card (p = 0) unless navigating directly to a section hash
    const startAtEnd = Boolean(window.location.hash)
    targetRef.current = startAtEnd ? 1 : 0
    targetProgress = startAtEnd ? 1 : 0
    currentProgress = startAtEnd ? 1 : 0
    renderFrame(currentProgress)

    window.addEventListener('wheel', onWheel, { passive: false })
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('scroll', onNativeScroll, { passive: true })
    window.addEventListener('resize', onResize, { passive: true })

    return () => {
      root.classList.remove('intro-active')
      scheduleRef.current = null
      completeIntroRef.current = null
      window.removeEventListener('wheel', onWheel)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('scroll', onNativeScroll)
      window.removeEventListener('resize', onResize)
      mqReduced.removeEventListener?.('change', syncDisabled)
      mqMobile.removeEventListener?.('change', syncDisabled)
      if (rafId !== null) window.cancelAnimationFrame(rafId)
    }
  }, [disabled])

  // Unlock intro and scroll smoothly when clicking "Our Story" (#story) or "Contact" (#footer)
  useEffect(() => {
    if (!hash) return
    completeIntroRef.current?.()
    const timer = window.setTimeout(() => {
      document.querySelector(hash)?.scrollIntoView({ behavior: 'smooth' })
    }, 80)
    return () => window.clearTimeout(timer)
  }, [hash])

  const skipIntro = () => {
    targetRef.current = 1
    scheduleRef.current?.()
  }

  if (disabled) {
    return children
  }

  return (
    <div ref={wrapperRef} className="hero-scroll-runway">
      <div className="hero-scroll-stage">
        {/* Shared living crochet background — persists seamlessly into the hero section */}
        <div className="hero-intro-backdrop" aria-hidden="true">
          <div className="hero-intro-texture" />

          {/* Soft ambient pastel orbs */}
          <div className="hero-intro-orbs">
            <span ref={el => { orbRefs.current[0] = el }} className="hero-intro-orb orb-rose" />
            <span ref={el => { orbRefs.current[1] = el }} className="hero-intro-orb orb-sage" />
            <span ref={el => { orbRefs.current[2] = el }} className="hero-intro-orb orb-peach" />
            <span ref={el => { orbRefs.current[3] = el }} className="hero-intro-orb orb-lavender" />
          </div>

          {/* Subtle halo rings */}
          <div className="hero-intro-ring ring-one" />
          <div className="hero-intro-ring ring-two" />

          {/* Delicate stitched decorative border */}
          <div className="hero-intro-stitch-frame" />

          {/* Winding crochet yarn thread that draws itself as you scroll */}
          <svg
            className="hero-intro-yarn"
            viewBox="0 0 1440 900"
            preserveAspectRatio="none"
            fill="none"
          >
            <path
              ref={yarnPathRef}
              d="M -60 660 C 180 500, 260 220, 490 360 C 710 490, 560 720, 780 610 C 1020 490, 980 200, 1210 280 C 1360 330, 1390 540, 1520 440"
              stroke="url(#yarnGrad)"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <defs>
              <linearGradient id="yarnGrad" x1="0" y1="0" x2="1440" y2="0" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#c9827c" stopOpacity="0.4" />
                <stop offset="50%" stopColor="#d9a08f" stopOpacity="0.62" />
                <stop offset="100%" stopColor="#89977b" stopOpacity="0.52" />
              </linearGradient>
            </defs>
          </svg>

          {/* Parallax confetti dots */}
          <div className="hero-intro-dots">
            {DOTS.map((dot, i) => (
              <span
                key={i}
                ref={el => { dotRefs.current[i] = el }}
                className="hero-intro-dot"
                style={{
                  left: `${dot.x}%`,
                  top: `${dot.y}%`,
                  width: `${dot.s}px`,
                  height: `${dot.s}px`,
                  background: dot.c
                }}
              />
            ))}
          </div>

          {/* Floating botanical flowers & sparkles */}
          <div className="hero-intro-flowers">
            {FLOWERS.map((fl, i) => (
              <span
                key={i}
                ref={el => { flowerRefs.current[i] = el }}
                className="hero-intro-flower"
                style={{
                  left: `${fl.x}%`,
                  top: `${fl.y}%`,
                  fontSize: `${fl.s}px`,
                  color: fl.c
                }}
              >
                {fl.char}
              </span>
            ))}
          </div>
        </div>

        {/* Crisp high-res 3D photo cards layer */}
        <div ref={galleryLayerRef} className="hero-scroll-gallery-layer" aria-hidden="true">
          {/* Opening welcome centerpiece visible at the very start of the scroll */}
          <div ref={introTitleRef} className="hero-intro-welcome">
            <div className="hero-intro-welcome-inner">
              <div className="hero-intro-crest" aria-hidden="true">
                <img src="/logo.jpg" alt="" className="hero-intro-crest-logo" />
              </div>

              <span className="hero-intro-welcome-kicker">
                ✿ Handmade with love ✿
              </span>

              <h2 className="hero-intro-welcome-title">
                Crochet By Balki
              </h2>

              <div className="hero-intro-divider" aria-hidden="true">
                <span />
                <i className="hero-intro-divider-icon">✽</i>
                <span />
              </div>

              <p className="hero-intro-welcome-sub">
                Every stitch tells a story.
              </p>

              <div className="hero-intro-pills" aria-hidden="true">
                <span>Bags</span>
                <span>Flowers</span>
                <span>Plushies</span>
                <span>Gifts</span>
              </div>
            </div>
          </div>

          <div className="hero-intro-cards">
            {INTRO_CARDS.map((card, i) => {
              const customUrl = introUrls[i]
              const src = customUrl ? optimizeImage(customUrl, 900) : card.src
              return (
                <div
                  key={`${card.src}-${i}`}
                  ref={el => { cardRefs.current[i] = el }}
                  className="hero-intro-card"
                >
                  <img
                    src={src}
                    alt={card.alt}
                    loading="eager"
                    decoding="async"
                  />
                </div>
              )
            })}
          </div>
        </div>

        {/* Real interactive hero blooms in cleanly inside the SAME living background */}
        <div ref={heroLayerRef} className="hero-scroll-hero-layer">
          {children}
        </div>

        {/* Subtle scroll cue & skip button */}
        <div ref={hintRef} className="hero-scroll-controls">
          <div className="hero-scroll-cue" aria-hidden="true">
            <span>Scroll to explore</span>
            <ChevronDown size={15} className="hero-scroll-cue-icon" />
          </div>

          <button
            type="button"
            onClick={skipIntro}
            className="hero-scroll-skip"
          >
            Skip
          </button>
        </div>
      </div>
    </div>
  )
}
