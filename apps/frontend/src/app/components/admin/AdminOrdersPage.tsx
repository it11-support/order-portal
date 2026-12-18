import { ClipboardList, ChevronDown } from 'lucide-react'

import { Loader, StatusBadge } from '@components'
import { STATUS_CONFIG } from '../StatusBadge'
import { fmtDate, resolveOrderStatus } from '@lib'
import { Shell } from '@layouts'

import type { OrderStatus } from '@repo/shared'
import { useAdminOrders } from './hooks'
import { STATUSES } from './constants'

import OrderDateFilter from '../common/OrderDateFilter'

const STATUS_FILTERS: (OrderStatus | 'all')[] = ['all', ...STATUSES]

const AdminOrdersPage = () => {
  const {
    rows,
    stats,
    pagination,
    statusFilter,
    setStatusFilter,
    setDateFrom,
    setDateTo,
    isLoading,
    isFetching,
    isEmpty,
    isReachingEnd,
    error,
    mutate,
    loadMore,
    openOrder,
  } = useAdminOrders()

  return (
    <Shell title="Admin - Order" showBack={false}>
      <div className="space-y-4">
        {/* Error */}
        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-600"
          >
            <p>Gagal memuat order.</p>

            <button
              type="button"
              onClick={() => void mutate()}
              className="mt-2 font-semibold underline"
            >
              Coba lagi
            </button>
          </div>
        )}

        {/* Loading awal */}
        {isLoading && rows.length === 0 && <Loader label="Memuat pesanan..." />}

        {/* Filter status */}
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 scrollbar-none">
          {STATUS_FILTERS.map((status) => {
            const active = statusFilter === status

            const count =
              status === 'all'
                ? STATUSES.reduce((total, key) => total + (stats[key] ?? 0), 0)
                : (stats[status] ?? 0)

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
                  {count}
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

        {/* Daftar pesanan */}
        {!isLoading && !error && isEmpty ? (
          <div className="py-12 text-center text-muted-foreground">
            <ClipboardList size={40} className="mx-auto mb-3 opacity-20" />

            <p className="text-sm">Belum ada order</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2 xl:grid-cols-3">
            {rows.map((order) => {
              const sap = order.sap

              const hasSalesOrder = sap?.docEntry != null && sap?.docNum != null
              const displayStatus = resolveOrderStatus(order)
              return (
                <button
                  key={order.id}
                  type="button"
                  onClick={() => openOrder(order)}
                  className="rounded-2xl border border-border bg-white p-4 text-left transition-all hover:border-accent/50 active:scale-[0.99]"
                >
                  {/* Header */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-mono text-xs font-bold">{order.id}</p>

                      <p className="mt-0.5 text-sm font-bold">{order.company}</p>

                      <p className="text-xs text-muted-foreground">{order.userName}</p>
                    </div>

                    <StatusBadge status={displayStatus} />
                  </div>

                  {/* Informasi pesanan */}
                  <div className="mt-3 space-y-1 text-xs text-muted-foreground">
                    <p>{fmtDate(order.createdAt)}</p>

                    {order.source === 'sales' && (
                      <p>
                        Dibuat sales
                        {order.createdByName ? `: ${order.createdByName}` : ''}
                      </p>
                    )}

                    {order.source === 'sap' && <p>Dari dokumen sistem</p>}

                    <p>{order.items.length} produk</p>
                  </div>

                  {/* Dokumen Sales Order */}
                  {hasSalesOrder && (
                    <div className="mt-3 space-y-1.5 border-t border-border pt-3 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-muted-foreground">Sales Order</span>

                        <span className="font-mono font-semibold text-foreground">
                          {sap.docNum}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <span className="text-muted-foreground">DocEntry</span>

                        <span className="font-mono text-muted-foreground">{sap.docEntry}</span>
                      </div>

                      {/* Nomor faktur ditambahkan setelah
                          integrasi invoice tersedia */}
                    </div>
                  )}
                </button>
              )
            })}
          </div>
        )}

        {/* Jumlah data */}
        {!isLoading && rows.length > 0 && pagination && (
          <p className="text-center text-xs text-muted-foreground">
            Menampilkan {rows.length} dari {pagination.total} pesanan
          </p>
        )}

        {/* Load More */}
        {!isLoading && rows.length > 0 && !isReachingEnd && (
          <div className="flex items-center gap-4">
            <hr className="flex-1 border-border" />

            <button
              type="button"
              onClick={loadMore}
              disabled={isFetching || Boolean(error)}
              className="inline-flex items-center gap-2 rounded-full border border-border bg-white px-5 py-2 text-sm font-semibold transition-colors hover:border-accent/40 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isFetching ? 'Memuat...' : 'Lebih banyak'}

              <ChevronDown size={16} />
            </button>

            <hr className="flex-1 border-border" />
          </div>
        )}
      </div>
    </Shell>
  )
}

export default AdminOrdersPage
