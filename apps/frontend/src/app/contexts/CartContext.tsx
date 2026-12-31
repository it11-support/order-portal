import { createContext, useContext, useEffect, useState } from 'react'
import type { Dispatch, SetStateAction } from 'react'
import type { CartItem, Product } from '@repo/shared'
import { useAuth } from './authHook'
import { useRef } from 'react'
import { useActiveDraft } from '@hooks'
import { api } from '@lib'
import { toast } from 'sonner'

type CartContextType = {
  cart: CartItem[]
  setCart: Dispatch<SetStateAction<CartItem[]>>
  getQty: (itemCode: string) => number
  setQty: (product: Product, qty: number, refreshPrice?: boolean) => void
  increase: (product: Product) => void
  decrease: (product: Product) => void
  remove: (itemCode: string) => Promise<void>
  cartCount: number
  cartQty: number
  onQtyChange: (product: Product, qty: number, refreshPrice?: boolean) => void
}

const CartContext = createContext<CartContextType | null>(null)
const productKey = (itemCode: string | number) => String(itemCode)

// Keep the last occurrence of an item (no quantity summing), while retaining
// the original ordering. This also cleans up carts saved by older code.
const normalizeCart = (items: CartItem[]): CartItem[] => {
  const byItemCode = new Map<string, CartItem>()
  for (const item of items) {
    if (!item?.product?.itemCode || !Number.isFinite(Number(item.qty)) || Number(item.qty) <= 0)
      continue
    const key = productKey(item.product.itemCode)
    byItemCode.set(key, { ...item, qty: Number(item.qty) })
  }
  return [...byItemCode.values()]
}

const getFinalPrice = (product: Product): number | null => {
  if (product.finalPrice == null) return null

  const price = Number(product.finalPrice)

  return Number.isFinite(price) && price > 0 ? price : null
}

export const CartProvider = ({ children }: { children: React.ReactNode }) => {
  const { user, isCustomer } = useAuth()
  const { editingDraftId, setEditingDraftId } = useActiveDraft()
  const cancellingDraft = useRef(false)

  const identity = user ? `${user.role.name}:${user.id}` : ''
  const [items, setItems] = useState<CartItem[]>([])
  const [owner, setOwner] = useState(identity)

  const cart = isCustomer && owner === identity ? items : []

  useEffect(() => {
    setItems([])
    setOwner(identity)
    setEditingDraftId(null)
  }, [identity, setEditingDraftId])

  const setCart: Dispatch<SetStateAction<CartItem[]>> = (next) => {
    if (!isCustomer) return
    setItems((previous) => normalizeCart(typeof next === 'function' ? next(previous) : next))
  }

  const getQty = (itemCode: string) =>
    cart.find((item) => productKey(item.product.itemCode) === productKey(itemCode))?.qty ?? 0

  const setQty = (product: Product, qty: number, refreshPrice = false) => {
    if (!Number.isFinite(qty) || cancellingDraft.current) return

    const key = productKey(product.itemCode)

    if (qty <= 0) {
      void remove(key)
      return
    }

    setCart((previous) => {
      const existing = previous.find((item) => productKey(item.product.itemCode) === key)

      const finalPrice = getFinalPrice(product)

      if (existing) {
        return previous.map((item) => {
          if (productKey(item.product.itemCode) !== key) {
            return item
          }

          if (refreshPrice && finalPrice !== null) {
            return {
              ...item,
              product: {
                ...item.product,
                ...product,
                finalPrice,
              },
              qty,
              acceptedPrice: finalPrice,
            }
          }

          return {
            ...item,
            qty,
          }
        })
      }

      if (finalPrice === null) return previous

      return [
        ...previous,
        {
          product: {
            ...product,
            finalPrice,
          },
          qty,
          acceptedPrice: finalPrice,
        },
      ]
    })
  }
  // Functional updates avoid stale quantities when users click +/- quickly.
  const adjustQty = (product: Product, delta: number) => {
    if (cancellingDraft.current) return

    const key = productKey(product.itemCode)

    if (delta < 0 && getQty(key) + delta <= 0) {
      void remove(key)
      return
    }

    setCart((previous) => {
      const existing = previous.find((item) => productKey(item.product.itemCode) === key)

      const nextQty = (existing?.qty ?? 0) + delta

      if (nextQty <= 0) return previous

      if (existing) {
        return previous.map((item) =>
          productKey(item.product.itemCode) === key
            ? {
                ...item,
                qty: nextQty,
              }
            : item,
        )
      }

      const finalPrice = getFinalPrice(product)

      if (finalPrice === null) return previous

      return [
        ...previous,
        {
          product: {
            ...product,
            finalPrice,
          },
          qty: nextQty,
          acceptedPrice: finalPrice,
        },
      ]
    })
  }

  const increase = (product: Product) => adjustQty(product, 1)
  const decrease = (product: Product) => adjustQty(product, -1)
  const remove = async (itemCode: string) => {
    if (!isCustomer || cancellingDraft.current) return

    const key = productKey(itemCode)

    const exists = cart.some((item) => productKey(item.product.itemCode) === key)

    if (!exists) return

    if (editingDraftId && cart.length === 1) {
      cancellingDraft.current = true

      try {
        await api.patch(`/requests/${editingDraftId}`, {
          status: 'cancelled',
        })

        setEditingDraftId(null)
        setCart([])

        toast.success('Draft berhasil dihapus')
      } catch (error) {
        console.error('Gagal menghapus draft', error)
        toast.error('Gagal menghapus draft')
      } finally {
        cancellingDraft.current = false
      }

      return
    }

    setCart((previous) => previous.filter((item) => productKey(item.product.itemCode) !== key))
  }

  const onQtyChange = (product: Product, qty: number, refreshPrice = false) => {
    setQty(product, qty, refreshPrice)
  }

  const cartCount = cart.length
  const cartQty = cart.reduce((sum, item) => sum + (item.qty ?? 0), 0)

  return (
    <CartContext.Provider
      value={{
        cart,
        setCart,
        getQty,
        setQty,
        increase,
        decrease,
        remove,
        cartCount,
        cartQty,
        onQtyChange,
      }}
    >
      {children}
    </CartContext.Provider>
  )
}

export const useCart = () => {
  const context = useContext(CartContext)
  if (!context) throw new Error('useCart must be used within CartProvider')
  return context
}
