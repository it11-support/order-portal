import { formatRupiah } from '@/lib/formatCurrency'
import type { SapInvoice, SapInvoiceItem } from '@repo/shared'

type Props = {
  invoices?: SapInvoice[]
}

const formatInvoiceDate = (date: string) =>
  new Date(date).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })

const getInvoiceItemPricing = (item: SapInvoiceItem) => {
  const qty = Number(item.qty ?? 0)
  const subtotal = item.lineTotal ?? null
  const vatAmount = item.vatAmount ?? null

  const total =
    subtotal != null && vatAmount != null
      ? subtotal + vatAmount
      : null

  const finalPrice =
    total != null && qty > 0
      ? total / qty
      : null

  return {
    qty,
    subtotal,
    finalPrice,
    vatAmount,
    total,
  }
}

const InvoiceItemRow = ({ item }: { item: SapInvoiceItem }) => {
  const pricing = getInvoiceItemPricing(item)

  return (
    <div className="space-y-3 py-4">
      {/* Product header */}
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">
            {item.itemName}
          </p>

          <p className="font-mono text-[10px] text-muted-foreground">
            {item.itemCode}
          </p>
        </div>

        <span className="text-sm font-bold tabular-nums">
          ×{pricing.qty}
        </span>
      </div>

      {/* Final pricing */}
      {pricing.finalPrice != null && (
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground">
              {pricing.qty} {item.unit} ×{' '}
              {formatRupiah(pricing.finalPrice)}
            </p>
           
          </div>

          <span className="shrink-0 text-sm font-bold tabular-nums">
            {formatRupiah(pricing.total)}
          </span>
        </div>
      )}
    </div>
  )
}

const OrderInvoices = ({ invoices = [] }: Props) => {
  const validInvoices = invoices.filter(
    (invoice) => invoice.canceled === 'N',
  )

  if (!validInvoices.length) return null

  return (
    <section className="space-y-3">
      {validInvoices.map((invoice) => {
        const items = invoice.items ?? []
        const lines = items.map(getInvoiceItemPricing)

        const hasDetails = lines.length > 0

        const hasTotal =
          hasDetails &&
          lines.every((line) => line.total != null)

        const hasVat =
          hasDetails &&
          lines.every((line) => line.vatAmount != null)

        const total = hasTotal
          ? lines.reduce(
              (sum, line) => sum + (line.total ?? 0),
              0,
            )
          : null

        const vatTotal = hasVat
          ? lines.reduce(
              (sum, line) => sum + (line.vatAmount ?? 0),
              0,
            )
          : null

        return (
          <div
            key={`${invoice.docEntry}-${invoice.docNum}`}
            className="space-y-3 rounded-2xl border border-border bg-white p-4"
          >
            {/* Header faktur */}
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Faktur
                </p>

                <p className="font-mono text-sm font-bold">
                  {invoice.docNum}
                </p>
              </div>

              <span className="text-xs text-muted-foreground">
                {formatInvoiceDate(invoice.docDate)}
              </span>
            </div>

            {/* Detail produk */}
            {hasDetails ? (
              <div className="divide-y divide-border border-y border-border">
                {items.map((item) => (
                  <InvoiceItemRow
                    key={item.lineNum}
                    item={item}
                  />
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                Detail produk belum tersedia.
              </p>
            )}

            {/* Ringkasan faktur */}
            <div className="space-y-2 text-xs">
              {total != null && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">
                    Subtotal (termasuk PPN)
                  </span>

                  <span className="font-medium tabular-nums">
                    {formatRupiah(total)}
                  </span>
                </div>
              )}

              {vatTotal != null && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">
                    PPN termasuk
                  </span>

                  <span className="font-medium tabular-nums">
                    {formatRupiah(vatTotal)}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between gap-3 border-t border-border pt-3">
                <span className="text-sm font-bold">
                  Total Faktur
                </span>

                <span className="text-base font-bold tabular-nums text-emerald-700">
                  {formatRupiah(invoice.docTotal)}
                </span>
              </div>
            </div>
          </div>
        )
      })}
    </section>
  )
}

export default OrderInvoices