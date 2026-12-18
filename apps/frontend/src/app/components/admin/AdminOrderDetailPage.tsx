import { Shell } from '@layouts'
import { Loader, StatusBadge, StatusSteps, SapStatusBadge } from '@components'
import { fmtDate, resolveOrderStatus } from '@lib'
import { useAdminOrderDetail } from './hooks'
import OrderItemsList from '../orders/OrderItemsList'
import OrderInvoices from '../common/OrderInvoices'

const AdminOrderDetailPage = () => {
  const { order, orderLoading, loading, error } = useAdminOrderDetail()

  if (loading || orderLoading)
    return (
      <Shell title="Memuat permintaan">
        <Loader />
      </Shell>
    )

  if (!order) {
    return <Shell title="Pesanan tidak ditemukan">Pesanan tidak ditemukan</Shell>
  }

  const displayStatus = resolveOrderStatus(order)

  return (
    <Shell title={order.id} showBack backTo={'/admin/orders'}>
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
          {order.status !== 'cancelled' && (
            <div className="pt-3 border-t border-border space-y-2">
              <StatusSteps status={displayStatus} />
            </div>
          )}
          {order.sap?.docEntry && (
            <div className="pt-3 border-t border-border space-y-2">
              <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                Dokumen Sistem
              </p>

              <div className="flex items-center gap-2 flex-wrap">
                <SapStatusBadge sap={order.sap} />

                <span className="text-xs text-muted-foreground font-mono">
                  No. {order.sap.docEntry}
                </span>
              </div>
            </div>
          )}
          <OrderInvoices invoices={order.invoices} />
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

        {/* Items */}
        <OrderItemsList items={order.items} source={order.source} variant="admin" />

        {/* The customer's own words, kept apart from the negotiation so a staff
            reader is not tempted to treat it as the agreed price. */}
        {order.notes && (
          <div className="bg-white rounded-2xl border border-border p-4">
            <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
              Catatan Customer
            </p>
            <p className="text-sm mt-1 whitespace-pre-wrap">{order.notes}</p>
          </div>
        )}
      </div>
    </Shell>
  )
}

export default AdminOrderDetailPage
