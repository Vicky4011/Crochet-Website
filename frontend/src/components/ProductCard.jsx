import { Link } from 'react-router-dom'
import { MessageCircle } from 'lucide-react'
import Art from './Art'
import { useStore } from '../context/StoreContext'
import { inr, waLink } from '../utils/format'

export default function ProductCard({ p }) {
  const { settings } = useStore()
  const sold = p.status === 'sold'

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl bg-card transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-coffee/20">

      {/* Product Image */}
      <Link
        to={`/product/${p.id}`}
        className="relative block aspect-square overflow-hidden"
        aria-label={`View ${p.name}`}
      >
        <Art
          {...p.art}
          images={p.images}
          label={p.name}
          className={`h-full w-full transition duration-500 group-hover:scale-105 ${
            sold ? 'saturate-50' : ''
          }`}
        />

        {sold ? (
          <span className="absolute left-2 top-2 rounded-full bg-ink px-3 py-0.5 text-xs font-semibold text-white sm:left-3 sm:top-3">
            SOLD
          </span>
        ) : (
          p.best && (
            <span className="absolute right-2 top-2 rounded-full bg-sage px-3 py-0.5 text-xs font-semibold text-white sm:right-3 sm:top-3">
              Best seller
            </span>
          )
        )}
      </Link>

      {/* Product Details */}
      <div className="flex min-h-[205px] flex-1 flex-col items-center gap-1 p-3 text-center sm:p-4">

        {/* Product Name */}
        <h3 className="flex min-h-[3.2rem] w-full items-center justify-center text-base sm:text-lg">
          <Link
            to={`/product/${p.id}`}
            className="line-clamp-2"
          >
            {p.name}
          </Link>
        </h3>

        {/* Product Description */}
        <p className="hidden h-10 max-w-[30ch] overflow-hidden text-sm text-ink/60 sm:block">
          {p.description}
        </p>

        {/* Price and Availability */}
        <div className="flex min-h-[4rem] flex-col items-center justify-center">
          <p className="font-semibold text-coffee">
            {inr(p.price)}
          </p>

          <span
            className={`block min-h-[1.5rem] text-xs font-medium ${
              sold ? 'text-[#a6544a]' : 'text-sage'
            }`}
          >
            {sold ? 'Sold – can be remade' : 'Available'}
          </span>
        </div>

        {/* WhatsApp Enquiry Button */}
        <a
          href={waLink(p, settings.whatsapp)}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-wa btn-sm mt-auto flex w-full max-w-[190px] items-center justify-center gap-2 px-3 py-2 text-xs"
        >
          <MessageCircle size={15} />
          <span>Enquire on WhatsApp</span>
        </a>

      </div>
    </article>
  )
}