// Ask Cloudinary for a smaller, modern-format copy of an uploaded photo.
// f_auto = best format for the browser (WebP/AVIF), q_auto = smart quality,
// w_N = resize to N pixels wide. Non-Cloudinary URLs are returned unchanged.
export function optimizeImage(url, width = 800) {
  if (!url || !url.includes('/image/upload/')) return url
  if (/\/image\/upload\/[^/]*(f_auto|w_\d+)/.test(url)) return url
  return url.replace('/image/upload/', `/image/upload/f_auto,q_auto,c_limit,w_${width}/`)
}