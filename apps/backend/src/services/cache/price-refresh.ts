import { cache } from '@/utils/cache'
import { CACHE_KEYS, CACHE_TTL } from './keys'
import { observeCustomerPrices } from '../pricing/price-refresh'
import type { PriceableCustomer } from '../pricing/types'
import { invalidateCustomerPrices } from './customer-pricing'
import { unique } from '@/utils'

const pending = new Map<string, Promise<void>>()

export const observeCachedCustomerPrices = async (
  customer: PriceableCustomer,
  itemCodes: string[],
): Promise<void> => {
  const codes = unique(itemCodes)

  if (!codes.length) return

  const key = CACHE_KEYS.pricing.refresh(customer.id)
  const ttl = CACHE_TTL.CUSTOMER_PRICE_REFRESH

  const previous = pending.get(key)

  const task = (async () => {
    if (previous) {
      await previous.catch(() => undefined)
    }

    const now = Date.now()

    const cached =
      (await cache.get<Map<string, number>>(key)) ??
      new Map<string, number>()

    // Remove expired item timestamps.
    for (const [itemCode, checkedAt] of cached) {
      if (now - checkedAt >= ttl * 1000) {
        cached.delete(itemCode)
      }
    }

    // Only refresh items that have not been checked.
    const missing = codes.filter(
      (itemCode) => !cached.has(itemCode),
    )

    if (!missing.length) return

    await observeCustomerPrices(customer, missing)

    await invalidateCustomerPrices(customer.id)

    const checkedAt = Date.now()

    for (const itemCode of missing) {
      cached.set(itemCode, checkedAt)
    }

    await cache.set(key, cached, ttl)
  })()

  pending.set(key, task)

  try {
    await task
  } finally {
    if (pending.get(key) === task) {
      pending.delete(key)
    }
  }
}

export const invalidateCustomerPriceRefresh = async (
  customerId: bigint | string,
): Promise<void> => {
  await cache.del(
    CACHE_KEYS.pricing.refresh(customerId),
  )
}