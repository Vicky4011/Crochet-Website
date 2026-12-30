import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Heart,
  Flower2,
  Gift,
  Sparkles,
  Instagram,
  ChevronLeft,
  ChevronRight
} from 'lucide-react'

import Art from '../components/Art'
import HeroScrollIntro from '../components/HeroScrollIntro'
import ProductCard from '../components/ProductCard'
import { Loading, ErrorBox } from '../components/ui'
import { useStore } from '../context/StoreContext'
import { catArt } from '../data/seed'
import { optimizeImage } from '../utils/img'
import useTitle from '../hooks/useTitle'

const WHY = [
  {
    icon: Heart,
    title: 'Made with love',
    text: 'Every piece is carefully handmade with patience and attention to detail.'
  },
  {
    icon: Sparkles,
    title: 'One of a kind',
    text: 'Every creation has its own personality and handmade charm.'
  },
  {
    icon: Flower2,
    title: 'Thoughtful details',
    text: 'Beautiful colours, soft yarn and carefully finished stitches.'
  },
  {
    icon: Gift,
    title: 'Perfect for gifting',
    text: 'Special handmade gifts for the people who matter most.'
  }
]

const TST = [
  [
    'The tote is stunning and sturdier than any bag I have bought in a mall.',
    'Dharshini, Chennai'
  ],
  [
    'Ordering was so easy, and she remade my sold-out favourite.',
    'Vicky, Theni'
  ],
  [
    'Biscuit the bunny is my daughter’s new best friend.',
    'Ananya, Bengaluru'
  ]
]

export default function Home() {
  const categoryScrollRef = useRef(null)
  const categoryAnimationRef = useRef(null)
  const categoryTargetRef = useRef(null)
  const [categoryArrows, setCategoryArrows] = useState({ left: false, right: false })

  const updateCategoryArrows = () => {
    const el = categoryScrollRef.current
    if (!el) return
    const max = el.scrollWidth - el.clientWidth
    setCategoryArrows({ left: el.scrollLeft > 2, right: max - el.scrollLeft > 2 })
  }

  // Animate arrow navigation with requestAnimationFrame. Updating the target
  // instead of starting a new native smooth-scroll lets rapid repeated clicks
  // build on the current movement without the carousel stuttering.
  const scrollCategories = direction => {
    const el = categoryScrollRef.current
    if (!el) return

    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth)
    const currentTarget = categoryTargetRef.current ?? el.scrollLeft
    const nextTarget = Math.max(0, Math.min(maxScroll, currentTarget + direction * 320))
    categoryTargetRef.current = nextTarget

    if (categoryAnimationRef.current) return

    let start = el.scrollLeft
    let startTime = null
    let activeTarget = nextTarget
    const duration = 560

    const animate = timestamp => {
      const target = categoryTargetRef.current ?? el.scrollLeft
      // Rebase the animation at its current position when a new arrow click
      // changes the destination, avoiding a sudden jump during fast clicks.
      if (startTime === null || target !== activeTarget) {
        start = el.scrollLeft
        startTime = timestamp
        activeTarget = target
      }
      const progress = Math.min(1, (timestamp - startTime) / duration)
      const eased = 1 - Math.pow(1 - progress, 4)
      el.scrollLeft = start + (target - start) * eased

      if (progress < 1 && Math.abs(target - el.scrollLeft) > 0.5) {
        categoryAnimationRef.current = requestAnimationFrame(animate)
      } else if (target !== (categoryTargetRef.current ?? target)) {
        categoryAnimationRef.current = requestAnimationFrame(animate)
      } else {
        el.scrollLeft = target
        categoryAnimationRef.current = null
        categoryTargetRef.current = null
        updateCategoryArrows()
      }
    }

    categoryAnimationRef.current = requestAnimationFrame(animate)
  }

  const {
    products,
    categories,
    categoryDetails,
    settings,
    loading,
    error,
    reload
  } = useStore()

  useTitle(
    `${settings.businessName || 'Crochet By Balki'} | Handmade with love`,
    'Discover beautiful handmade crochet bags, flowers, toys and gifts.'
  )

  useEffect(() => {
    updateCategoryArrows()
    const el = categoryScrollRef.current
    if (!el) return
    const observer = new ResizeObserver(updateCategoryArrows)
    observer.observe(el)
    window.addEventListener('resize', updateCategoryArrows)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', updateCategoryArrows)
      if (categoryAnimationRef.current) cancelAnimationFrame(categoryAnimationRef.current)
      categoryAnimationRef.current = null
      categoryTargetRef.current = null
    }
  }, [categoryDetails])

  const featured = products
    .filter(product => product.featured)
    .slice(0, 4)

  const heroImage =
    settings.homepageImageUrl ||
    products.find(product => product.images?.length)?.images?.[0]?.url

  const aboutImage =
    settings.aboutImageUrl ||
    products.find(product => product.images?.length)?.images?.[0]?.url

  return (
    <div className="crochet-home">

      {/* HERO WITH SCROLL-SCRUBBED INTRO */}

      <HeroScrollIntro>
      <section className="crochet-hero" id="home">
        <div className="crochet-hero-inner">

          <div className="crochet-hero-copy" data-reveal="left">

            <span className="crochet-kicker">
              Little things, lovingly made
            </span>

            <h1>
              Made with love.
              <br />
              <em>Made to be loved.</em>
            </h1>

            <p>
              Hello! Welcome to my little crochet corner. Every piece you see
              here is handmade with love, one stitch at a time! Whether it's a
              treat for yourself or a gift for someone special, I hope you like
              it as much as I love making it!
            </p>

            <div className="crochet-actions">
              <Link to="/shop" className="crochet-primary">
                Shop the Collection
                <ArrowRight size={16} />
              </Link>

              <a href="#story" className="crochet-secondary">
                Our story
              </a>
            </div>

          </div>

          <div className="crochet-hero-visual" data-reveal="scale" style={{ '--reveal-delay': '120ms' }}>

            <span className="crochet-flower flower-one">✿</span>

            <div className="crochet-hero-frame">
              {heroImage ? (
                <img
                  src={optimizeImage(heroImage, 900)}
                  alt="Handmade crochet creation"
                  width="900"
                  height="900"
                  loading="eager"
                  decoding="async"
                />
              ) : (
                <div className="crochet-placeholder">
                  🧶🌸
                </div>
              )}
            </div>

            <span className="crochet-floating-note note-one">
              Handmade with ♡
            </span>

            <span className="crochet-floating-note note-two">
              One of a kind
            </span>

            <span className="crochet-flower flower-two">✽</span>

          </div>

        </div>
      </section>
      </HeroScrollIntro>


      {/* TRUST STRIP */}

      <section className="crochet-trust" data-reveal="up">
        <span>Love in every loop.</span>
        <span>Every stitch counts.</span>
        <span>Made just for you</span>
      </section>


      {/* CATEGORIES */}

      <section className="crochet-section crochet-categories">

        <div className="crochet-section-heading" data-reveal="up">
          <span>A little something for everyone</span>
          <h2>Explore our Creations</h2>
          <p>
            Bring home a little handmade happiness
          </p>
        </div>

        <div className="crochet-category-carousel">
          {loading ? (
            <Loading />
          ) : error ? (
            <ErrorBox msg={error} retry={reload} />
          ) : (
            <>
          <div
            ref={categoryScrollRef}
            className="crochet-category-grid"
            onScroll={updateCategoryArrows}
          >
            {(categoryDetails || []).map((category, index) => (
              <Link
                key={category.id}
                to={`/shop?cat=${encodeURIComponent(category.name)}`}
                className="crochet-category-card"
                data-reveal="scale"
                style={{ '--reveal-delay': `${Math.min(index, 6) * 65}ms` }}
              >
                <div className="category-image-wrap">
                  {category.image_url ? (
                    <img
                      src={optimizeImage(category.image_url, 320)}
                      alt={category.name}
                      width="320"
                      height="320"
                      className="category-image"
                      loading="lazy"
                      decoding="async"
                    />
                  ) : (
                    <div className={`category-image-fallback category-fallback-${index % 4}`}><Art t={catArt[category.name] || 'bag'} c="#89977b" bg="#f3e9da" label={category.name} className="size-full" /></div>
                  )}
                </div>
                <span className="category-title">{category.name}</span>
                <small className="category-count">{category.product_count} {category.product_count === 1 ? 'piece' : 'pieces'}</small>
              </Link>
            ))}
          </div>
          {categoryArrows.left && (
            <button onClick={() => scrollCategories(-1)} aria-label="Previous categories"
              className="absolute left-2 top-[68px] z-10 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-[#e9ded0] bg-[#fffdf8]/95 text-[#504540] shadow-md backdrop-blur-sm transition hover:bg-white sm:left-3 sm:top-[95px] sm:h-11 sm:w-11">
              <ChevronLeft size={21} />
            </button>
          )}
          {categoryArrows.right && (
            <button onClick={() => scrollCategories(1)} aria-label="Next categories"
              className="absolute right-2 top-[68px] z-10 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-[#e9ded0] bg-[#fffdf8]/95 text-[#504540] shadow-md backdrop-blur-sm transition hover:bg-white sm:right-3 sm:top-[95px] sm:h-11 sm:w-11">
              <ChevronRight size={21} />
            </button>
          )}
            </>
          )}
        </div>

      </section>


      {/* FEATURED PRODUCTS */}

      <section className="crochet-featured">

        <div className="crochet-section">

          <div className="crochet-section-heading" data-reveal="up">
            <span>Crafted with love</span>
            <h2>Featured pieces</h2>
            <p>
              A few favourites from our crochet corner.
            </p>
          </div>

          {loading ? (
            <Loading />
          ) : error ? (
            <ErrorBox msg={error} retry={reload} />
          ) : featured.length ? (
            <div className="grid-p">
              {featured.map((product, index) => (
                <div
                  key={product.id}
                  data-reveal="up"
                  style={{ '--reveal-delay': `${index * 80}ms` }}
                >
                  <ProductCard p={product} />
                </div>
              ))}
            </div>
          ) : (
            <p className="py-10 text-center text-ink/60">
              Our featured collection is coming soon.
            </p>
          )}

          <div className="text-center mt-10" data-reveal="up">
            <Link to="/shop" className="crochet-secondary">
              View all pieces
              <ArrowRight size={15} />
            </Link>
          </div>

        </div>

      </section>


      {/* OUR STORY */}

      <section className="crochet-story" id="story">

        <div className="crochet-story-inner">

          <div className="crochet-story-image" data-reveal="left">

            {aboutImage ? (
              <img
                src={optimizeImage(aboutImage, 700)}
                alt="Our handmade crochet work"
                width="700"
                height="700"
                loading="lazy"
                decoding="async"
              />
            ) : (
              <div className="crochet-placeholder">
                🧶🌸
              </div>
            )}

          </div>

          <div className="crochet-story-content" data-reveal="right" style={{ '--reveal-delay': '100ms' }}>

            <span className="crochet-kicker">
              A little about us
            </span>

            <h2>
              Every stitch tells a story.
            </h2>

            <p>
              My love for crochet began when I was just a little girl, learning
              the art at school. Years passed, and my little crochet kit slowly
              found its way to the back of the cupboard, almost forgotten.
            </p>

            <p>
              During the lockdown, my Mom thought it was time to let go of that
              old kit that had been collecting dust. But before saying goodbye,
              I decided to give crochet one more try. Just a little attempt to
              see if I still remembered how to do it.
            </p>

            <p>
              Little did I know that I was about to rediscover something I would
              fall in love with all over again!
            </p>

            <p>
              What started as a trip down memory lane soon became a source of
              happiness I can't quite put into words. There's something so
              special about turning a simple strand of yarn into something made
              with your own hands.
            </p>

            <p>
              And that's how Crochet By Balki came to life. I started this
              little space to share the joy I've found in every loop, every
              stitch and every finished and unfinished project.
            </p>

            <p>
              I hope these little handmade pieces bring you even a fraction of
              the happiness they've brought me. After all, something made with
              love deserves to be shared. ♡
            </p>

            <div className="crochet-signature">
              With love, Balki ♡
            </div>

            <Link to="/shop" className="crochet-primary">
              Explore our Collections
              <ArrowRight size={16} />
            </Link>

          </div>

        </div>

      </section>


      {/* WHY CHOOSE HANDMADE */}
      {/*
      <section className="crochet-section">

        <div className="crochet-section-heading" data-reveal="up">
          <span>The handmade difference</span>
          <h2>Why choose handmade?</h2>
          <p>
            Little details make every piece feel extra special.
          </p>
        </div>

        <div className="crochet-why-grid">

          {WHY.map(({ icon: Icon, title, text }, index) => (
            <article
              className="crochet-why-card"
              key={title}
              data-reveal="scale"
              style={{ '--reveal-delay': `${index * 75}ms` }}
            >

              <div className="why-icon">
                <Icon size={25} />
              </div>

              <h3>{title}</h3>

              <p>{text}</p>

            </article>
          ))}

        </div>

      </section>
      */}


      {/* KIND WORDS */}

      <section className="crochet-testimonials">

        <div className="crochet-section-heading" data-reveal="up">
          <span>A little love from our customers</span>
          <h2>Kind words</h2>
        </div>

        <div className="crochet-testimonial-grid">

          {TST.map(([quote, name], index) => (
            <article
              className="crochet-testimonial"
              key={name}
              data-reveal="up"
              style={{ '--reveal-delay': `${index * 90}ms` }}
            >

              <div className="testimonial-stars">
                ★★★★★
              </div>

              <blockquote>
                “{quote}”
              </blockquote>

              <span>{name}</span>

            </article>
          ))}

        </div>

      </section>

    </div>
  )
}