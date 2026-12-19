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

  const discount = Number(item.discountApplied ?? 0)

  const vatRate = Number(item.product.vatRate ?? 0)

  // Harga net berdasarkan snapshot order.
  const netPrice = item.price ?? null

  const subtotal = item.lineTotal ?? (netPrice != null ? netPrice * qty : null)

  // Rekonstruksi harga sebelum diskon.
  const discountFactor = 1 - discount / 100

  const price = netPrice != null && discountFactor > 0 ? netPrice / discountFactor : null

  const grossSubtotal = price != null ? price * qty : null

  const discountAmount = grossSubtotal != null && subtotal != null ? grossSubtotal - subtotal : null

  const vatAmount = subtotal != null ? subtotal * (vatRate / 100) : null

  const total = subtotal != null && vatAmount != null ? subtotal + vatAmount : null

  return {
    qty,
    price,
    netPrice,
    discount,
    vatRate,
    grossSubtotal,
    discountAmount,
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

  const hasPricing =
    lines.length > 0 &&
    lines.every(
      (line) =>
        line.grossSubtotal != null &&
        line.subtotal != null &&
        line.vatAmount != null &&
        line.total != null,
    )

  const grossSubtotal = lines.reduce((sum, line) => sum + (line.grossSubtotal ?? 0), 0)

  const subtotal = lines.reduce((sum, line) => sum + (line.subtotal ?? 0), 0)

  const discountAmount = grossSubtotal - subtotal

  const vatTotal = lines.reduce((sum, line) => sum + (line.vatAmount ?? 0), 0)

  const total = subtotal + vatTotal

  const hasDiscount = Math.abs(discountAmount) > 0.01

  return (
    <section className="space-y-3">
      <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
        {title}
      </p>

      <div className="bg-white rounded-2xl border border-border divide-y divide-border px-4">
        {items.map((item, index) => {
          const icon = getCategoryIcon(item.product.productCategory)

          const pricing = getOrderItemPricing(item)

          const hasItemDiscount = pricing.discount !== 0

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
              {pricing.netPrice != null && (
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between gap-2">
                    <span className="text-muted-foreground">
                      {pricing.qty} {unit} × {formatRupiah(pricing.price)}
                    </span>

                    <span className="font-medium tabular-nums">
                      {formatRupiah(hasItemDiscount ? pricing.grossSubtotal : pricing.subtotal)}
                    </span>
                  </div>

                  {/* Discount / markup */}
                  {hasItemDiscount && (
                    <>
                      <div
                        className={`flex justify-between ${
                          pricing.discount > 0 ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        <span className="font-medium">
                          {pricing.discount > 0 ? 'Diskon' : 'Markup'} {Math.abs(pricing.discount)}%
                        </span>

                        {pricing.discountAmount != null && (
                          <span className="tabular-nums">
                            {pricing.discountAmount >= 0 ? '−' : '+'}
                            {formatRupiah(Math.abs(pricing.discountAmount))}
                          </span>
                        )}
                      </div>

                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Harga net / {unit}</span>

                        <span className="font-medium tabular-nums">
                          {formatRupiah(pricing.netPrice)}
                        </span>
                      </div>

                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Subtotal net</span>

                        <span className="font-medium tabular-nums">
                          {formatRupiah(pricing.subtotal)}
                        </span>
                      </div>
                    </>
                  )}

                  {/* PPN */}
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">PPN {pricing.vatRate}%</span>

                    <span className="tabular-nums">{formatRupiah(pricing.vatAmount)}</span>
                  </div>

                  {/* Total item */}
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[11px] font-medium">Total item</span>

                    <span className="text-sm font-bold tabular-nums">
                      {formatRupiah(pricing.total)}
                    </span>
                  </div>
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
          {hasDiscount && (
            <>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal kotor</span>

                <span className="tabular-nums">{formatRupiah(grossSubtotal)}</span>
              </div>

              <div
                className={`flex justify-between ${
                  discountAmount > 0 ? 'text-emerald-700' : 'text-amber-700'
                }`}
              >
                <span>{discountAmount > 0 ? 'Total diskon' : 'Total markup'}</span>

                <span className="tabular-nums">
                  {discountAmount > 0 ? '−' : '+'}
                  {formatRupiah(Math.abs(discountAmount))}
                </span>
              </div>
            </>
          )}

          <div className="flex justify-between">
            <span className="text-muted-foreground">
              {hasDiscount ? 'Subtotal net' : 'Subtotal'}
            </span>

            <span className="font-medium tabular-nums">{formatRupiah(subtotal)}</span>
          </div>

          <div className="flex justify-between">
            <span className="text-muted-foreground">Total PPN</span>

            <span className="font-medium tabular-nums">{formatRupiah(vatTotal)}</span>
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-border pt-3">
            <span className="text-sm font-bold">Estimasi Total</span>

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
