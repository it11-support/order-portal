import useSWR from 'swr'
import { api } from '@lib'
import type { InventoryHealthResponse } from '@repo/shared'

const fetchInventoryHealth = async (url: string) => {
  const { data } = await api.get<InventoryHealthResponse>(url)

  return data
}

export const useInventoryHealth = () => {
  return useSWR(
    '/sap/inventory',
    fetchInventoryHealth,
    {
      revalidateOnFocus: false,
      dedupingInterval: 60_000,
      refreshInterval: 300_000,
    },
  )
}