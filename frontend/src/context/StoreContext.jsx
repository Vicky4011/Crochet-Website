import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useRef
} from 'react'

import * as api from '../services/api'

const Ctx = createContext()

export const useStore = () => useContext(Ctx)

const CACHE_KEY = 'loop-lane-store-cache'

function readCache() {
  try {
    const cached = localStorage.getItem(CACHE_KEY)
    return cached ? JSON.parse(cached) : null
  } catch {
    return null
  }
}

export function StoreProvider({ children }) {
  const cached = readCache()

  const [products, setP] = useState(cached?.products || [])
  const [categories, setC] = useState(cached?.categories || [])
  const [categoryDetails, setCategoryDetails] = useState(cached?.categoryDetails || [])
  const [settings, setS] = useState(
    cached?.settings || {
      businessName: 'Crochet By Balki',
      whatsapp: '',
      email: 'crochetbybalki@gmail.com'
    }
  )

  const [loading, setL] = useState(!cached)
  const [error, setE] = useState('')
  const [toast, setT] = useState('')
  const [admin, setA] = useState(api.session())
  const [busy, setBusy] = useState('')
  const busyRef = useRef(false)

  const load = useCallback(async () => {
    try {
      // Fetch category records once; derive the names from the same response.
      // This avoids sending two identical category requests on every load.
      const [p, details, s] = await Promise.all([
        api.getProducts(),
        api.getCategoryRecords(),
        api.getSettings()
      ])
      const c = details.map(category => category.name)

      setP(p)
      setC(c)
      setCategoryDetails(details)
      setS(s)

      localStorage.setItem(
        CACHE_KEY,
        JSON.stringify({
          products: p,
          categories: c,
          categoryDetails: details,
          settings: s
        })
      )

      setE('')
    } catch (e) {
      setE(e.message || 'Could not load website data.')
    } finally {
      setL(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    if (!admin) return

    let live = true

    api.me()
      .then(u => {
        if (live) setA(u)
      })
      .catch(() => {
        api.logout()
        if (live) setA(null)
      })

    return () => {
      live = false
    }
  }, [])

  const notify = m => {
    setT(m)
    setTimeout(() => setT(''), 2800)
  }

  // Runs one admin task at a time. While it runs, a full-screen
  // loading overlay blocks the page so nothing else can be started.
  const act = (fn, msg, busyMsg = 'Please wait...') => async (...a) => {
    if (busyRef.current) {
      throw new Error('Another task is still running. Please wait.')
    }

    busyRef.current = true
    setBusy(busyMsg)

    try {
      const result = await fn(...a)
      await load()

      if (msg) notify(msg)

      return result
    } catch (e) {
      notify(e.message)
      throw e
    } finally {
      busyRef.current = false
      setBusy('')
    }
  }

  // Stop the page behind the overlay from scrolling.
  useEffect(() => {
    if (!busy) return

    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.body.style.overflow = previous
    }
  }, [busy])

  const value = {
    products,
    categories,
    categoryDetails,
    settings,
    loading,
    error,
    reload: load,
    notify,
    admin,

    login: async (e, p) => {
      const u = await api.login(e, p)
      setA(u)
      return u
    },

    logout: () => {
      api.logout()
      setA(null)
    },

    addProduct: act(api.createProduct, 'Product added', 'Saving product... uploading images can take a moment'),
    updateProduct: act(api.updateProduct, 'Product updated', 'Updating product... uploading images can take a moment'),
    deleteProduct: act(api.deleteProduct, 'Product deleted', 'Deleting product...'),

    saveSettings: act(api.updateSettings, 'Settings saved', 'Saving settings...'),

    addCategory: act(api.addCategory, 'Category added', 'Adding category...'),
    renameCategory: act(api.renameCategory, 'Category renamed', 'Renaming category...'),
    deleteCategory: act(api.deleteCategory, 'Category deleted', 'Deleting category...'),
    uploadCategoryImage: act(api.uploadCategoryImage, 'Category image updated', 'Uploading category image...'),
    removeCategoryImage: act(api.removeCategoryImage, 'Category image removed', 'Removing category image...')
  }

  return (
    <Ctx.Provider value={value}>
      {children}

      {busy && (
        <div
          role="alert"
          aria-live="assertive"
          aria-busy="true"
          className="fixed inset-0 z-[100] flex cursor-wait flex-col items-center justify-center gap-4 bg-ink/50 p-6 text-center backdrop-blur-[2px]"
        >
          <div className="size-12 animate-spin rounded-full border-4 border-white/30 border-t-white" />

          <p className="max-w-xs rounded-2xl bg-coffee px-5 py-2.5 text-sm font-medium text-white shadow-lg">
            {busy}
          </p>
        </div>
      )}

      {toast && (
        <div
          role="status"
          className="fixed bottom-5 left-1/2 z-[60] -translate-x-1/2 rounded-full bg-ink px-5 py-2.5 text-sm text-white shadow-lg"
        >
          {toast}
        </div>
      )}
    </Ctx.Provider>
  )
}