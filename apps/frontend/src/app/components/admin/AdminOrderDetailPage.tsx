import { Shell } from '@layouts'
import { Loader, StatusBadge, StatusSteps } from '@components'
import { fmtDate, resolveOrderStatus, getOrderInvoiceCoverage } from '@lib'

import { useAdminOrderDetail } from './hooks'
import OrderItemsList from '../orders/OrderItemsList'
import OrderInvoices from '../common/OrderInvoices'

const AdminOrderDetailPage = () => {
  const { order, orderLoading, loading, error } = useAdminOrderDetail()

  if (loading || orderLoading)
    return (
      <Shell title="Memuat pesanan">
        <Loader />
      </Shell>
    )

  if (!order) {
    return <Shell title="Pesanan tidak ditemukan">Pesanan tidak ditemukan</Shell>
  }

  const displayStatus = resolveOrderStatus(order)

  const { validInvoices, hasInvoice, hasCompleteDetails, remainingItems } =
    getOrderInvoiceCoverage(order)

  return (
    <Shell title={order.id} showBack backTo="/admin/orders">
      <div className="max-w-2xl space-y-4">
        {error && (
          <p role="alert" className="text-red-600">
            {error}
          </p>
        )}

        <h2 className="font-bold">Pesanan</h2>

        {/* Customer info */}
        <div className="bg-white rounded-2xl border border-border p-4 space-y-3">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                Pelanggan
              </p>

              <p className="font-bold text-sm mt-1">{order.userName}</p>

              <p className="text-xs text-muted-foreground">{order.company}</p>
            </div>

            <StatusBadge status={displayStatus} />
          </div>

          <div className="pt-3 border-t border-border">
            <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
              Tanggal
            </p>

            <p className="text-sm font-medium mt-1">{fmtDate(order.createdAt)}</p>
          </div>

          {displayStatus !== 'cancelled' && (
            <div className="pt-3 border-t border-border space-y-2">
              <StatusSteps status={displayStatus} />
            </div>
          )}

          {order.sap?.docNum != null && (
            <div>
              <p className="text-[11px] text-muted-foreground">No. Sales Order</p>

              <p className="mt-0.5 font-mono text-sm font-semibold">{order.sap.docNum}</p>
            </div>
          )}

          {order.source === 'sales' && (
            <div className="pt-3 border-t border-border">
              <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                Dibuat oleh
              </p>

              <p className="text-sm font-medium mt-1">
                Sales: {order.createdByName ?? 'tidak diketahui'}
              </p>
            </div>
          )}
        </div>

        {/* Faktur */}
        {hasInvoice && <OrderInvoices invoices={validInvoices} />}

        {/* Order asli jika belum ada faktur */}
        {!hasInvoice && (
          <OrderItemsList items={order.items} source={order.source} variant="admin" />
        )}

        {/* Fallback jika detail faktur belum tersinkron */}
        {hasInvoice && !hasCompleteDetails && (
          <div className="space-y-2">
            <p className="text-xs text-muted-foreground">
              Detail faktur belum lengkap. Menampilkan rincian pesanan awal.
            </p>

            <OrderItemsList
              title="Pesanan Awal"
              items={order.items}
              source={order.source}
              variant="admin"
            />
          </div>
        )}

        {/* Sisa item yang belum difakturkan */}
        {hasInvoice && hasCompleteDetails && remainingItems.length > 0 && (
          <OrderItemsList
            title="Sisa Pesanan"
            items={remainingItems}
            source={order.source}
            variant="admin"
          />
        )}

        {/* Catatan customer */}
        {order.notes && (
          <div className="bg-white rounded-2xl border border-border p-4">
            <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
              Catatan Pelanggan
            </p>
            <p className="text-sm mt-1 whitespace-pre-wrap">{order.notes}</p>
          </div>
        )}
      </div>
    </Shell>
  )
}

export default AdminOrderDetailPage
