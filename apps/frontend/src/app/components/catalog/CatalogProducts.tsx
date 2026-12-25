import { ChevronDown, Heart, PackageSearch, ShoppingBag } from 'lucide-react'

import { Loader, ProductList } from '@components'
import type { CatalogProductsProps, CatalogSectionData } from './types'

type CatalogSectionProps = CatalogSectionData & {
  title: string
  description: string
  cart: CatalogProductsProps['cart']
  favoriteOnly?: boolean
  showFavorite?: boolean
}

const CatalogSection = ({
  title,
  description,
  products,
  loading,
  fetching,
  reachingEnd,
  total,
  loadMore,
  cart,
  isSuggestedResult,
  favoriteOnly = false,
  showFavorite = true,
}: CatalogSectionProps) => {
  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-2.5">
          <ShoppingBag size={19} className="mt-0.5 shrink-0 text-primary" />

          <div>
            <h2 className="text-sm font-bold">{title}</h2>

            <p className="mt-1 text-xs text-muted-foreground">{description}</p>
          </div>
        </div>

        {!loading && products.length > 0 && (
          <span className="shrink-0 rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold text-muted-foreground">
            {isSuggestedResult ? `${products.length} saran` : `${total} produk`}
          </span>
        )}
      </div>

      {loading ? (
        <Loader label="Memuat produk..." className="py-8" />
      ) : products.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-secondary/20 px-5 py-8 text-center">
          {favoriteOnly ? (
            <Heart size={24} className="mx-auto mb-3 text-muted-foreground" />
          ) : (
            <PackageSearch size={24} className="mx-auto mb-3 text-muted-foreground" />
          )}

          <h3 className="text-sm font-semibold">
            {favoriteOnly ? 'Tidak ada produk favorit' : 'Tidak ada produk'}
          </h3>

          <p className="mt-1 text-xs text-muted-foreground">
            {favoriteOnly
              ? 'Tidak ada produk favorit yang sesuai dengan filter ini.'
              : 'Tidak ada produk tersedia pada kategori ini.'}
          </p>
        </div>
      ) : (
        <>
          <ProductList products={products} cart={cart} showFavorite={showFavorite} />

          {!reachingEnd && !isSuggestedResult && (
            <div className="flex items-center gap-4">
              <hr className="flex-1 border-border" />

              <button
                type="button"
                onClick={loadMore}
                disabled={fetching}
                className="inline-flex items-center gap-2 rounded-full border border-border bg-white px-5 py-2 text-sm font-semibold disabled:opacity-50"
              >
                {fetching ? 'Memuat...' : 'Lebih banyak'}
                <ChevronDown size={16} />
              </button>

              <hr className="flex-1 border-border" />
            </div>
          )}
        </>
      )}
    </div>
  )
}

const CatalogProducts = ({
  isCustomer,
  products,
  loading,
  fetching,
  reachingEnd,
  total,
  loadMore,
  cart,
  catalogRef,
  isSuggestedResult,
  otherProducts,
  favoriteOnly,
  onFavoriteOnlyChange,
}: CatalogProductsProps) => {
  return (
    <section ref={catalogRef} id="catalog-products" className="space-y-8 scroll-mt-6">
      {isCustomer && (
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-pressed={!favoriteOnly}
            onClick={() => onFavoriteOnlyChange(false)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors ${
              !favoriteOnly
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border bg-white text-muted-foreground hover:bg-secondary'
            }`}
          >
            <ShoppingBag size={15} />
            Semua Produk
          </button>

          <button
            type="button"
            aria-pressed={favoriteOnly}
            onClick={() => onFavoriteOnlyChange(true)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors ${
              favoriteOnly
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border bg-white text-muted-foreground hover:bg-secondary'
            }`}
          >
            <Heart size={15} fill={favoriteOnly ? 'currentColor' : 'none'} />
            Favorit
          </button>
        </div>
      )}

      <CatalogSection
        title={favoriteOnly ? 'Produk Favorit' : isCustomer ? 'Riwayat Pembelian' : 'Produk'}
        description={
          favoriteOnly
            ? 'Produk favorit Anda'
            : isCustomer
              ? 'Harga berdasarkan transaksi customer'
              : 'Semua produk sesuai kategori atau pencarian'
        }
        products={products}
        loading={loading}
        fetching={fetching}
        reachingEnd={reachingEnd}
        total={total}
        loadMore={loadMore}
        cart={cart}
        isSuggestedResult={isSuggestedResult}
        favoriteOnly={favoriteOnly}
      />

      {isCustomer && !favoriteOnly && otherProducts && (
        <div className="pt-2">
          <CatalogSection
            {...otherProducts}
            title="Produk Lainnya"
            description="Produk yang belum pernah dibeli"
            cart={cart}
            favoriteOnly={favoriteOnly}
            showFavorite={false}
          />
        </div>
      )}
    </section>
  )
}

export default CatalogProducts
