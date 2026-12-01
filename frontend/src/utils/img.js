// Ask Cloudinary for a smaller, modern-format copy of an uploaded photo.
// f_auto = best format for the browser (WebP/AVIF), q_auto = smart quality,
// w_N = resize to N pixels wide. Non-Cloudinary URLs are returned unchanged.
export function optimizeImage(url, width = 800) {
  if (!url || !url.includes('/image/upload/')) return url

  // The API already adds a 1200px version to every photo. Remove any existing
  // transformation first, so each spot on the site gets only the size it needs.
  const clean = url.replace(/\/image\/upload\/(?:[a-z]{1,3}_[^/]*\/)+/, '/image/upload/')

  return clean.replace('/image/upload/', `/image/upload/f_auto,q_auto,c_limit,w_${width}/`)
}