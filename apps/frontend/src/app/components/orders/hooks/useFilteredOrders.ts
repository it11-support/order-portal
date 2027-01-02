import { useState } from 'react'
import useSWR from 'swr'
import { useAuth, useWSEvent } from '@contexts'
import { swrFetcher } from '@lib'
import { formatLocalDate, type Order } from '@repo/shared'

type RequestsResponse = {
  data: Order[]
}

export const useFilteredOrders = () => {
  const { user } = useAuth()
  const identity = user ? `${user.role.name}:${user.id}` : ''

  const [dateFrom, setDateFrom] = useState<Date | null>(null)
  const [dateTo, setDateTo] = useState<Date | null>(null)

  const params = new URLSearchParams({})

  if (dateFrom) {
    params.set('dateFrom', formatLocalDate(dateFrom))
  }

  if (dateTo) {
    params.set('dateTo', formatLocalDate(dateTo))
  }

  const { data, isLoading, isValidating, error, mutate } =
    useSWR<RequestsResponse>(
      identity
        ? ([`/requests?${params.toString()}`, identity] as const)
        : null,
      ([url]) => swrFetcher<RequestsResponse>(url),
      {
        revalidateOnFocus: true,
        revalidateOnReconnect: true,
        keepPreviousData: false,
        dedupingInterval: 2_000,
      },
    )

  useWSEvent('order.status_changed', () => {
    if (identity) void mutate()
  })

  useWSEvent('order.sap_synced', () => {
    if (identity) void mutate()
  })

  return {
    rows: data?.data ?? [],
    loading: Boolean(identity) && isLoading,
    isFetching: isValidating,
    error: error ? 'Gagal memuat permintaan.' : '',
    dateFrom,
    dateTo,
    setDateFrom,
    setDateTo,
    mutate,
  }
}