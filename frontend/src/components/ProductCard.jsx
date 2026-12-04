import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { MessageCircle, ChevronLeft, ChevronRight } from 'lucide-react'
import Art from './Art'
import { useStore } from '../context/StoreContext'
import { inr, waLink } from '../utils/format'

export default function ProductCard({ p }) {
  const { settings } = useStore()
  const scroller = useRef(null)
  const [index, setIndex] = useState(0)

  const slides = p.images?.length ? p.images : [null]
  const many = slides.length > 1

  const onScroll = () => {
    const el = scroller.current
    if (el) setIndex(Math.round(el.scrollLeft / el.clientWidth))
  }

  const go = (dir, e) => {
    e.preventDefault()
    e.stopPropagation()
    const el = scroller.current
    el.scrollTo({ left: (index + dir) * el.clientWidth, behavior: 'smooth' })
  }

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl bg-[#fffdfa] shadow-[0_5px_20px_rgba(73,55,43,0.08)] transition duration-300 hover:-translate-y-1 hover:shadow-lg">

      {/* Product Image Carousel (swipe or use arrows, no need to open the product) */}
      <div className="relative aspect-square overflow-hidden rounded-t-2xl">

        <div
          ref={scroller}
          onScroll={onScroll}
          className="flex h-full snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {slides.map((_, k) => (
            <Link
              key={k}
              to={`/product/${p.id}`}
              className="block h-full w-full shrink-0 snap-center overflow-hidden"
              aria-label={`View ${p.name}`}
            >
              <Art
                {...p.art}
                images={p.images}
                imageIndex={k}
                w={400}
                sizes="(max-width: 600px) 50vw, (max-width: 900px) 33vw, 300px"
                label={p.name}
                className="h-full w-full transition duration-500 group-hover:scale-105"
              />
            </Link>
          ))}
        </div>

        {p.best ? (
          <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-[#fffdfa] px-3 py-1 text-[10px] font-semibold tracking-wider text-[#806e60]">
            BESTSELLER
          </span>
        ) : null}

        {many && index > 0 ? (
          <button
            type="button"
            onClick={e => go(-1, e)}
            aria-label="Previous image"
            className="absolute left-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-[#fffdfa]/90 text-[#5d493b] opacity-0 shadow transition group-hover:opacity-100 [@media(hover:none)]:opacity-100"
          >
            <ChevronLeft size={18} />
          </button>
        ) : null}

        {many && index < slides.length - 1 ? (
          <button
            type="button"
            onClick={e => go(1, e)}
            aria-label="Next image"
            className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-[#fffdfa]/90 text-[#5d493b] opacity-0 shadow transition group-hover:opacity-100 [@media(hover:none)]:opacity-100"
          >
            <ChevronRight size={18} />
          </button>
        ) : null}

        {many ? (
          <div className="pointer-events-none absolute bottom-2 left-0 right-0 flex justify-center gap-1.5">
            {slides.map((_, k) => (
              <span
                key={k}
                className={`h-1.5 rounded-full transition-all ${
                  k === index ? 'w-4 bg-[#fffdfa]' : 'w-1.5 bg-[#fffdfa]/60'
                }`}
              />
            ))}
          </div>
        ) : null}

      </div>

      {/* Product Details */}
      <div className="flex flex-1 flex-col p-3 sm:p-4">

        {/* Product Name */}
        <h3 className="flex min-h-[44px] items-center font-serif text-[16px] leading-snug text-[#40352f] sm:text-lg">
          <Link
            to={`/product/${p.id}`}
            className="line-clamp-2 transition-colors hover:text-[#71836e]"
          >
            {p.name}
          </Link>
        </h3>

        {/* Price */}
        <p className="mt-1 text-sm font-bold text-[#5d493b]">
          {inr(p.price)}
        </p>


        {/* WhatsApp Button */}
        <a
          href={waLink(p, settings.whatsapp)}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 flex items-center justify-center gap-2 rounded-full bg-[#71836e] px-3 py-2.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#5d705a] sm:text-xs"
        >
          <MessageCircle size={15} />
          Enquire on WhatsApp
        </a>

      </div>
    </article>
  )
}