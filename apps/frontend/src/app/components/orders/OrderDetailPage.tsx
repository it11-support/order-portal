import { useParams, useNavigate } from 'react-router-dom'
import { Shell } from '@layouts'
import { Loader, StatusBadge, StatusSteps, SapStatusBadge } from '@components'
import { useOrders, useCart } from '@contexts'
import { fmtDate } from '@lib'
import { useEffect, useState } from 'react'
import type { Order } from '@repo/shared'
import { ShoppingCart } from 'lucide-react'

import OrderItemsList from './OrderItemsList'

const OrderDetailPage = () => {
  const { orderId } = useParams<{ orderId: string }>()
  const navigate = useNavigate()
  const { orders, loading, error, fetchOrder } = useOrders()
  const { setCart, setInquiryId } = useCart()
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

  const isQuote = order.kind === 'quote'
  // An inquiry opens for ordering by itself once every line is priced, so there
  // is nothing here for the customer to accept and no button to press.
  const canBuy = isQuote && order.status === 'ready' && order.items.length > 0
  const buyLabel = 'Beli dengan harga terbaru'

  const handleBuy = async () => {
    if (!order) return
    // Carry the quoted line price into the cart. The order is then placed
    // against that price, and the server only holds it if the price rose again.
    const cartItems = order.items.map((item) => ({
      product: { ...item.product, price: item.price ?? item.product.price ?? null },
      qty: item.qty ?? 1,
      acceptedPrice: item.price ?? null,
    }))
    setCart(cartItems)
    // Keep the link to this inquiry so the resulting order closes the loop.
    setInquiryId(order.id)
    navigate('/cart')
  }

  return (
    <Shell title={order.id}>
      <div className="max-w-2xl space-y-4">
        {error && (
          <p role="alert" className="text-red-600">
            {error}
          </p>
        )}
        <h2 className="font-bold">{isQuote ? 'Permintaan' : 'Pesanan'}</h2>

        {/* Status & details */}
        <div className="bg-white rounded-2xl border border-border p-4 space-y-3">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                Status
              </p>
              <div className="mt-1.5">
                <StatusBadge status={order.status} />
              </div>
            </div>
            <div className="text-right">
              <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                Tanggal
              </p>
              <p className="text-xs font-semibold mt-1">{fmtDate(order.createdAt)}</p>
            </div>
          </div>
          <div className="pt-3 border-t border-border space-y-2">
            <StatusSteps status={order.status} />
            {!isQuote && <SapStatusBadge sap={order.sap} />}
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
        <OrderItemsList
          items={order.items}
          source={order.source}
          isQuote={isQuote}
          variant="customer"
        />

        {/* Ordering opens by itself once the price is in the system, so the
            button is the only thing on this page that needs a decision. */}
        {canBuy && (
          <div className="bg-white rounded-2xl border border-border p-4">
            <button
              type="button"
              onClick={handleBuy}
              className="w-full rounded-xl bg-accent px-4 py-2.5 text-sm font-bold text-white hover:bg-accent/90 transition-colors flex items-center justify-center gap-2"
            >
              <ShoppingCart size={16} />
              {buyLabel}
            </button>
          </div>
        )}
      </div>
    </Shell>
  )
}

export default OrderDetailPage
