import { useSWRConfig } from 'swr'
import useSWRMutation from 'swr/mutation'
import { api } from '@lib'

import type {
  Inquiry,
  CreateInquiryInput,
  RespondInquiryInput,
} from '@repo/shared'
import { emitInquiryUpdated } from './inquiryEvents'

type InquiryMutationResponse = {
  message: string
  data: Inquiry
}

type RespondArgs = {
  id: string
  payload: RespondInquiryInput
}

export const useInquiryActions = () => {
  const { mutate } = useSWRConfig()

  const syncCache = async (inquiry: Inquiry) => {
    await mutate(
      `/inquiries/${encodeURIComponent(inquiry.id)}`,
      { data: inquiry },
      { revalidate: false },
    )

    emitInquiryUpdated(inquiry.id)
  }

  const create = useSWRMutation(
    '/inquiries/create',
    async (
      _key,
      { arg }: { arg: CreateInquiryInput },
    ) => {
      const res = await api.post<InquiryMutationResponse>(
        '/inquiries',
        arg,
      )

      return res.data.data
    },
    {
      onSuccess: syncCache,
    },
  )

  const respond = useSWRMutation(
    '/inquiries/respond',
    async (
      _key,
      { arg }: { arg: RespondArgs },
    ) => {
      const res = await api.patch<InquiryMutationResponse>(
        `/inquiries/${encodeURIComponent(arg.id)}/respond`,
        arg.payload,
      )

      return res.data.data
    },
    {
      onSuccess: syncCache,
    },
  )

  const close = useSWRMutation(
    '/inquiries/close',
    async (
      _key,
      { arg }: { arg: string },
    ) => {
      const res = await api.patch<InquiryMutationResponse>(
        `/inquiries/${encodeURIComponent(arg)}/close`,
      )

      return res.data.data
    },
    {
      onSuccess: syncCache,
    },
  )

  const cancel = useSWRMutation(
    '/inquiries/cancel',
    async (
      _key,
      { arg }: { arg: string },
    ) => {
      const res = await api.patch<InquiryMutationResponse>(
        `/inquiries/${encodeURIComponent(arg)}/cancel`,
      )

      return res.data.data
    },
    {
      onSuccess: syncCache,
    },
  )

  return {
    createInquiry: (payload: CreateInquiryInput) =>
      create.trigger(payload),

    respondInquiry: (
      id: string,
      payload: RespondInquiryInput,
    ) =>
      respond.trigger({ id, payload }),

    closeInquiry: (id: string) =>
      close.trigger(id),

    cancelInquiry: (id: string) =>
      cancel.trigger(id),

    isCreating: create.isMutating,
    isResponding: respond.isMutating,
    isClosing: close.isMutating,
    isCancelling: cancel.isMutating,

    isMutating:
      create.isMutating ||
      respond.isMutating ||
      close.isMutating ||
      cancel.isMutating,

    error:
      create.error ??
      respond.error ??
      close.error ??
      cancel.error ??
      null,
  }
}