import { Link } from 'react-router-dom'
import { MessageCircle } from 'lucide-react'
import Art from './Art'
import { useStore } from '../context/StoreContext'
import { inr, waLink } from '../utils/format'

export default function ProductCard({ p }) {
  const { settings } = useStore()
  const sold = p.status === 'sold'

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl bg-[#fffdfa] shadow-[0_5px_20px_rgba(73,55,43,0.08)] transition duration-300 hover:-translate-y-1 hover:shadow-lg">

      {/* Product Image */}
      <Link
        to={`/product/${p.id}`}
        className="relative block aspect-square overflow-hidden rounded-t-2xl"
        aria-label={`View ${p.name}`}
      >
        <Art
          {...p.art}
          images={p.images}
          w={400}
          sizes="(max-width: 600px) 50vw, (max-width: 900px) 33vw, 300px"
          label={p.name}
          className={`h-full w-full transition duration-500 group-hover:scale-105 ${
            sold ? 'saturate-50' : ''
          }`}
        />

        {sold ? (
          <span className="absolute left-3 top-3 rounded-full bg-[#40352f] px-3 py-1 text-[10px] font-semibold tracking-wider text-white">
            SOLD
          </span>
        ) : p.best ? (
          <span className="absolute left-3 top-3 rounded-full bg-[#fffdfa] px-3 py-1 text-[10px] font-semibold tracking-wider text-[#806e60]">
            BESTSELLER
          </span>
        ) : null}
      </Link>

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

        {/* Availability */}
        <p
          className={`mt-1 text-[10px] font-medium ${
            sold ? 'text-[#a6544a]' : 'text-[#789078]'
          }`}
        >
          {sold ? 'Sold – can be remade' : 'Available'}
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