import type { Order } from '@repo/shared'
import { useCategories } from '@contexts'
import CategoryIcon from '@/app/components/categories/CategoryIcon'
import { formatRupiah } from '@/lib/formatCurrency'

type OrderItem = Order['items'][number]

type OrderItemsListProps = {
  items: Order['items']
  source: Order['source']
  variant?: 'customer' | 'admin'
  title?: string
}

const getOrderItemPricing = (item: OrderItem) => {
  const qty = Number(item.qty ?? 0)
  const vatRate = Number(item.product.vatRate ?? 0)
  const vatFactor = 1 + vatRate / 100

  const finalPrice = item.price ?? null

  const total = item.lineTotal ?? (finalPrice != null ? finalPrice * qty : null)

  const subtotal = total != null ? total / vatFactor : null

  const vatAmount = total != null && subtotal != null ? total - subtotal : null

  return {
    qty,
    finalPrice,
    vatRate,
    subtotal,
    vatAmount,
    total,
  }
}

const OrderItemsList = ({
  items,
  source,
  variant = 'customer',
  title = 'Item Order',
}: OrderItemsListProps) => {
  const { getCategoryIcon } = useCategories()

  const isCustomer = variant === 'customer'

  const emptyMessage =
    source === 'sap'
      ? isCustomer
        ? 'Rincian produk belum tersinkron dari sistem internal. Hubungi tim sales bila Anda membutuhkan rinciannya.'
        : 'Baris item belum tersinkron dari sistem. Yang tampil baru header dokumennya.'
      : 'Belum ada item pada pesanan ini.'

  const lines = items.map(getOrderItemPricing)

  const hasPricing = lines.length > 0 && lines.every((line) => line.total != null)

  const total = lines.reduce((sum, line) => sum + (line.total ?? 0), 0)

  return (
    <section className="space-y-3">
      <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
        {title}
      </p>

      <div className="bg-white rounded-2xl border border-border divide-y divide-border px-4">
        {items.map((item, index) => {
          const icon = getCategoryIcon(item.product.productCategory)

          const pricing = getOrderItemPricing(item)

          const unit = item.product.salesUnit

          return (
            <div key={`${item.product.itemCode}-${index}`} className="space-y-3 py-4">
              {/* Product header */}
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-secondary flex items-center justify-center text-xl shrink-0">
                  {icon ? <CategoryIcon name={icon} size={20} /> : '-'}
                </div>

                <div className="flex-1">
                  <p className="text-sm font-semibold">{item.product.itemName}</p>

                  <p className="font-mono text-[10px] text-muted-foreground">
                    {item.product.itemCode}
                  </p>
                </div>

                <span className="text-sm font-bold tabular-nums">×{pricing.qty}</span>
              </div>

              {/* Pricing */}
              {pricing.finalPrice != null && (
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground">
                      {pricing.qty} {unit} × {formatRupiah(pricing.finalPrice)}
                    </p>                   
                  </div>

                  <span className="text-sm font-bold tabular-nums">
                    {formatRupiah(pricing.total)}
                  </span>
                </div>
              )}
            </div>
          )
        })}

        {items.length === 0 && <p className="text-sm text-muted-foreground py-4">{emptyMessage}</p>}
      </div>

      {/* Order summary */}
      {hasPricing && (
        <div className="space-y-2 rounded-2xl border border-border bg-white p-4 text-xs">    
          <div className="flex items-center justify-between gap-3  pt-3">
            <span className="text-sm font-bold">Total</span>
            <span className="text-base font-bold tabular-nums text-emerald-700">
              {formatRupiah(total)}
            </span>
          </div>
        </div>
      )}
    </section>
  )
}

export default OrderItemsList
