import useSWRMutation from 'swr/mutation'
import { isAxiosError } from 'axios'

import { api } from '@lib'
import type {
  ReorderData,
  ReorderResponse,
} from '@repo/shared'

const fetchReorder = async (
  endpoint: string,
): Promise<ReorderData> => {
  const response =
    await api.get<ReorderResponse>(endpoint)

  return response.data.data
}

export const useReorder = (orderId?: string) => {
  const key = orderId
    ? `/requests/${encodeURIComponent(orderId)}/reorder`
    : null

  const {
    data,
    error,
    trigger,
    isMutating,
    reset,
  } = useSWRMutation(
    key,
    fetchReorder,
    {
      throwOnError: false,
    },
  )

  const loadReorder = async () => {
    if (!orderId || isMutating) return

    return trigger()
  }

  const errorMessage = error
    ? isAxiosError<{ message?: string }>(error)
      ? error.response?.data?.message ||
      'Gagal memuat pesanan ulang.'
      : 'Gagal memuat pesanan ulang.'
    : null

  return {
    data,
    items: data?.items ?? [],
    unavailableItems: data?.unavailableItems ?? [],
    isLoading: isMutating,
    error: errorMessage,
    loadReorder,
    reset,
  }
}