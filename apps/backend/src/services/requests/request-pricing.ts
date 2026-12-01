import type { Product } from '@/generated/prisma/client'
import type { RequestItem } from './types'

import { priceableCustomer } from '@/services/pricing/customer'
import { pricesForItems } from '@/services/pricing/order-check'
import { observeCustomerPrices } from '@/services/pricing/price-refresh'
import { unique } from '@/utils'

export const getRequestPrices = async (
  customerId: bigint,
  products: Product[],
  items: RequestItem[],
) => {
  const customer = await priceableCustomer(customerId)

  if (customer) {
    await observeCustomerPrices(
      customer,
      unique(products.map((product) => product.itemCode))
    )
  }

  return pricesForItems(customerId, items)
}
