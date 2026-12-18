import { useNavigate, useParams } from 'react-router-dom'
import { Shell } from '@layouts'
import { Loader, StatusBadge, StatusSteps, SapStatusBadge } from '@components'
import { useOrders } from '@contexts'
import { fmtDate, resolveOrderStatus } from '@lib'
import { useEffect, useState } from 'react'
import type { Order } from '@repo/shared'

import OrderItemsList from './OrderItemsList'
import { ArrowRight } from 'lucide-react'

const OrderDetailPage = () => {
  const navigate = useNavigate()
  const { orderId } = useParams<{ orderId: string }>()
  const { orders, loading, error, fetchOrder } = useOrders()
  const [order, setOrder] = useState<Order | null>(null)
  const [orderLoading, setOrderLoading] = useState(true)

  // Notifications are not cleared on visit. Opening a page is not an explicit
  // "I have seen this", so the badge keeps counting until the user opens the
  // notification itself or dismisses it.

  useEffect(() => {
    const loadOrder = async () => {
      if (!orderId) return
      setOrderLoading(true)
      const existing = orders.find((o) => o.id === orderId)
      if (existing) {
        setOrder(existing)
      } else {
        const fetched = await fetchOrder(orderId)
        setOrder(fetched)
      }
      setOrderLoading(false)
    }
    loadOrder()
  }, [orderId, orders, fetchOrder])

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
    <Shell title={order.id} showBack backTo={-1}>
      <div className="max-w-2xl space-y-4">
        {error && (
          <p role="alert" className="text-red-600">
            {error}
          </p>
        )}
        <h2 className="font-bold">Pesanan</h2>

        {/* Status & details */}
        <div className="bg-white rounded-2xl border border-border p-4 space-y-3">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                Status
              </p>
              <div className="mt-1.5">
                <StatusBadge status={displayStatus} />
              </div>
            </div>
            <div className="text-right">
              <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                Tanggal
              </p>
              <p className="text-xs font-semibold mt-1">{fmtDate(order.createdAt)}</p>
            </div>
          </div>
          <div className="pt-3 space-y-2">
            <StatusSteps status={displayStatus} />
            <SapStatusBadge sap={order.sap} />
          </div>
          {order.notes && (
            <div className="pt-3 border-t border-border">
              <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider mb-1">
                Catatan
              </p>
              <p className="text-sm whitespace-pre-wrap">{order.notes}</p>
            </div>
          )}
        </div>

        {/* Items */}
        <OrderItemsList items={order.items} source={order.source} variant="customer" />
        {order.status === 'draft' && (
          <button
            type="button"
            onClick={() => navigate(`/?draftId=${encodeURIComponent(order.id)}`)}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
          >
            Lanjutkan Pesanan
            <ArrowRight size={16} />
          </button>
        )}
      </div>
    </Shell>
  )
}

export default OrderDetailPage
