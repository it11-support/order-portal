import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'

import { Shell } from '@layouts'
import { Loader, StatusBadge, StatusSteps } from '@components'
import { useOrders } from '@contexts'

import { fmtDate, resolveOrderStatus, getOrderInvoiceCoverage } from '@lib'

import type { Order } from '@repo/shared'

import OrderItemsList from './OrderItemsList'
import OrderInvoices from '../common/OrderInvoices'

const OrderDetailPage = () => {
  const navigate = useNavigate()
  const { orderId } = useParams<{ orderId: string }>()

  const { error, fetchOrder } = useOrders()

  const [order, setOrder] = useState<Order | null>(null)
  const [orderLoading, setOrderLoading] = useState(true)

  useEffect(() => {
    let cancelled = false

    const loadOrder = async () => {
      if (!orderId) {
        setOrder(null)
        setOrderLoading(false)
        return
      }

      setOrderLoading(true)

      try {
        const fetched = await fetchOrder(orderId)

        if (!cancelled) {
          setOrder(fetched ?? null)
        }
      } catch {
        if (!cancelled) {
          setOrder(null)
        }
      } finally {
        if (!cancelled) {
          setOrderLoading(false)
        }
      }
    }

    void loadOrder()

    return () => {
      cancelled = true
    }
  }, [orderId, fetchOrder])

  if (orderLoading) {
    return (
      <Shell title="Memuat pesanan">
        <Loader />
      </Shell>
    )
  }

  if (!order) {
    return <Shell title="Pesanan tidak ditemukan">{error || 'Pesanan tidak ditemukan'}</Shell>
  }

  const displayStatus = resolveOrderStatus(order)

  const { validInvoices, hasInvoice, hasCompleteDetails, remainingItems } =
    getOrderInvoiceCoverage(order)

  return (
    <Shell title={order.id} showBack backTo="/orders">
      <div className="max-w-2xl space-y-4">
        {error && (
          <p role="alert" className="text-red-600">
            {error}
          </p>
        )}

        <h2 className="font-bold">Pesanan</h2>

        {/* Informasi pesanan */}
        <div className="space-y-3 rounded-2xl border border-border bg-white p-4">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Pelanggan
              </p>

              <p className="mt-1 text-sm font-bold">{order.userName}</p>

              <p className="text-xs text-muted-foreground">{order.company}</p>
            </div>

            <StatusBadge status={displayStatus} />
          </div>

          <div className="border-t border-border pt-3">
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Tanggal
            </p>

            <p className="mt-1 text-sm font-medium">{fmtDate(order.createdAt)}</p>
          </div>

          {displayStatus !== 'cancelled' && (
            <div className="space-y-2 border-t border-border pt-3">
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
            <div className="border-t border-border pt-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Dibuat oleh
              </p>

              <p className="mt-1 text-sm font-medium">
                Sales: {order.createdByName ?? 'tidak diketahui'}
              </p>
            </div>
          )}
        </div>

        {/* Faktur */}
        {hasInvoice && <OrderInvoices invoices={validInvoices} />}

        {/* Order asli jika belum ada faktur */}
        {!hasInvoice && (
          <OrderItemsList items={order.items} source={order.source} variant="customer" />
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
              variant="customer"
            />
          </div>
        )}

        {/* Sisa item yang belum difakturkan */}
        {hasInvoice && hasCompleteDetails && remainingItems.length > 0 && (
          <OrderItemsList
            title="Sisa Pesanan"
            items={remainingItems}
            source={order.source}
            variant="customer"
          />
        )}

        {/* Catatan customer */}
        {order.notes && (
          <div className="rounded-2xl border border-border bg-white p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Catatan Pelanggan
            </p>

            <p className="mt-1 whitespace-pre-wrap text-sm">{order.notes}</p>
          </div>
        )}

        {/* Lanjutkan draft */}
        {order.status === 'draft' && (
          <button
            type="button"
            onClick={() => navigate(`/?draftId=${encodeURIComponent(order.id)}`)}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-accent px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-accent/90"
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
