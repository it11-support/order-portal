import { cache } from '@/utils/cache'
import { CACHE_KEYS, CACHE_TTL } from './keys'
import { observeCustomerPrices } from '../pricing/price-refresh'
import type { PriceableCustomer } from '../pricing/types'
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
  const ttlMs = ttl * 1000

  const previous = pending.get(key)

  const task = (async () => {
    if (previous) {
      await previous.catch(() => undefined)
    }

    const cached =
      (await cache.get<Map<string, number>>(key)) ??
      new Map<string, number>()

    const now = Date.now()
    const cutoff = now - ttlMs

    const missing = codes.filter((itemCode) => {
      const checkedAt = cached.get(itemCode)

      return checkedAt == null || checkedAt <= cutoff
    })

    // Cache hit: tidak perlu cleanup atau menulis Redis.
    if (!missing.length) return

    await observeCustomerPrices(customer, missing)

    const checkedAt = Date.now()
    const expiredBefore = checkedAt - ttlMs

    // Cleanup hanya ketika cache akan ditulis ulang.
    for (const [itemCode, timestamp] of cached) {
      if (timestamp <= expiredBefore) {
        cached.delete(itemCode)
      }
    }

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