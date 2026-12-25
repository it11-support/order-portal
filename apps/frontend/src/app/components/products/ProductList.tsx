import type { CartItem, Product } from '@repo/shared'
import ProductRow from './ProductRow'

type ProductListProps = {
  products: Product[]
  cart: CartItem[]
  onContactSales?: (product: Product) => void
  showFavorite?: boolean
}

const ProductList = ({ products, cart, onContactSales, showFavorite = true }: ProductListProps) => {
  const selectedItemCodes = new Set(
    cart.filter((item) => (item.qty ?? 0) > 0).map((item) => String(item.product.itemCode)),
  )

  const sortedProducts = [...products].sort((a, b) => {
    const dateA = a.lastInvoiceDate ? new Date(a.lastInvoiceDate).getTime() : 0

    const dateB = b.lastInvoiceDate ? new Date(b.lastInvoiceDate).getTime() : 0

    return dateB - dateA
  })

  return (
    <>
      <div className="md:hidden bg-white rounded-2xl border border-border divide-y divide-border overflow-hidden">
        {sortedProducts.map((product) => {
          const selected = selectedItemCodes.has(String(product.itemCode))

          return (
            <div key={String(product.itemCode)} className={selected ? 'bg-accent/5' : ''}>
              <div className="px-4">
                <ProductRow
                  product={product}
                  onContactSales={onContactSales}
                  showFavorite={showFavorite}
                />
              </div>
            </div>
          )
        })}
      </div>

      <div className="hidden md:grid md:grid-cols-2 xl:grid-cols-3 gap-3">
        {sortedProducts.map((product) => {
          const selected = selectedItemCodes.has(String(product.itemCode))

          return (
            <div
              key={String(product.itemCode)}
              className={`rounded-2xl px-4 min-h-22 transition-colors ${
                selected
                  ? 'border border-accent bg-accent/5'
                  : 'border border-border bg-white hover:border-accent/40'
              }`}
            >
              <ProductRow
                product={product}
                onContactSales={onContactSales}
                showFavorite={showFavorite}
              />
            </div>
          )
        })}
      </div>
    </>
  )
}

export default ProductList
