import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import useSWRInfinite from 'swr/infinite'
import { swrFetcher } from '@lib'
import type { OrderStatus } from '@repo/shared'
import type { AdminOrder, OrdersResponse } from '../types'
import { PAGE_SIZE, STATUSES } from '../constants'

export const useAdminOrders = () => {
  const navigate = useNavigate()

  const [statusFilter, setStatusFilter] =
    useState<OrderStatus | 'all'>('all')

  const [dateFrom, setDateFrom] = useState<Date | null>(null)
  const [dateTo, setDateTo] = useState<Date | null>(null)

  const formatDate = (date: Date) => {
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')

    return `${year}-${month}-${day}`
  }

  const getKey = (
    pageIndex: number,
    previousPageData: OrdersResponse | null,
  ) => {
    if (previousPageData && !previousPageData.pagination.hasNextPage) {
      return null
    }

    const params = new URLSearchParams({
      page: String(pageIndex + 1),
      limit: String(PAGE_SIZE),
    })

    if (statusFilter !== 'all') {
      params.set('status', statusFilter)
    }

    if (dateFrom) {
      params.set('dateFrom', formatDate(dateFrom))
    }

    if (dateTo) {
      params.set('dateTo', formatDate(dateTo))
    }

    return `/requests?${params.toString()}`
  }

  const {
    data: pages,
    setSize,
    isLoading,
    isValidating,
    error,
    mutate,
  } = useSWRInfinite<OrdersResponse>(getKey, swrFetcher, {
    revalidateFirstPage: true,
    persistSize: false,
    revalidateOnFocus: true,
    revalidateOnReconnect: true,
    refreshInterval: 30_000,
    refreshWhenHidden: false,
    refreshWhenOffline: false,
    dedupingInterval: 5000,
  })

  const rows = useMemo(
    () => pages?.flatMap((page) => page.data) ?? [],
    [pages],
  )

  const stats = pages?.[0]?.stats ?? {}
  const pagination = pages?.[pages.length - 1]?.pagination

  const isEmpty = pages?.[0]?.data.length === 0

  const isReachingEnd =
    Boolean(isEmpty) ||
    (pages
      ? !pages[pages.length - 1].pagination.hasNextPage
      : false)

  const isFetching = isLoading || isValidating

  const loadMore = () => {
    if (isFetching || isReachingEnd || error) return

    void setSize((prev) => prev + 1)
  }

  const openOrder = (order: AdminOrder) => {
    if (order.status === 'draft') {
      navigate('/admin/sales-order', {
        state: { resumeDraft: order },
      })
      return
    }

    navigate(`/admin/orders/${order.id}`)
  }

  return {
    rows,
    stats,
    pagination,
    statuses: STATUSES,
    statusFilter,
    setStatusFilter,
    isLoading,
    isFetching,
    isEmpty,
    isReachingEnd,
    error,
    mutate,
    loadMore,
    openOrder,
    dateFrom,
    setDateFrom,
    dateTo,
    setDateTo,
  }
}