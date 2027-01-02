import { useEffect } from 'react'
import useSWR from 'swr'
import { swrFetcher } from '@lib'
import type { Inquiry } from '@repo/shared'

import {
  INQUIRY_UPDATED_EVENT,
  type InquiryUpdatedDetail,
} from './inquiryEvents'

export const useInquiryDetail = (id?: string) => {
  const key = id
    ? `/inquiries/${encodeURIComponent(id)}`
    : null

  const {
    data,
    error,
    isLoading,
    isValidating,
    mutate,
  } = useSWR<{ data: Inquiry }>(
    key,
    swrFetcher,
    {
      revalidateOnFocus: true,
      revalidateOnReconnect: true,
      revalidateIfStale: true,
    },
  )

  useEffect(() => {
    if (!id) return

    const handleInquiryUpdated = (event: Event) => {
      const { detail } =
        event as CustomEvent<InquiryUpdatedDetail>

      if (!detail?.inquiryId || detail.inquiryId === id) {
        void mutate()
      }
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
  }, [id, mutate])

  return {
    inquiry: data?.data ?? null,
    error,
    isLoading,
    isValidating,
    isFetching: isLoading || isValidating,
    refresh: mutate,
  }
}