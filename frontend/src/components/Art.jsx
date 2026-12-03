import { useState } from 'react'
import { art } from '../utils/art'
import { optimizeImage } from '../utils/img'

// Prefer uploaded product photography; retain the existing illustration as a graceful fallback.
export default function Art({
  t,
  c,
  bg,
  k = 0,
  label,
  className = '',
  images = [],
  imageIndex = 0,
  w = 800,
  sizes,
  eager = false
}) {
  const [failed, setFailed] = useState('')

  const raw = images?.length
    ? images[Math.min(imageIndex, images.length - 1)]?.url
    : null

  const src = raw && failed !== raw ? optimizeImage(raw, w) : null

  return src ? (
    <img
      src={src}
      srcSet={
        sizes
          ? [0.5, 1, 1.5]
              .map(m => Math.round(w * m))
              .map(x => `${optimizeImage(raw, x)} ${x}w`)
              .join(', ')
          : `${src} 1x, ${optimizeImage(raw, w * 2)} 2x`
      }
      sizes={sizes}
      width={w}
      height={w}
      onError={() => setFailed(raw)}
      alt={label || 'Crochet product'}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      fetchPriority={eager ? 'high' : 'auto'}
      className={`block object-cover ${className}`}
    />
  ) : (
    <div
      role="img"
      aria-label={label || 'Crochet product'}
      className={`art ${className}`}
      dangerouslySetInnerHTML={{ __html: art(t, c, bg, k) }}
    />
  )
}

export const Defs = () => (
  <svg width="0" height="0" className="absolute" aria-hidden="true">
    <defs>
      <pattern id="st" width="9" height="9" patternUnits="userSpaceOnUse">
        <path
          d="M1.5 1.5l3 4.5 3-4.5"
          stroke="rgba(255,255,255,.4)"
          strokeWidth="1.3"
          fill="none"
          strokeLinecap="round"
        />
      </pattern>
    </defs>
  </svg>
)