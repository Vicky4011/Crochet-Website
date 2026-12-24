import { useEffect, useMemo, useState } from 'react'
import { Plus, ImagePlus, Search, X } from 'lucide-react'
import ProductRows from '../../components/ProductRows'
import { Modal, Confirm, Loading } from '../../components/ui'
import { useStore } from '../../context/StoreContext'
import useTitle from '../../hooks/useTitle'

const normalizeSearch = value =>
  String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '')

function Form({ init, categories, onSave, onClose }) {
  const [f, setF] = useState(init)
  const [err, setErr] = useState('')
  const [imgs, setImgs] = useState([])
  const [saving, setSaving] = useState(false)
  const [removedImageIds, setRemovedImageIds] = useState([])
  const [missingImageIds, setMissingImageIds] = useState([])
  const [newPreviews, setNewPreviews] = useState([])
  const [primaryImage, setPrimaryImage] = useState(() => {
  const selected = init.images?.find(image => image.is_primary)
  return selected ? `existing:${selected.id}` : (
    init.images?.[0]
      ? `existing:${init.images[0].id}`
      : 'new:0'
  )
})

  const existingImages = (init.images || []).filter(
    image => !removedImageIds.includes(image.id)
  )

  const set = key => e =>
    setF({ ...f, [key]: e.target.value })

  // Generate previews for newly selected images
  useEffect(() => {
    const previews = imgs.map(file =>
      URL.createObjectURL(file)
    )

    setNewPreviews(previews)

    return () => {
      previews.forEach(url => URL.revokeObjectURL(url))
    }
  }, [imgs])

  // Remove an existing Cloudinary image
  const removeExistingImage = id => {
    setRemovedImageIds(current => [...current, id])
    setErr('')
  }

  // Remove a newly selected image
  const removeNewImage = index => {
    setImgs(current =>
      current.filter((_, i) => i !== index)
    )
    setErr('')
  }

  // Select and validate images
  const handleImageSelection = e => {
    const selected = Array.from(e.target.files || [])

    e.target.value = ''

    if (!selected.length) return

    const invalid = selected.filter(
      file => !file.type.startsWith('image/')
    )

    if (invalid.length) {
      setErr('Please select valid image files.')
      return
    }

    const oversized = selected.filter(
      file => file.size > 5 * 1024 * 1024
    )

    if (oversized.length) {
      setErr('Each image must be smaller than 5 MB.')
      return
    }

    const availableSlots =
      8 - existingImages.length - imgs.length

    if (availableSlots <= 0) {
      setErr('A product can have a maximum of 8 images.')
      return
    }

    const accepted = selected.slice(0, availableSlots)

    setImgs(current => [...current, ...accepted])

    if (accepted.length < selected.length) {
      setErr('A product can have a maximum of 8 images.')
    } else {
      setErr('')
    }
  }

  // Save product
  const save = async () => {
    if (!f.name.trim()) {
      setErr('Enter a product name')
      return
    }

    if (!(Number(f.price) > 0)) {
      setErr('Enter a price above ₹0')
      return
    }

    if (!f.category) {
      setErr('Please select a category')
      return
    }

    setSaving(true)
    setErr('')

    try {
      const primaryIsNew = primaryImage.startsWith('new:')

await onSave({
  ...f,
  name: f.name.trim(),
  price: Number(f.price),
  newImages: imgs,
  remove_image_ids: removedImageIds,

  primary_image_id: primaryIsNew
    ? null
    : Number(primaryImage.replace('existing:', '')),

  primary_image_new_index: primaryIsNew
    ? Number(primaryImage.replace('new:', ''))
    : null,

  primary_image_index: primaryIsNew
    ? Number(primaryImage.replace('new:', ''))
    : 0
})
    } catch (error) {
      setErr(error.message || 'Unable to save the product.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal onClose={saving ? () => {} : onClose}>
      <h3 className="text-xl">
        {init.id ? 'Edit product' : 'Add new product'}
      </h3>

      <label className="block text-sm text-ink/70">
        Name
        <input
          className="input mt-1"
          value={f.name}
          onChange={set('name')}
          disabled={saving}
        />
      </label>

      <label className="block text-sm text-ink/70">
        Price (₹)
        <input
            className="input mt-1 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
            type="number"
            min="1"
            step="1"
            value={f.price}
            onChange={set('price')}
            disabled={saving}
        />
      </label>

      <label className="block text-sm text-ink/70">
        Category
        <select
          className="input mt-1"
          value={f.category}
          onChange={set('category')}
          disabled={saving}
        >
          {categories.map(category => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>
      </label>

      <label className="block text-sm text-ink/70">
        Description
        <textarea
          className="input mt-1"
          rows="3"
          value={f.description}
          onChange={set('description')}
          disabled={saving}
        />
      </label>

      {/* Image management */}
      <div>
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium text-ink/70">
            Product images
          </p>

          <span className="text-xs text-ink/50">
            {existingImages.length + imgs.length}/8 images
          </span>
        </div>

        {/* Existing and newly selected image previews */}
        {(existingImages.length > 0 || imgs.length > 0) && (
          <div className="mt-3 grid grid-cols-3 gap-3">
            {existingImages.map((image, index) => (
              <div
                key={image.id}
                className="relative aspect-square overflow-hidden rounded-xl bg-beige"
              >
                {missingImageIds.includes(image.id) ? (
                  <div className="flex size-full items-center justify-center p-2 pb-10 text-center text-xs text-[#a6544a]">
                    Image missing. Remove it and upload again.
                  </div>
                ) : (
                  <img
                    src={image.url}
                    alt={`Product image ${index + 1}`}
                    onError={() =>
                      setMissingImageIds(ids =>
                        ids.includes(image.id) ? ids : [...ids, image.id]
                      )
                    }
                    className="size-full object-cover"
                  />
                )}

                <button
                  type="button"
                  onClick={() => removeExistingImage(image.id)}
                  disabled={saving}
                  aria-label="Remove existing image"
                  className="absolute right-2 top-2 flex size-7 items-center justify-center rounded-full bg-white text-ink shadow-md hover:bg-[#a6544a] hover:text-white"
                >
                  <X size={15} />
                </button>

                <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between gap-1">
  <span className="rounded-md bg-white/90 px-2 py-1 text-[10px] text-ink">
    Existing
  </span>

  <button
    type="button"
    onClick={() => setPrimaryImage(`existing:${image.id}`)}
    className={`rounded-md px-2 py-1 text-[10px] ${
      primaryImage === `existing:${image.id}`
        ? 'bg-[#795548] text-white'
        : 'bg-white text-ink'
    }`}
  >
    {primaryImage === `existing:${image.id}`
      ? 'Main image ✓'
      : 'Set as main'}
  </button>
</div>
              </div>
            ))}

            {newPreviews.map((preview, index) => (
              <div
                key={`${imgs[index]?.name}-${index}`}
                className="relative aspect-square overflow-hidden rounded-xl bg-beige"
              >
                <img
                  src={preview}
                  alt={`New product image ${index + 1}`}
                  className="size-full object-cover"
                />

                <button
                  type="button"
                  onClick={() => removeNewImage(index)}
                  disabled={saving}
                  aria-label="Remove selected image"
                  className="absolute right-2 top-2 flex size-7 items-center justify-center rounded-full bg-white text-ink shadow-md hover:bg-[#a6544a] hover:text-white"
                >
                  <X size={15} />
                </button>

                <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between gap-1">
  <span className="rounded-md bg-white/90 px-2 py-1 text-[10px] text-ink">
    New
  </span>

  <button
    type="button"
    onClick={() => setPrimaryImage(`new:${index}`)}
    className={`rounded-md px-2 py-1 text-[10px] ${
      primaryImage === `new:${index}`
        ? 'bg-[#795548] text-white'
        : 'bg-white text-ink'
    }`}
  >
    {primaryImage === `new:${index}`
      ? 'Main image ✓'
      : 'Set as main'}
  </button>
</div>
              </div>
            ))}
          </div>
        )}

        {/* Upload button */}
        <label className="mt-3 flex cursor-pointer flex-col items-center gap-1 rounded-xl border-2 border-dashed border-beige p-4 text-center text-sm text-ink/60 hover:bg-beige/30">
          <ImagePlus size={20} />

          <span>Add product images</span>

          <span className="text-xs">
            Select multiple images
          </span>

          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            hidden
            disabled={saving || existingImages.length + imgs.length >= 8}
            onChange={handleImageSelection}
          />
        </label>

        <p className="mt-2 text-xs text-ink/50">
          JPG, PNG and WebP. Maximum 5 MB per image and 8 images per product.
        </p>
      </div>

      {err && (
        <p role="alert" className="text-sm text-[#a6544a]">
          {err}
        </p>
      )}

      <div className="flex justify-end gap-3">
        <button
          className="btn btn-out btn-sm"
          onClick={onClose}
          disabled={saving}
        >
          Cancel
        </button>

        <button
          className="btn btn-pri btn-sm"
          onClick={save}
          disabled={saving}
        >
          {saving ? 'Saving...' : 'Save product'}
        </button>
      </div>
    </Modal>
  )
}

export default function Products() {
  useTitle('Products | Admin')

  const s = useStore()

  const [form, setForm] = useState(null)
  const [del, setDel] = useState(null)
  const [query, setQuery] = useState('')

  const searchKey = normalizeSearch(query)

  const filteredProducts = useMemo(() => {
    if (!searchKey) return s.products

    return s.products.filter(product =>
      normalizeSearch(
        `${product.name} ${product.category} ${product.description || ''} ${product.price}`
      ).includes(searchKey)
    )
  }, [s.products, searchKey])

  if (s.loading) return <Loading />

  const blank = {
    name: '',
    price: '',
    category: s.categories[0] || '',
    description: '',
    featured: false,
    best: false,
    specs: [],
    images: [],
  }

  const save = async value => {
    if (value.id) {
      await s.updateProduct(value.id, value)
    } else {
      await s.addProduct(value)
    }

    setForm(null)
  }

  return (
    <>
      <div className="mb-5 flex items-center justify-between gap-3">
        <h1 className="text-2xl sm:text-3xl">
          Products
        </h1>

        <button
          className="btn btn-pri btn-sm"
          onClick={() => setForm(blank)}
        >
          <Plus size={15} />
          Add product
        </button>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="relative min-w-0 flex-1">
          <Search
            size={16}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink/45"
          />
          <input
            id="admin-product-search"
            name="search"
            type="search"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search products by name, category or price..."
            aria-label="Search admin products"
            className="input pl-10 pr-10 [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-full text-ink/50 transition hover:bg-beige/70 hover:text-ink"
            >
              <X size={15} />
            </button>
          )}
        </div>

        {searchKey && (
          <p className="text-xs text-ink/60">
            Showing {filteredProducts.length} of {s.products.length}
          </p>
        )}
      </div>

      {searchKey && !filteredProducts.length ? (
        <div className="rounded-2xl bg-card p-8 text-center">
          <p className="text-sm text-ink/70">
            No products match “{query.trim()}”.
          </p>
          <button
            type="button"
            className="btn btn-out btn-sm mt-3"
            onClick={() => setQuery('')}
          >
            Clear search
          </button>
        </div>
      ) : (
        <ProductRows
          items={filteredProducts}
          onEdit={product => setForm(product)}
          onDelete={setDel}
        />
      )}

      {form && (
        <Form
          init={form}
          categories={s.categories}
          onSave={save}
          onClose={() => setForm(null)}
        />
      )}

      {del && (
        <Confirm
          title={`Delete “${del.name}”?`}
          text="This removes the product from the website. You can't undo this."
          yes="Delete product"
          onNo={() => setDel(null)}
          onYes={async () => {
            try {
              await s.deleteProduct(del.id)
              setDel(null)
            } catch {
              // StoreContext already displays the API error.
            }
          }}
        />
      )}
    </>
  )
}