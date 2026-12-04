import { prisma, toNumber } from '@/utils'
import { cache } from '@/utils/cache'
import { CACHE_KEYS, CACHE_TTL } from './keys'
import type { EffectivePrice } from '../pricing/types'

export const getCachedCustomerPrices = async (
  customerId: bigint | string,
): Promise<Map<string, EffectivePrice>> => {
  const cid = BigInt(String(customerId))

  return cache.remember(
    CACHE_KEYS.pricing.customer(cid),
    CACHE_TTL.CUSTOMER_PRICING,
    async () => {
      const rows = await prisma.customerItemPrice.findMany({
        where: {
          customerId: cid,
        },
        select: {
          itemCode: true,
          price: true,
          currency: true,
          discountApplied: true,
          lastInvoiceDate: true,
          discountSource: true,
        },
      })

      const resolved = new Map<string, EffectivePrice>()

      for (const row of rows) {
        const price = toNumber(row.price)

        if (price === null) continue

        resolved.set(row.itemCode, {
          itemCode: row.itemCode,
          price,
          currency: row.currency ?? null,
          source: 'actual',
          discountApplied: toNumber(row.discountApplied) ?? 0,
          lastInvoiceDate: row.lastInvoiceDate?.toISOString() ?? null,
          discountSource: row.discountSource ?? null,
        })
      }

      return resolved
    },
  )
}

export const invalidateCustomerPrices = async (
  customerId: bigint | string,
): Promise<void> => {
  await cache.del(
    CACHE_KEYS.pricing.customer(customerId),
  )
}