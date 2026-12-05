import { useState } from 'react'
import useSWR from 'swr'
import { useAuth, useWSEvent } from '@contexts'
import { swrFetcher } from '@lib'
import type { Order, RequestKind } from '@repo/shared'

type RequestsResponse = {
  data: Order[]
}

const formatDate = (date: Date) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

export const useFilteredOrders = (kind: RequestKind) => {
  const { user } = useAuth()
  const identity = user ? `${user.role.name}:${user.id}` : ''

  const [dateFrom, setDateFrom] = useState<Date | null>(null)
  const [dateTo, setDateTo] = useState<Date | null>(null)

  const params = new URLSearchParams({ kind })

  if (dateFrom) {
    params.set('dateFrom', formatDate(dateFrom))
  }

  if (dateTo) {
    params.set('dateTo', formatDate(dateTo))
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