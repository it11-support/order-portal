import { FileCheck } from 'lucide-react'
import type { SapInvoice } from '@repo/shared'
import { fmtDate } from '@lib'
import { formatRupiah } from '@/lib/formatCurrency'

type Props = {
  invoices?: SapInvoice[]
}

const OrderInvoices = ({ invoices = [] }: Props) => {
  const validInvoices = invoices.filter((invoice) => invoice.canceled === 'N')

  if (!validInvoices.length) return null

  return (
    <section className="space-y-3">
      <h3 className="text-sm font-bold">Detail Faktur ({validInvoices.length})</h3>

      {validInvoices.map((invoice) => {
        const items = invoice.items ?? []

        const subtotal = items.reduce((sum, item) => sum + Number(item.lineTotal ?? 0), 0)

        return (
          <div
            key={`${invoice.docEntry}-${invoice.docNum}`}
            className="overflow-hidden rounded-2xl border border-border bg-white"
          >
            {/* Invoice Header */}
            <div className="flex items-center gap-3 border-b border-border p-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
                <FileCheck size={20} />
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-[11px] text-muted-foreground">Nomor Faktur</p>

                <p className="font-mono text-base font-bold">{invoice.docNum}</p>

                <p className="text-xs text-muted-foreground">{fmtDate(invoice.docDate)}</p>
              </div>

              <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                Terbit
              </span>
            </div>

            {/* Invoice Items */}
            {items.length > 0 ? (
              <div className="divide-y divide-border">
                {items.map((item) => (
                  <div key={item.lineNum} className="space-y-1.5 p-4">
                    <p className="text-sm font-semibold leading-snug">{item.itemName}</p>

                    <p className="font-mono text-[11px] text-muted-foreground">{item.itemCode}</p>

                    <div className="flex items-center justify-between gap-3">
                      <span className="text-xs text-muted-foreground">
                        {item.qty} {item.unit}
                        {' × '}
                        {item.price != null ? formatRupiah(item.price) : '-'}
                      </span>

                      <span className="text-sm font-bold tabular-nums">
                        {item.lineTotal != null ? formatRupiah(item.lineTotal) : '-'}
                      </span>
                    </div>

                    {!!item.discountApplied && (
                      <span className="inline-flex rounded-md bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                        Diskon {item.discountApplied}%
                      </span>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="p-4 text-xs text-muted-foreground">
                Detail produk faktur belum tersedia.
              </p>
            )}

            {/* Invoice Totals */}
            <div className="space-y-3 border-t border-border bg-slate-50 p-4">
              {items.length > 0 && (
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Subtotal item</span>

                  <span className="font-semibold tabular-nums">{formatRupiah(subtotal)}</span>
                </div>
              )}

              <div className="flex items-center justify-between gap-3 rounded-xl bg-emerald-50 p-3">
                <span className="text-sm font-semibold text-emerald-800">Total Faktur</span>

                <span className="text-lg font-bold tabular-nums text-emerald-700">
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
