import { useState, useRef, useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  MessageCircle,
  Share2,
  X,
  Copy,
  Check
} from 'lucide-react'
import Art from '../components/Art'
import ProductCard from '../components/ProductCard'
import { Heading, Loading } from '../components/ui'
import { useStore } from '../context/StoreContext'
import { inr, waLink } from '../utils/format'
import useTitle from '../hooks/useTitle'

const BG = [null, '#f3ece0', '#e3e9da', '#ece1d1']
const LB = ['Material', 'Size', 'Details', 'Care']

export default function ProductDetails() {
  const { id } = useParams()
  const { products, settings, loading } = useStore()

  const [i, setI] = useState(0)
  const [shareOpen, setShareOpen] = useState(false)
  const [copied, setCopied] = useState(false)

  const mainRef = useRef(null)
  const thumbsRef = useRef(null)
  const lock = useRef(false)
  const timer = useRef(null)

  const p = products.find(x => String(x.id) === id)

  useEffect(() => {
    setI(0)
  }, [id])

  useEffect(() => {
    if (!shareOpen) return
    const onKey = e => {
      if (e.key === 'Escape') setShareOpen(false)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [shareOpen])

  // Keep the active thumbnail visible by scrolling only the thumbnail strip.
  useEffect(() => {
    const strip = thumbsRef.current
    const btn = strip?.children[i]

    if (!btn) return

    const sr = strip.getBoundingClientRect()
    const br = btn.getBoundingClientRect()

    if (br.left < sr.left) {
      strip.scrollBy({ left: br.left - sr.left, behavior: 'smooth' })
    } else if (br.right > sr.right) {
      strip.scrollBy({ left: br.right - sr.right, behavior: 'smooth' })
    }
  }, [i])

  useTitle(
    p
      ? `${p.name} | ${settings.businessName}`
      : `Product not found | ${settings.businessName || 'Crochet By Balki'}`,
    p?.description
  )

  if (loading) return <Loading />

  if (!p) {
    return (
      <div className="wrap py-24 text-center">
        <h1 className="text-3xl">We couldn’t find that product</h1>
        <Link to="/shop" className="btn btn-pri mt-6">
          Back to shop
        </Link>
      </div>
    )
  }

  const rel = [
    ...products.filter(x => x.id !== p.id && x.category === p.category),
    ...products.filter(x => x.id !== p.id && x.category !== p.category)
  ].slice(0, 4)

  const n = p.images?.length ? p.images.length : 4

  const to = k => {
    const el = mainRef.current
    if (!el) return

    lock.current = true
    clearTimeout(timer.current)

    timer.current = setTimeout(() => {
      lock.current = false
    }, 700)

    setI(k)
    el.scrollTo({
      left: k * el.clientWidth,
      behavior: 'smooth'
    })
  }

  const onScroll = e => {
    if (lock.current) return

    const el = e.currentTarget
    const k = Math.round(el.scrollLeft / el.clientWidth)

    if (k !== i) setI(k)
  }

  // Share the current product page.
  const productUrl = window.location.href
  const shareText = `Check out ${p.name} at ${settings.businessName}!`

  const copyProductLink = async () => {
    try {
      await navigator.clipboard.writeText(productUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      const input = document.createElement('textarea')
      input.value = productUrl
      document.body.appendChild(input)
      input.select()
      document.execCommand('copy')
      document.body.removeChild(input)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const nativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: p.name,
          text: shareText,
          url: productUrl
        })
      } catch (error) {
        if (error.name !== 'AbortError') {
          console.error('Sharing failed:', error)
        }
      }
    } else {
      copyProductLink()
    }
  }

  return (
    <div className="wrap py-6 sm:py-10">
      <p className="mb-5 text-sm text-ink/60">
        <Link to="/" className="text-coffee">Home</Link>
        {' / '}
        <Link to="/shop" className="text-coffee">Shop</Link>
        {' / '}
        {p.name}
      </p>

      <div className="grid gap-6 lg:grid-cols-2 lg:gap-12">
        <div data-reveal="left">
          <div className="relative overflow-hidden rounded-3xl">
            <div
              key={p.id}
              ref={mainRef}
              onScroll={onScroll}
              className="flex snap-x snap-mandatory overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {Array.from({ length: n }, (_, k) => (
                <div key={k} className="w-full shrink-0 snap-center">
                  <Art
                    {...p.art}
                    images={p.images}
                    w={800}
                    sizes="(min-width: 1024px) 560px, 100vw"
                    eager={k === 0}
                    imageIndex={k}
                    bg={BG[k] || p.art.bg}
                    k={k}
                    label={p.name}
                    className="aspect-square w-full"
                  />
                </div>
              ))}
            </div>
          </div>

          <div
            ref={thumbsRef}
            className="mt-3 flex snap-x gap-2 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {(p.images?.length ? p.images : [null, null, null, null]).map((_, k) => (
              <button
                key={k}
                onClick={() => to(k)}
                aria-label={`Image ${k + 1}`}
                className={`w-[calc((100%-1.5rem)/4)] shrink-0 snap-start overflow-hidden rounded-xl border-2 ${
                  i === k ? 'border-coffee' : 'border-transparent'
                }`}
              >
                <Art
                  {...p.art}
                  images={p.images}
                  w={160}
                  imageIndex={k}
                  bg={BG[k] || p.art.bg}
                  k={k}
                  className="aspect-square"
                />
              </button>
            ))}
          </div>
        </div>

        <div data-reveal="right" style={{ '--reveal-delay': '80ms' }}>
          <span className="tag">{p.category}</span>

          <h1 className="mt-3 text-3xl sm:text-4xl">
            {p.name}
          </h1>

          <p className="mt-2 flex flex-wrap items-center gap-3">
            <span className="font-serif text-3xl font-semibold text-coffee">
              {inr(p.price)}
            </span>
          </p>

          <p className="mt-3 text-ink/70">
            {p.description} Each piece is crocheted by hand, so small variations make yours unique.
          </p>

          <dl className="my-5 text-sm">
            {p.specs.map((s, n) => (
              <div
                key={n}
                className="flex gap-4 border-b border-beige py-2.5"
              >
                <dt className="w-2/5 text-ink/60">{LB[n]}</dt>
                <dd>{s}</dd>
              </div>
            ))}
          </dl>

          <a
            href={waLink(p, settings.whatsapp)}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-wa w-full py-3.5 shadow-sm"
          >
            <MessageCircle size={18} />
            Enquire on WhatsApp
          </a>

          {/* Share button */}
          <button
            type="button"
            onClick={() => setShareOpen(true)}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-full border border-coffee/30 bg-transparent py-3.5 text-sm font-semibold text-coffee transition hover:bg-coffee/5"
          >
            <Share2 size={18} />
            Share this product
          </button>

          <p className="mt-3 text-xs text-ink/60">
            No cart or online payment. Chat with us, confirm the details, then pay as agreed.
          </p>
        </div>
      </div>

      <section className="py-14">
        <div data-reveal="up">
          <Heading>You may also love</Heading>
        </div>
        <div className="grid-p">
          {rel.map((x, index) => (
            <div
              key={x.id}
              data-reveal="up"
              style={{ '--reveal-delay': `${index * 75}ms` }}
            >
              <ProductCard p={x} />
            </div>
          ))}
        </div>
      </section>

      {/* Share popup */}
      {shareOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4"
          onClick={() => setShareOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="share-title"
            className="w-full max-w-sm rounded-3xl bg-card p-6 shadow-2xl"
            onClick={e => e.stopPropagation()}
          >
            <div className="mb-5 flex items-center justify-between">
              <h2 id="share-title" className="text-xl font-semibold">
                Share this product
              </h2>

              <button
                type="button"
                onClick={() => setShareOpen(false)}
                aria-label="Close share popup"
                className="grid h-9 w-9 place-items-center rounded-full bg-beige/60 transition hover:bg-beige"
              >
                <X size={19} />
              </button>
            </div>

            <p className="mb-5 text-sm text-ink/60">
              Share {p.name} with your friends and family.
            </p>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={nativeShare}
                className="flex flex-col items-center gap-2 rounded-2xl bg-sage/10 p-4 text-sm font-medium text-ink transition hover:bg-sage/20"
              >
                <Share2 size={24} />
                More options
              </button>

              <a
                href={`https://wa.me/?text=${encodeURIComponent(`${shareText} ${productUrl}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-col items-center gap-2 rounded-2xl bg-[#25D366]/10 p-4 text-sm font-medium text-ink transition hover:bg-[#25D366]/20"
              >
                <MessageCircle size={24} className="text-[#25D366]" />
                WhatsApp
              </a>

              <a
                href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(productUrl)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-col items-center gap-2 rounded-2xl bg-[#1877F2]/10 p-4 text-sm font-medium text-ink transition hover:bg-[#1877F2]/20"
              >
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="#1877F2"
                  aria-hidden="true"
                >
                  <path d="M13.5 22v-8.2h2.7l.4-3.2h-3.1V8.6c0-.9.3-1.6 1.6-1.6h1.7V4.1c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.3H7.3v3.2h2.8V22h3.4z" />
                </svg>
                Facebook
              </a>

              <button
                type="button"
                onClick={copyProductLink}
                className="flex flex-col items-center gap-2 rounded-2xl bg-coffee/10 p-4 text-sm font-medium text-ink transition hover:bg-coffee/20"
              >
                {copied ? (
                  <Check size={24} className="text-sage" />
                ) : (
                  <Copy size={24} />
                )}
                {copied ? 'Copied!' : 'Copy link'}
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShareOpen(false)}
              className="mt-5 w-full rounded-full bg-coffee/10 py-3 text-sm font-semibold text-coffee transition hover:bg-coffee/20"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  )
}