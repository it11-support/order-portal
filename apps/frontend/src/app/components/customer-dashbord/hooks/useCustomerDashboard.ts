import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Package,
  ShoppingCart,
  ClipboardList,
  Snowflake,
} from 'lucide-react'

import { useAuth, useCart, useOrders } from '@contexts'
import { Alert, DashboardStat, QuickAction } from '../types'
import { formatDateMedium } from '@repo/shared'



export const useCustomerDashboard = () => {
  const { user: currentUser } = useAuth()
  const { cartCount, cartQty } = useCart()
  const { orders } = useOrders()
  const navigate = useNavigate()

  const customer = currentUser?.customer

  const isFrozen = customer?.frozenFor?.trim().toUpperCase() === 'Y'

  const frozenFrom = formatDateMedium(customer?.frozenFrom)
  const frozenTo = formatDateMedium(customer?.frozenTo)

  const frozenWindow =
    frozenFrom && frozenTo
      ? `${frozenFrom} sampai ${frozenTo}`
      : (frozenFrom ?? frozenTo) === null
        ? null
        : `${frozenFrom ?? 'sekarang'} sampai ${frozenTo ?? 'selamanya'}`

  const alerts = useMemo<Alert[]>(() => {
    const result: Alert[] = []

    if (isFrozen) {
      result.push({
        key: 'frozen',
        tone: 'danger',
        icon: Snowflake,
        title: 'Akun Anda sedang dibekukan',
        body: `Pesanan baru tidak dapat diproses selama akun dibekukan.${frozenWindow ? ` Periode pembekuan: ${frozenWindow}.` : ''
          } Hubungi sales Anda untuk informasi lebih lanjut.`,
      })
    }

    return result
  }, [isFrozen, frozenWindow])

  const quickActions = useMemo<QuickAction[]>(
    () => [
      {
        label: 'Belanja',
        description: 'Lihat katalog produk',
        icon: Package,
        onClick: () => navigate('/katalog'),
        color: 'bg-blue-50 text-blue-600',
      },
      {
        label: 'Keranjang',
        description: `${cartCount} item · ${cartQty} qty`,
        icon: ShoppingCart,
        onClick: () => navigate('/cart'),
        color: 'bg-green-50 text-green-600',
      },
      {
        label: 'Order Saya',
        description: 'Riwayat order',
        icon: ClipboardList,
        onClick: () => navigate('/orders'),
        color: 'bg-purple-50 text-purple-600',
      }
    ],
    [navigate, cartCount, cartQty],
  )

  const stats = useMemo<DashboardStat[]>(
    () => [
      {
        label: 'Pesanan',
        value: String(orders.length),
        icon: Package,
      }
    ],
    [orders],
  )

  return {
    currentUser,
    customer,

    // Frozen
    isFrozen,
    frozenFrom,
    frozenTo,
    frozenWindow,

    // Dashboard
    alerts,
    quickActions,
    stats,
  }
}
