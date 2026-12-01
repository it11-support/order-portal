import { announcePriceChanges } from '@/services/price-alerts'
import { invalidateCustomerPrices } from '../cache/customer-pricing'
import type { PriceableCustomer } from './types'
import { refreshCustomerPrices } from './pricing'

export const observeCustomerPrices = async (
  customer: PriceableCustomer,
  itemCodes: string[],
): Promise<void> => {
  if (!customer.CardCode || !itemCodes.length) return

  const { changed, movements } = await refreshCustomerPrices(
    customer,
    itemCodes,
  )

  if (changed) {
    await invalidateCustomerPrices(customer.id)
  }

  if (movements.length) {
    await announcePriceChanges(customer.id, movements)
  }
}