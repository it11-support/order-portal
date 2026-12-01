import type { Product } from '@/generated/prisma/client'

import { priceableCustomer } from '@/services/pricing/customer'
import { resolveEffectivePrices } from '@/services/pricing/resolver'
import { observeCustomerPrices } from '@/services/pricing/price-refresh'
import { unique } from '@/utils'

export const getRequestPrices = async (
  customerId: bigint,
  products: Product[],
) => {
  if (!products.length) return new Map()

  const customer = await priceableCustomer(customerId)

  if (!customer) return new Map()

  const itemCodes = unique(
    products.map((product) => product.itemCode),
  )

  await observeCustomerPrices(customer, itemCodes)

  return resolveEffectivePrices(customer, itemCodes)
}