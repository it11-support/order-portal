import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
  Dispatch,
  SetStateAction,
} from 'react'
import type { Order, OrderStatus, CartItem, PriceChange } from '@repo/shared'
import { api, swrFetcher } from '@lib'
import useSWR, { useSWRConfig } from 'swr'
import { useAuth } from './authHook'
import { useWSEvent } from './WebSocketContext'

/** Raised when the server holds an order because a price went up. */
export class PriceIncreasedError extends Error {
  changes: PriceChange[]
  constructor(changes: PriceChange[]) {
    super('Harga produk naik.')
    this.name = 'PriceIncreasedError'
    this.changes = changes
  }
}

type OrderContextType = {
  orders: Order[]
  loading: boolean
  submitting: boolean
  error: string
  refreshOrders: () => Promise<void>
  refreshDetail: (id: string) => Promise<void>
  placeOrder: (
    cart: CartItem[],
    notes: string,
    setNotes: Dispatch<SetStateAction<string>>,
    clearCart: () => void,
    options?: { priceAccepted?: boolean },
  ) => Promise<void>

  submitForCustomer: (input: {
    cardCode: string
    items: Array<{
      itemCode: string
      qty: number
      discountApplied?: number
    }>
    notes: string
  }) => Promise<Order>
  orderPlaced: boolean
  setOrderPlaced: Dispatch<SetStateAction<boolean>>
  updateStatus: (id: string, status: OrderStatus, salesNotes?: string) => Promise<void>
  linkSapDocument: (id: string, docEntry: number) => Promise<string | null>
  fetchOrder: (id: string) => Promise<Order | null>
}

const OrderContext = createContext<OrderContextType | null>(null)

const getOrderDetailKey = (id: string, identity: string) =>
  [`/requests/${encodeURIComponent(id)}`, identity] as const

export const OrderProvider = ({ children }: { children: React.ReactNode }) => {
  const { user } = useAuth()
  const identity = user ? `${user.role.name}:${user.id}` : ''
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [orderPlaced, setOrderPlaced] = useState(false)

  const busy = useRef(false)
  const { mutate: globalMutate } = useSWRConfig()

  type RequestsResponse = {
    data: Order[]
  }

  const {
    data: response,
    mutate,
    isLoading,
    error: swrError,
  } = useSWR<RequestsResponse>(
    identity ? (['/requests', identity] as const) : null,
    ([url]) => swrFetcher<RequestsResponse>(url),
    {
      revalidateOnFocus: true,
      revalidateOnReconnect: true,
      refreshWhenHidden: false,
      refreshWhenOffline: false,
      dedupingInterval: 2_000,
      keepPreviousData: false,
    },
  )
  const orders = response?.data ?? []
  const loading = Boolean(identity) && isLoading
  const displayError = error || (swrError ? 'Gagal memuat pesanan.' : '')

  const refresh = useCallback(async () => {
    if (!identity) return
    await mutate()
  }, [identity, mutate])

  useEffect(() => {
    setError('')
    setOrderPlaced(false)
  }, [identity])

  const refreshDetail = useCallback(
    async (id: string) => {
      if (!identity) return

      const key = getOrderDetailKey(id, identity)

      await globalMutate(key, () => swrFetcher<{ data: Order }>(key[0]), {
        revalidate: false,
        populateCache: true,
      })
    },
    [identity, globalMutate],
  )

  useWSEvent('order.status_changed', (event) => {
    if (!identity) return
    void refresh()
    const orderId = String(event.data?.orderId ?? '')
    if (orderId) void refreshDetail(orderId)
  })
  // SAP moved the document behind an order. The portal mirrors that status, so
  // the list has to be re-read rather than patched locally.
  useWSEvent('order.sap_synced', (event) => {
    if (!identity) return
    void refresh()
    const orderId = String(event.data?.orderId ?? '')
    if (orderId) void refreshDetail(orderId)
  })

  const send = async (items: CartItem[], notes: string, priceAccepted = false) => {
    if (busy.current) {
      throw new Error('Permintaan sedang dikirim.')
    }

    busy.current = true
    setSubmitting(true)
    setError('')

    try {
      const payload = {
        items: items.map((i) => ({
          itemCode: i.product.itemCode,
          qty: i.qty,
          price: i.acceptedPrice ?? i.price ?? i.product.price ?? undefined,
          ...(i.discountOverride !== undefined ? { discountApplied: i.discountOverride } : {}),
        })),
        notes,
        priceAccepted,
      }

      const response = await api.post('/requests', payload)
      const order: Order = response.data.data

      await mutate(
        (current) => ({
          data: [order, ...(current?.data ?? []).filter((o) => o.id !== order.id)],
        }),
        { revalidate: false },
      )
    } catch (e: any) {
      if (e.response?.data?.code === 'PRICE_INCREASED') {
        throw new PriceIncreasedError(e.response.data.priceChanges ?? [])
      }

      const message = e.response?.data?.message ?? 'Gagal mengirim pesanan. Silakan coba lagi.'

      setError(message)
      throw new Error(message)
    } finally {
      busy.current = false
      setSubmitting(false)
    }
  }

  const placeOrder: OrderContextType['placeOrder'] = async (
    cart,
    notes,
    setNotes,
    clearCart,
    options,
  ) => {
    await send(cart, notes, options?.priceAccepted ?? false)

    clearCart()
    setNotes('')
    setOrderPlaced(true)
  }

  const submitForCustomer: OrderContextType['submitForCustomer'] = useCallback(
    async (input) => {
      if (busy.current) {
        throw new Error('Permintaan sedang dikirim.')
      }

      busy.current = true
      setSubmitting(true)
      setError('')

      try {
        const response = await api.post('/requests', {
          cardCode: input.cardCode,
          items: input.items,
          notes: input.notes,
        })

        const order: Order = response.data.data

        await mutate(
          (current) => ({
            data: [order, ...(current?.data ?? []).filter((o) => o.id !== order.id)],
          }),
          { revalidate: false },
        )

        return order
      } catch (e: any) {
        const message = e.response?.data?.message ?? 'Gagal menyimpan pesanan. Silakan coba lagi.'

        setError(message)
        throw new Error(message)
      } finally {
        busy.current = false
        setSubmitting(false)
      }
    },
    [mutate],
  )

  const updateStatus: OrderContextType['updateStatus'] = useCallback(
    async (id, status, salesNotes = '') => {
      setError('')
      try {
        await api.patch(`/requests/${id}`, { status, salesNotes })
        await Promise.all([refresh(), refreshDetail(id)])
      } catch (e: any) {
        setError(e.response?.data?.message ?? 'Gagal menyimpan tindak lanjut.')
        throw e
      }
    },
    [refresh, refreshDetail],
  )

  const linkSapDocument = useCallback(
    async (id: string, docEntry: number) => {
      setError('')
      try {
        const response = await api.post(`/requests/${id}/sap-link`, { docEntry })
        await Promise.all([refresh(), refreshDetail(id)])
        return (response.data.message as string | null) ?? null
      } catch (e: any) {
        setError(e.response?.data?.message ?? 'Gagal menautkan dokumen.')
        throw e
      }
    },
    [refresh, refreshDetail],
  )

  const fetchOrder = useCallback(
    async (id: string): Promise<Order | null> => {
      if (!identity) return null

      const key = getOrderDetailKey(id, identity)

      try {
        const response = await globalMutate(key, () => swrFetcher<{ data: Order }>(key[0]), {
          revalidate: false,
          populateCache: true,
        })

        return response?.data ?? null
      } catch {
        return null
      }
    },
    [identity, globalMutate],
  )

  return (
    <OrderContext.Provider
      value={{
        orders,
        loading,
        submitting,
        error: displayError,
        refreshOrders: refresh,
        refreshDetail,
        placeOrder,
        orderPlaced,
        setOrderPlaced,
        submitForCustomer,
        updateStatus,
        fetchOrder,
        linkSapDocument,
      }}
    >
      {children}
    </OrderContext.Provider>
  )
}
export const useOrders = () => {
  const context = useContext(OrderContext)
  if (!context) throw new Error('useOrders must be used within OrderProvider')
  return context
}
