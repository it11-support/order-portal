import type { SapInvoice } from '@repo/shared'
import { formatRupiah } from '@/lib/formatCurrency'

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

const OrderInvoices = ({ invoices = [] }: Props) => {
  const validInvoices = invoices.filter((invoice) => invoice.canceled === 'N')

  if (!validInvoices.length) return null

  return (
    <section className="space-y-3">
      {validInvoices.map((invoice) => {
        const items = invoice.items ?? []

        const subtotal = items.reduce((sum, item) => sum + Number(item.lineTotal ?? 0), 0)

        return (
          <div
            key={`${invoice.docEntry}-${invoice.docNum}`}
            className="space-y-3 rounded-2xl border border-border bg-white p-4"
          >
            {/* Header */}
            <div className="flex items-end justify-between gap-2">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Faktur
                </p>

                <p className="font-mono text-sm font-bold">{invoice.docNum}</p>
              </div>

              <p className="text-xs text-muted-foreground">{formatInvoiceDate(invoice.docDate)}</p>
            </div>

            {/* Products */}
            {items.length > 0 ? (
              <div className="divide-y divide-border border-y border-border">
                {items.map((item) => (
                  <div key={item.lineNum} className="space-y-1 py-3">
                    <p className="text-sm font-semibold">{item.itemName}</p>

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-muted-foreground">
                        {item.qty} {item.unit} ×{' '}
                        {item.price != null ? formatRupiah(item.price) : '-'}
                      </span>

                      <span className="text-sm font-semibold tabular-nums">
                        {item.lineTotal != null ? formatRupiah(item.lineTotal) : '-'}
                      </span>
                    </div>

                    {!!item.discountApplied && (
                      <p className="text-[11px] text-emerald-600">Diskon {item.discountApplied}%</p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">Detail produk belum tersedia.</p>
            )}

            {/* Total */}
            <div className="space-y-2">
              {items.length > 0 && (
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Subtotal item</span>

                  <span className="font-medium tabular-nums">{formatRupiah(subtotal)}</span>
                </div>
              )}

              <div className="flex items-center justify-between">
                <span className="text-sm font-bold">Total Faktur</span>

                <span className="text-base font-bold tabular-nums text-emerald-700">
                  {invoice.docTotal != null ? formatRupiah(invoice.docTotal) : '-'}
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
