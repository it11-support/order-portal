import type { SapInvoice, SapInvoiceItem } from '@repo/shared'

type Props = {
  invoices?: SapInvoice[]
}

const formatMoney = (value: number | null | undefined) =>
  value == null
    ? '-'
    : new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
      }).format(value)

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

  const netPrice = item.netPrice ?? (qty > 0 && subtotal != null ? subtotal / qty : null)

  const grossSubtotal = item.price != null ? item.price * qty : null

  const discountAmount = grossSubtotal != null && subtotal != null ? grossSubtotal - subtotal : null

  const vatAmount = item.vatAmount ?? null

  const total = subtotal != null && vatAmount != null ? subtotal + vatAmount : null

  return {
    qty,
    subtotal,
    netPrice,
    grossSubtotal,
    discountAmount,
    vatAmount,
    total,
  }
}

const InvoiceItemRow = ({ item }: { item: SapInvoiceItem }) => {
  const pricing = getInvoiceItemPricing(item)

  const discount = Number(item.discountApplied ?? 0)
  const hasDiscount = discount !== 0

  return (
    <div className="space-y-1.5 py-3">
      <p className="text-[13px] font-semibold leading-snug">{item.itemName}</p>

      <p className="font-mono text-[10px] text-muted-foreground">{item.itemCode}</p>

      {/* Harga awal */}
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="text-muted-foreground">
          {pricing.qty} {item.unit} × {formatMoney(item.price)}
        </span>

        <span
          className={
            hasDiscount ? 'text-muted-foreground line-through' : 'font-medium tabular-nums'
          }
        >
          {formatMoney(hasDiscount ? pricing.grossSubtotal : pricing.subtotal)}
        </span>
      </div>

      {/* Diskon atau markup */}
      {hasDiscount && (
        <>
          <div className="flex justify-between text-xs text-emerald-700">
            <span className="font-medium">
              {discount > 0 ? 'Diskon' : 'Markup'} {Math.abs(discount)}%
            </span>

            {pricing.discountAmount != null && (
              <span className="tabular-nums">
                {pricing.discountAmount >= 0 ? '−' : '+'}
                {formatMoney(Math.abs(pricing.discountAmount))}
              </span>
            )}
          </div>

          <div className="flex justify-between gap-2 text-xs">
            <span className="text-muted-foreground">Harga net / {item.unit}</span>

            <span className="font-medium">{formatMoney(pricing.netPrice)}</span>
          </div>

          <div className="flex justify-between text-xs">
            <span className="text-muted-foreground">Subtotal net</span>

            <span className="font-medium">{formatMoney(pricing.subtotal)}</span>
          </div>
        </>
      )}

      {/* PPN asli dari SAP */}
      {item.vatRate != null && (
        <div className="flex justify-between text-xs">
          <span className="text-muted-foreground">PPN {item.vatRate}%</span>

          <span className="tabular-nums">{formatMoney(pricing.vatAmount)}</span>
        </div>
      )}

      {/* Total per item */}
      {pricing.total != null && (
        <div className="flex items-center justify-between pt-1">
          <span className="text-[11px] font-medium">Total item</span>

          <span className="text-sm font-bold tabular-nums">{formatMoney(pricing.total)}</span>
        </div>
      )}
    </div>
  )
}

const OrderInvoices = ({ invoices = [] }: Props) => {
  const validInvoices = invoices.filter((invoice) => invoice.canceled === 'N')

  if (!validInvoices.length) return null

  return (
    <section className="space-y-3">
      {validInvoices.map((invoice) => {
        const items = invoice.items ?? []
        const lines = items.map(getInvoiceItemPricing)

        const hasDetails = lines.length > 0

        const hasSubtotal = hasDetails && lines.every((line) => line.subtotal != null)

        const hasGrossSubtotal = hasDetails && lines.every((line) => line.grossSubtotal != null)

        const hasVat = hasDetails && lines.every((line) => line.vatAmount != null)

        const grossSubtotal = hasGrossSubtotal
          ? lines.reduce((sum, line) => sum + (line.grossSubtotal ?? 0), 0)
          : null

        const subtotal = hasSubtotal
          ? lines.reduce((sum, line) => sum + (line.subtotal ?? 0), 0)
          : null

        const discountAmount =
          grossSubtotal != null && subtotal != null ? grossSubtotal - subtotal : null

        const vatTotal = hasVat ? lines.reduce((sum, line) => sum + (line.vatAmount ?? 0), 0) : null

        const hasDiscount = discountAmount != null && Math.abs(discountAmount) > 0.01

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

                <p className="font-mono text-sm font-bold">{invoice.docNum}</p>
              </div>

              <span className="text-xs text-muted-foreground">
                {formatInvoiceDate(invoice.docDate)}
              </span>
            </div>

            {/* Detail produk */}
            {hasDetails ? (
              <div className="divide-y divide-border border-y border-border">
                {items.map((item) => (
                  <InvoiceItemRow key={item.lineNum} item={item} />
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">Detail produk belum tersedia.</p>
            )}

            {/* Ringkasan faktur */}
            <div className="space-y-2 text-xs">
              {hasDiscount && (
                <>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Subtotal kotor</span>

                    <span className="tabular-nums">{formatMoney(grossSubtotal)}</span>
                  </div>

                  <div className="flex justify-between text-emerald-700">
                    <span>{discountAmount > 0 ? 'Total diskon' : 'Total markup'}</span>

                    <span className="tabular-nums">
                      {discountAmount > 0 ? '−' : '+'}
                      {formatMoney(Math.abs(discountAmount))}
                    </span>
                  </div>
                </>
              )}

              {subtotal != null && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">
                    {hasDiscount ? 'Subtotal net' : 'Subtotal'}
                  </span>

                  <span className="font-medium tabular-nums">{formatMoney(subtotal)}</span>
                </div>
              )}

              {vatTotal != null && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Total PPN</span>

                  <span className="font-medium tabular-nums">{formatMoney(vatTotal)}</span>
                </div>
              )}

              {hasDetails && !hasVat && (
                <p className="text-[11px] text-muted-foreground">
                  Rincian PPN belum tersedia lengkap.
                </p>
              )}

              <div className="flex items-center justify-between gap-3 border-t border-border pt-3">
                <span className="text-sm font-bold">Total Faktur</span>

                <span className="text-base font-bold tabular-nums text-emerald-700">
                  {formatMoney(invoice.docTotal)}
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
