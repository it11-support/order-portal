import { useMemo } from 'react'
import useSWR from 'swr'
import { swrFetcher } from '@lib'
import type { Customer } from '@repo/shared'

type CustomerResponse = {
  data: Customer[]
  suggestions?: Customer[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

export const useCustomers = (
  enabled: boolean,
  debouncedSearch: string,
) => {
  const { data, isLoading, isValidating, error } =
    useSWR<CustomerResponse>(
      enabled
        ? `/customers?page=1&limit=100&search=${encodeURIComponent(debouncedSearch)}&showInactive=false`
        : null,
      swrFetcher,
      {
        keepPreviousData: false,
        revalidateOnFocus: false,
      },
    )

  const customers = useMemo<Customer[]>(() => {
    const unique = new Map<string, Customer>()

    for (const customer of data?.data ?? []) {
      unique.set(String(customer.id), customer)
    }

    for (const customer of data?.suggestions ?? []) {
      const id = String(customer.id)

      if (!unique.has(id)) {
        unique.set(id, customer)
      }
    }

    return [...unique.values()]
  }, [data])

  const customerResultsReady =
    enabled &&
    Boolean(data) &&
    !isLoading &&
    !isValidating &&
    !error

  const isSuggestedResult =
    customerResultsReady &&
    Boolean(debouncedSearch.trim()) &&
    (data?.data.length ?? 0) === 0 &&
    (data?.suggestions?.length ?? 0) > 0

  return {
    customers,
    customerData: data,
    customerResultsReady,
    isSuggestedResult,
    customersLoading: isLoading,
    customersValidating: isValidating,
    customersError: error,
  }
}