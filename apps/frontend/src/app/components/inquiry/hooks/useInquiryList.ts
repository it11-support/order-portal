import { useEffect, useMemo, useState } from 'react'
import useSWRInfinite from 'swr/infinite'
import { swrFetcher } from '@lib'
import { useIntersectionObserver } from '@hooks'

import type {
  Inquiry,
  InquiryStatus,
  InquiryListResponse,
} from '@repo/shared'

import { DEFAULT_LIMIT } from '@repo/shared'
import { INQUIRY_UPDATED_EVENT } from './inquiryEvents'

export const useInquiryList = () => {
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')

  const [status, setStatus] = useState<InquiryStatus | ''>('')
  const [customerId, setCustomerId] = useState('')
  const [salesPersonId, setSalesPersonId] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  const limit = DEFAULT_LIMIT

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search.trim())
    }, 300)

    return () => clearTimeout(t)
  }, [search])

  const getKey = (
    pageIndex: number,
    previousPageData: InquiryListResponse | null,
  ) => {
    if (
      previousPageData &&
      (
        previousPageData.data.length === 0 ||
        previousPageData.meta.current_page >=
        previousPageData.meta.total_pages
      )
    ) {
      return null
    }

    const params = new URLSearchParams({
      page: String(pageIndex + 1),
      pageSize: String(limit),
      search: debouncedSearch,
    })

    if (status) params.set('status', status)
    if (customerId) params.set('customerId', customerId)
    if (salesPersonId) params.set('salesPersonId', salesPersonId)
    if (dateFrom) params.set('dateFrom', dateFrom)
    if (dateTo) params.set('dateTo', dateTo)

    return `/inquiries?${params.toString()}`
  }

  const {
    data: pages,
    error,
    setSize,
    isLoading,
    isValidating,
    mutate,
  } = useSWRInfinite<InquiryListResponse>(
    getKey,
    swrFetcher,
    {
      revalidateFirstPage: true,
      revalidateOnFocus: true,
      revalidateOnReconnect: true,
      revalidateIfStale: true,
      persistSize: false,
    },
  )

  useEffect(() => {
    const handleInquiryUpdated = () => {
      void mutate()
    }

    window.addEventListener(
      INQUIRY_UPDATED_EVENT,
      handleInquiryUpdated,
    )

    return () => {
      window.removeEventListener(
        INQUIRY_UPDATED_EVENT,
        handleInquiryUpdated,
      )
    }
  }, [mutate])

  const inquiries = useMemo(() => {
    const unique = new Map<string, Inquiry>()

    for (const page of pages ?? []) {
      for (const inquiry of page.data) {
        if (!unique.has(inquiry.id)) {
          unique.set(inquiry.id, inquiry)
        }
      }
    }

    return Array.from(unique.values())
  }, [pages])

  const totalRecords = pages?.[0]?.meta.total_records ?? 0

  const lastPage = pages?.[pages.length - 1]

  const isEmpty = pages?.[0]?.data.length === 0

  const isReachingEnd =
    isEmpty ||
    (
      lastPage
        ? lastPage.meta.current_page >=
        lastPage.meta.total_pages
        : false
    )

  const isFetching = isLoading || isValidating

  const observerTargetRef = useIntersectionObserver({
    enabled:
      Boolean(pages) &&
      !error &&
      !isReachingEnd &&
      !isFetching,

    onIntersect: () => {
      if (isFetching || isReachingEnd || error) return

      void setSize((prev) => prev + 1)
    },

    rootMargin: '0px 0px 200px 0px',
    threshold: 0,
  })

  const handleClearSearch = () => setSearch('')

  const handleResetFilters = () => {
    setSearch('')
    setDebouncedSearch('')
    setStatus('')
    setCustomerId('')
    setSalesPersonId('')
    setDateFrom('')
    setDateTo('')
  }

  return {
    inquiries,
    totalRecords,

    search,
    setSearch,
    handleClearSearch,

    status,
    setStatus,

    customerId,
    setCustomerId,

    salesPersonId,
    setSalesPersonId,

    dateFrom,
    setDateFrom,

    dateTo,
    setDateTo,

    handleResetFilters,

    error,
    isLoading,
    isValidating,
    isFetching,
    isEmpty,
    isReachingEnd,

    observerTargetRef,

    refresh: mutate,
  }
}