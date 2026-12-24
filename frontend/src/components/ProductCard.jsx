import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { MessageCircle } from 'lucide-react'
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
      <div className="flex flex-1 flex-col gap-2 p-3 sm:p-4">

        {/* Product Name */}
        <h3 className="flex min-h-[46px] items-start font-serif text-[15px] leading-snug text-[#40352f] sm:min-h-[50px] sm:text-lg">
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
          className="mt-auto flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-[#71836e] px-2.5 py-2.5 text-[10.5px] font-semibold text-white transition-colors hover:bg-[#5d705a] sm:gap-2 sm:px-3 sm:text-xs"
        >
          <MessageCircle size={14} className="shrink-0 sm:size-[15px]" />
          <span className="mt-0.5 sm:mt-0">Enquire on WhatsApp</span>
        </a>

      </div>
    </article>
  )
}