import { catArt } from '../data/seed'

const API_BASE = (
  import.meta.env.VITE_API_URL || 'http://localhost:8000/api'
).replace(/\/$/, '')

const TOKEN_KEY = 'loop-lane-token'

let categoryRecords = []

// --------------------------------------
// Authentication
// --------------------------------------

function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}

// --------------------------------------
// API request handler
// --------------------------------------

async function request(path, options = {}) {
  const headers = new Headers(options.headers || {})
  const authToken = getToken()

  if (authToken) {
    headers.set('Authorization', `Bearer ${authToken}`)
  }

  if (options.body && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json')
  }

  let response

  try {
    response = await fetch(`${API_BASE}${path}`, {
  ...options,
  headers,
  cache: 'no-store',
})
  } catch {
    throw new Error(
      'Cannot reach the server. Check that the API is running and try again.'
    )
  }

  if (response.status === 204) return null

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    if (response.status === 401 && authToken) {
      localStorage.removeItem(TOKEN_KEY)
    }

    const detail = data.detail

    const message = Array.isArray(detail)
      ? detail.map(item => item.msg).join(', ')
      : detail || `Request failed (${response.status})`

    throw new Error(message)
  }

  return data
}

// --------------------------------------
// Direct Cloudinary image uploads
// --------------------------------------

const UPLOAD_MAX_EDGE = 1600      // px, longest side
const UPLOAD_QUALITY = 0.82      // JPEG quality
const UPLOAD_SKIP_BELOW = 400 * 1024
const UPLOAD_RETRIES = 3
const UPLOAD_CONCURRENCY = 2

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

// Phone photos are often 3-5 MB. Shrinking them first makes uploads
// much faster and far more reliable on mobile networks.
async function compressImage(file) {
  if (file.size < UPLOAD_SKIP_BELOW) return file

  try {
    const bitmap = await createImageBitmap(file)
    const scale = Math.min(
      1,
      UPLOAD_MAX_EDGE / Math.max(bitmap.width, bitmap.height)
    )
    const width = Math.round(bitmap.width * scale)
    const height = Math.round(bitmap.height * scale)

    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height

    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#fff' // avoids black background on transparent PNGs
    ctx.fillRect(0, 0, width, height)
    ctx.drawImage(bitmap, 0, 0, width, height)
    bitmap.close?.()

    const blob = await new Promise(resolve =>
      canvas.toBlob(resolve, 'image/jpeg', UPLOAD_QUALITY)
    )

    if (!blob || blob.size >= file.size) return file

    return new File(
      [blob],
      `${file.name.replace(/\.[^.]+$/, '')}.jpg`,
      { type: 'image/jpeg' }
    )
  } catch {
    return file // fall back to the original file
  }
}

async function uploadOneImage(file, credentials) {
  const url = `https://api.cloudinary.com/v1_1/${credentials.cloud_name}/image/upload`

  for (let attempt = 1; attempt <= UPLOAD_RETRIES; attempt++) {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('api_key', credentials.api_key)
    formData.append('timestamp', String(credentials.timestamp))
    formData.append('signature', credentials.signature)
    formData.append('folder', credentials.folder)

    let response

    try {
      response = await fetch(url, { method: 'POST', body: formData })
    } catch {
      if (attempt < UPLOAD_RETRIES) {
        await sleep(800 * attempt)
        continue
      }

      throw new Error(
        navigator.onLine === false
          ? 'You appear to be offline. Check your connection and try again.'
          : 'Unable to connect to Cloudinary. Please try again.'
      )
    }

    const result = await response.json().catch(() => ({}))

    if (response.ok) {
      return { url: result.secure_url, public_id: result.public_id }
    }

    // Retry temporary Cloudinary/server problems only.
    if ((response.status >= 500 || response.status === 429) && attempt < UPLOAD_RETRIES) {
      await sleep(800 * attempt)
      continue
    }

    throw new Error(result.error?.message || 'Image upload failed.')
  }
}

export async function uploadProductImages(files) {
  if (!files?.length) return []

  // Request secure upload credentials from our backend
  const credentials = await request('/products/upload-signature', {
    method: 'POST',
  })

  // Results keep the same order as the selected files, because the
  // "main image" choice depends on that order.
  const uploaded = new Array(files.length)
  let next = 0

  async function worker() {
    while (next < files.length) {
      const index = next++
      const prepared = await compressImage(files[index])
      uploaded[index] = await uploadOneImage(prepared, credentials)
    }
  }

  await Promise.all(
    Array.from(
      { length: Math.min(UPLOAD_CONCURRENCY, files.length) },
      worker
    )
  )

  return uploaded
}

// --------------------------------------
// Product formatting
// --------------------------------------

function productFromApi(product) {
  const images = [...(product.images || [])].sort(
    (a, b) => Number(b.is_primary) - Number(a.is_primary)
  )

  return {
    ...product,

    art: {
      t: catArt[product.category] || 'bag',
      c: '#a98f7a',
      bg: '#eee4d6',
    },

    images,
  }
}

// --------------------------------------
// Settings formatting
// --------------------------------------

function normalizeIntroArray(arr) {
  const list = Array.isArray(arr) ? arr.slice(0, 6) : []
  while (list.length < 6) list.push(null)
  return list
}

function settingsFromApi(settings) {
  return {
    businessName:
      settings.businessName ||
      settings.business_name ||
      'Crochet By Balki',

    whatsapp: settings.whatsapp || '',
    email: settings.email || 'crochetbybalki@gmail.com',
    phone: settings.phone || '',

    homepageImageId: settings.homepageImageId ??
      settings.homepage_image_id ?? null,

    aboutImageId: settings.aboutImageId ??
      settings.about_image_id ?? null,

    homepageImageUrl: settings.homepageImageUrl ??
      settings.homepage_image_url ?? null,

    aboutImageUrl: settings.aboutImageUrl ??
      settings.about_image_url ?? null,

    introImageIds: normalizeIntroArray(
      settings.introImageIds ?? settings.intro_image_ids
    ),

    introImageUrls: normalizeIntroArray(
      settings.introImageUrls ?? settings.intro_image_urls
    ),
  }
}

// --------------------------------------
// Categories
// --------------------------------------

export async function getCategories() {
  categoryRecords = await request('/categories')
  return categoryRecords.map(category => category.name)
}

export async function getCategoryRecords() {
  categoryRecords = await request('/categories')
  return categoryRecords
}

async function ensureCategories() {
  if (!categoryRecords.length) {
    await getCategoryRecords()
  }
}

// --------------------------------------
// Product FormData
// --------------------------------------

async function productPayload(product, partial = false) {
  const has = key =>
    Object.prototype.hasOwnProperty.call(product, key)

  const payload = {}

  if (!partial || has('name')) {
    payload.name = product.name?.trim()
  }

  if (!partial || has('description')) {
    payload.description = product.description ?? ''
  }

  if (!partial || has('price')) {
    const price = Number(product.price)

    if (!Number.isFinite(price) || price <= 0) {
      throw new Error('Enter a valid product price')
    }

    payload.price = Math.round(price)
  }

  if (!partial || has('category_id') || has('category')) {
    await ensureCategories()

    let categoryId = product.category_id

    if (product.category) {
      const selectedCategory = categoryRecords.find(
        category => category.name === product.category
      )

      if (!selectedCategory) {
        throw new Error('Please select a valid category')
      }

      categoryId = selectedCategory.id
    }

    if (!categoryId && !partial) {
      throw new Error('Please select a valid category')
    }

    if (categoryId) {
      payload.category_id = Number(categoryId)
    }
  }

  if (!partial || has('featured')) {
    payload.featured = !!product.featured
  }

  if (!partial || has('best')) {
    payload.best = !!product.best
  }

  if (!partial || has('specs')) {
    payload.specs = product.specs || []
  }

  // Upload images directly to Cloudinary.
  payload.images = await uploadProductImages(
    Array.isArray(product.newImages)
      ? product.newImages
      : []
  )

  // Main image selection for new products.
  if (!partial && has('primary_image_index')) {
    payload.primary_image_index = product.primary_image_index
  }

  // Main image selection for existing products.
  if (partial && has('primary_image_id') && product.primary_image_id != null) {
    payload.primary_image_id = product.primary_image_id
  }

  if (partial && has('primary_image_new_index') && product.primary_image_new_index != null) {
    payload.primary_image_new_index = product.primary_image_new_index
  }

  // Existing image removal.
  payload.remove_image_ids =
    product.remove_image_ids ||
    product.removeImageIds ||
    []

  return payload
}

// --------------------------------------
// Products
// --------------------------------------

export async function getProducts() {
  const products = await request('/products')
  return products.map(productFromApi)
}

export async function getProduct(id) {
  return productFromApi(await request(`/products/${id}`))
}

export async function createProduct(product) {
  const body = await productPayload(product)

  return productFromApi(
    await request('/products', {
      method: 'POST',
      body: JSON.stringify(body),
    })
  )
}

export async function updateProduct(id, patch) {
  const body = await productPayload(patch, true)

  return productFromApi(
    await request(`/products/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    })
  )
}

export async function deleteProduct(id) {
  return request(`/products/${id}`, {
    method: 'DELETE',
  })
}

// --------------------------------------
// Category management
// --------------------------------------

export async function uploadCategoryImage(categoryId, file) {
  const [uploaded] = await uploadProductImages([file])
  const updated = await request(`/categories/${categoryId}/image`, {
    method: 'PUT', body: JSON.stringify(uploaded),
  })
  categoryRecords = categoryRecords.map(item => item.id === categoryId ? updated : item)
  return updated
}

export async function removeCategoryImage(categoryId) {
  const updated = await request(`/categories/${categoryId}/image`, { method: 'DELETE' })
  categoryRecords = categoryRecords.map(item => item.id === categoryId ? updated : item)
  return updated
}

export async function addCategory(name) {
  const category = await request('/categories', {
    method: 'POST',
    body: JSON.stringify({ name }),
  })

  categoryRecords.push(category)

  return category
}

export async function renameCategory(oldName, newName) {
  await ensureCategories()

  const category = categoryRecords.find(
    item => item.name === oldName
  )

  if (!category) {
    throw new Error('Category not found. Refresh and try again.')
  }

  const updated = await request(`/categories/${category.id}`, {
    method: 'PUT',
    body: JSON.stringify({ name: newName }),
  })

  categoryRecords = categoryRecords.map(item =>
    item.id === category.id ? updated : item
  )

  return updated
}

export async function deleteCategory(name) {
  await ensureCategories()

  const category = categoryRecords.find(
    item => item.name === name
  )

  if (!category) {
    throw new Error('Category not found. Refresh and try again.')
  }

  await request(`/categories/${category.id}`, {
    method: 'DELETE',
  })

  categoryRecords = categoryRecords.filter(
    item => item.id !== category.id
  )
}

// --------------------------------------
// Website settings
// --------------------------------------

export async function getSettings() {
  return settingsFromApi(await request('/settings'))
}

export async function updateSettings(settings) {
  const payload = {
    businessName: settings.businessName,

    whatsapp: String(settings.whatsapp || '').replace(/\D/g, ''),

    email: settings.email || 'crochetbybalki@gmail.com',
    phone: settings.phone || '',

    homepageImageId: settings.homepageImageId
      ? Number(settings.homepageImageId)
      : null,

    aboutImageId: settings.aboutImageId
      ? Number(settings.aboutImageId)
      : null,

    introImageIds: normalizeIntroArray(settings.introImageIds).map(id =>
      id ? Number(id) : null
    ),
  }

  return settingsFromApi(
    await request('/settings', {
      method: 'PUT',
      body: JSON.stringify(payload),
    })
  )
}

// --------------------------------------
// Admin authentication
// --------------------------------------

export async function login(email, password) {
  const result = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })

  localStorage.setItem(TOKEN_KEY, result.access_token)

  return result.user
}

export async function logout() {
  try {
    if (getToken()) {
      await request('/auth/logout', {
        method: 'POST',
      })
    }
  } finally {
    localStorage.removeItem(TOKEN_KEY)
  }
}

export function session() {
  const authToken = getToken()

  return authToken ? { token: authToken } : null
}

export async function me() {
  return request('/auth/me')
}