import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'

import ProductCard from '../components/ProductCard'
import { Loading, ErrorBox } from '../components/ui'
import { useStore } from '../context/StoreContext'
import useTitle from '../hooks/useTitle'

export default function Shop() {
  const {
    products,
    categories,
    loading,
    error,
    reload
  } = useStore()

  const [sp, setSp] = useSearchParams()

  const [sort, setSort] = useState('new')

  const category = sp.get('cat') || ''

  useTitle(
    'Shop the collection | Crochet By Balki',
    'Explore handmade crochet bags, flowers, toys and gifts.'
  )

  const list = useMemo(() => {
    return products
      .filter(product =>
        !category || product.category === category
      )
      .sort((a, b) => {
        if (sort === 'low') return a.price - b.price
        if (sort === 'high') return b.price - a.price
        return b.id - a.id
      })
  }, [products, category, sort])

  return (
    <main className="shop-page">

      <div className="shop-container">

        {/* PAGE HEADING */}

        <section className="shop-heading" data-reveal="up">

          <span className="shop-kicker">
            Handmade with love
          </span>

          <h1>Pick your Favourites♡</h1>

          <div className="shop-divider" />

          <p>
            {list.length} {list.length === 1 ? 'piece' : 'pieces'}
          </p>

        </section>


        {/* FILTERS */}

        <section className="shop-filters" data-reveal="up" style={{ '--reveal-delay': '80ms' }}>



          <select
            id="shop-category"
            name="category"
            value={category}
            onChange={e =>
              setSp(
                e.target.value
                  ? { cat: e.target.value }
                  : {}
              )
            }
            aria-label="Filter by category"
          >

            <option value="">All categories</option>

            {categories.map(c => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}

          </select>


          <select
            id="shop-sort"
            name="sort"
            value={sort}
            onChange={e => setSort(e.target.value)}
            aria-label="Sort products"
          >

            <option value="new">Newest first</option>
            <option value="low">Price: low to high</option>
            <option value="high">Price: high to low</option>

          </select>


        </section>


        {/* PRODUCTS */}

        {loading ? (

          <Loading />

        ) : error ? (

          <ErrorBox
            msg={error}
            retry={reload}
          />

        ) : list.length ? (

          <section className="shop-product-grid">

            {list.map((product, index) => (
              <div
                key={product.id}
                data-reveal="scale"
                style={{ '--reveal-delay': `${(index % 4) * 65}ms` }}
              >
                <ProductCard p={product} />
              </div>
            ))}

          </section>

        ) : (

          <div className="shop-empty" data-reveal="up">

            <span>🌸</span>

            <h2>No pieces found</h2>

            <p>
              Choose a different category to explore more pieces.
            </p>

            <button
              onClick={() => {
                setSort('new')
                setSp({})
              }}
            >
              Clear filters
            </button>

          </div>

        )}

      </div>

    </main>
  )
}