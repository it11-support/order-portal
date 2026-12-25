import { useMemo, useState } from 'react'
import { Shell } from '@layouts'
import { Loader, StatusBadge } from '@components'
import { STATUS_CONFIG } from '../StatusBadge'
import { fmtDate, resolveOrderStatus } from '@lib'
import { useNavigate } from 'react-router-dom'
import type { OrderStatus, ReorderItem } from '@repo/shared'

import OrderDateFilter from '../common/OrderDateFilter'
import { useFilteredOrders } from './hooks'
import { ClipboardList } from 'lucide-react'
import ReorderButton from '../reorder/ReorderButton'
import { useCart } from '@/app/contexts'

type StatusFilter = OrderStatus | 'all'

const STATUS_FILTERS: StatusFilter[] = [
  'all',
  'draft',
  'pending',
  'processing',
  'invoiced',
  'cancelled',
]

const OrdersPage = () => {
  const { rows, loading, error, dateFrom, dateTo, setDateFrom, setDateTo } = useFilteredOrders()

  const navigate = useNavigate()
  const { getQty, setQty } = useCart()
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')

  const stats = useMemo(() => {
    const counts: Record<StatusFilter, number> = {
      all: rows.length,
      draft: 0,
      pending: 0,
      processing: 0,
      invoiced: 0,
      cancelled: 0,
    }

    rows.forEach((order) => {
      counts[order.status] += 1
    })

    return counts
  }, [rows])

  const filteredRows = useMemo(() => {
    if (statusFilter === 'all') return rows

    return rows.filter((order) => order.status === statusFilter)
  }, [rows, statusFilter])

  const hasDateFilter = Boolean(dateFrom || dateTo)
  const hasStatusFilter = statusFilter !== 'all'
  const hasFilter = hasDateFilter || hasStatusFilter

  const handleAddReorderItems = (items: ReorderItem[]): void => {
    const grouped = new Map<string, ReorderItem>()

    for (const { product, qty } of items) {
      if (!Number.isFinite(qty) || qty <= 0) continue

      const itemCode = String(product.itemCode)
      const existing = grouped.get(itemCode)

      grouped.set(itemCode, {
        product,
        qty: (existing?.qty ?? 0) + qty,
      })
    }

    for (const [itemCode, { product, qty }] of grouped) {
      const currentQty = getQty(itemCode)

      setQty(product, currentQty + qty)
    }
  }

  return (
    <Shell title="Order" showBack>
      <div className="space-y-4">
        {/* Filter status */}
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 scrollbar-none">
          {STATUS_FILTERS.map((status) => {
            const active = statusFilter === status

            const label = status === 'all' ? 'Semua' : STATUS_CONFIG[status].label

            return (
              <button
                key={status}
                type="button"
                aria-pressed={active}
                onClick={() => setStatusFilter(status)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-bold transition-colors ${
                  active
                    ? 'border-accent bg-accent text-white'
                    : 'border-border bg-white text-muted-foreground hover:border-accent/40'
                }`}
              >
                <span>{label}</span>

                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                    active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {stats[status]}
                </span>
              </button>
            )
          })}
        </div>

        {/* Filter tanggal */}
        <OrderDateFilter
          onApply={(from, to) => {
            setDateFrom(from)
            setDateTo(to)
          }}
        />

        {/* Error */}
        {error && (
          <p role="alert" className="text-red-600">
            {error}
          </p>
        )}

        {/* Loading */}
        {loading && <Loader label="Memuat pesanan..." />}

        {/* Empty state */}
        {!loading && !error && filteredRows.length === 0 && (
          <div className="py-20 text-center text-muted-foreground">
            <ClipboardList size={48} className="mx-auto mb-4 opacity-20" />

            <p className="font-semibold text-foreground">
              {hasFilter ? 'Tidak ada hasil' : 'Belum ada order'}
            </p>

            <p className="mt-1 text-sm">
              {hasFilter
                ? 'Tidak ada pesanan yang sesuai dengan filter'
                : 'Order Anda akan muncul di sini'}
            </p>
          </div>
        )}

        {/* Daftar pesanan */}
        {!loading && filteredRows.length > 0 && (
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2 xl:grid-cols-3">
            {filteredRows.map((order) => {
              const displayStatus = resolveOrderStatus(order)

              return (
                <div
                  key={order.id}
                  className="flex flex-col rounded-2xl border border-border bg-white transition-colors hover:border-accent/50"
                >
                  <button
                    type="button"
                    onClick={() => navigate(`/orders/${encodeURIComponent(order.id)}`)}
                    className="w-full flex-1 cursor-pointer p-4 text-left"
                  >
                    {/* Header */}
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold">{order.id}</span>

                      <StatusBadge status={displayStatus} />
                    </div>

                    {/* Tanggal */}
                    <p className="mb-2 text-xs text-muted-foreground">{fmtDate(order.createdAt)}</p>

                    <p className="mb-2 text-sm font-semibold">Pesanan</p>

                    {/* Sumber pesanan */}
                    {order.source === 'sales' && (
                      <p className="mb-2 text-xs text-muted-foreground">
                        Dibuat oleh sales
                        {order.createdByName ? ` ${order.createdByName}` : ''}
                      </p>
                    )}

                    {order.source === 'sap' && (
                      <p className="mb-2 text-xs text-muted-foreground">
                        Dari dokumen sistem
                        {order.sap?.docNum ? ` ${order.sap.docNum}` : ''}
                      </p>
                    )}

                    {/* Preview produk */}
                    <div className="flex flex-wrap gap-1.5">
                      {order.items.slice(0, 2).map((item) => (
                        <span
                          key={item.product.itemCode}
                          className="rounded-full bg-secondary px-2 py-0.5 text-xs text-foreground"
                        >
                          {item.product.itemName} ×{item.qty}
                        </span>
                      ))}

                      {order.items.length > 2 && (
                        <span className="self-center text-xs text-muted-foreground">
                          +{order.items.length - 2} lainnya
                        </span>
                      )}
                    </div>
                  </button>
                  {order.canReorder && (
                    <div className="flex justify-end border-t border-border px-4 py-3">
                      <ReorderButton
                        orderId={order.id}
                        canReorder={order.canReorder}
                        onAddItems={handleAddReorderItems}
                      />
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}

        {/* Jumlah pesanan */}
        {!loading && filteredRows.length > 0 && (
          <p className="text-center text-xs text-muted-foreground">
            Menampilkan {filteredRows.length} dari {rows.length} pesanan
          </p>
        )}
      </div>
    </Shell>
  )
}

export default OrdersPage
