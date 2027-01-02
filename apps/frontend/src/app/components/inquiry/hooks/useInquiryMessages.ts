import { useEffect } from 'react'
import useSWR from 'swr'
import useSWRMutation from 'swr/mutation'

import { api, swrFetcher } from '@lib'

import type {
  InquiryMessage,
  InquiryMessagesResponse,
  CreateInquiryMessageInput,
  InquiryUpdatedDetail,
} from '@repo/shared'
import { INQUIRY_UPDATED_EVENT } from '../constants'
import { emitInquiryUpdated } from './inquiryEvents'

export const useInquiryMessages = (
  inquiryId?: string,
) => {
  const key = inquiryId
    ? `/inquiries/${encodeURIComponent(inquiryId)}/messages`
    : null

  const {
    data,
    error,
    isLoading,
    isValidating,
    mutate,
  } = useSWR<InquiryMessagesResponse>(
    key,
    swrFetcher,
    {
      revalidateOnFocus: true,
      revalidateOnReconnect: true,
      revalidateIfStale: true,
    },
  )

  const {
    trigger,
    isMutating: isSending,
    error: sendError,
    reset: resetSendError,
  } = useSWRMutation(
    key,
    async (
      url: string,
      { arg }: { arg: CreateInquiryMessageInput },
    ): Promise<InquiryMessage> => {
      const response = await api.post<{
        message: string
        data: InquiryMessage
      }>(url, arg)

      return response.data.data
    },
    {
      populateCache: false,
      revalidate: false,
    },
  )

  useEffect(() => {
    if (!inquiryId) return

    const handleInquiryUpdated = (event: Event) => {
      const { detail } =
        event as CustomEvent<InquiryUpdatedDetail>

      if (
        !detail?.inquiryId ||
        detail.inquiryId === inquiryId
      ) {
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
  }, [inquiryId, mutate])

  const sendMessage = async (
    input: CreateInquiryMessageInput,
  ): Promise<InquiryMessage> => {
    if (!inquiryId) {
      throw new Error('ID inquiry tidak valid')
    }

    const message = input.message.trim()

    if (!message || message.length > 2000) {
      throw new Error(
        'Pesan harus berisi 1–2000 karakter',
      )
    }

    const result = await trigger({
      message,
      items: input.items ?? [],
    })

    // Langsung tampilkan pesan tanpa menunggu WebSocket
    await mutate(
      (current) => {
        const messages = current?.data ?? []

        if (
          messages.some(
            (item) => item.id === result.id,
          )
        ) {
          return current
        }

        return {
          data: [...messages, result],
        }
      },
      {
        revalidate: false,
      },
    )

    // Sinkronisasi list dan detail inquiry
    emitInquiryUpdated(inquiryId)

    return result
  }

  const messages = data?.data ?? []

  return {
    messages,
    totalMessages: messages.length,

    sendMessage,
    isSending,
    sendError,
    resetSendError,

    error,
    isLoading,
    isValidating,
    isFetching: isLoading || isValidating,
    isEmpty: Boolean(data) && messages.length === 0,

    refresh: mutate,
  }
}