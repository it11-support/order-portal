import { useState } from 'react'
import useSWR from 'swr'
import { toast } from 'sonner'
import { isAxiosError } from 'axios'
import { api, swrFetcher } from '@lib'
import { useAuth } from '@contexts'
import { SessionsResponse } from './session-utils'

export const useProfile = () => {
  const { accessToken, clearSession } = useAuth()
  const [busy, setBusy] = useState<string | null>(null)

  const {
    data: sessionsData,
    isLoading: sessionsLoading,
    error: sessionsError,
    mutate: refreshSessions,
  } = useSWR<SessionsResponse>(
    accessToken ? (['/auth/sessions', accessToken] as const) : null,
    ([url]) => swrFetcher<SessionsResponse>(url),
  )

  const {
    data: historyData,
    isLoading: historyLoading,
    error: historyError,
    mutate: refreshHistory,
  } = useSWR<SessionsResponse>(
    accessToken ? (['/auth/login-history', accessToken] as const) : null,
    ([url]) => swrFetcher<SessionsResponse>(url),
  )

  const revokeSession = async (id: string) => {
    if (busy) return

    if (!window.confirm('Cabut sesi perangkat ini?')) return

    setBusy(id)

    try {
      const response = await api.delete<{
        isCurrent: boolean
      }>(`/auth/sessions/${id}`)

      toast.success('Sesi berhasil dicabut.')

      if (response.data.isCurrent) {
        clearSession()
        return
      }

      await Promise.allSettled([refreshSessions(), refreshHistory()])
    } catch (error) {
      toast.error(
        isAxiosError<{ message?: string }>(error)
          ? error.response?.data?.message || 'Gagal mencabut sesi.'
          : 'Gagal mencabut sesi.',
      )
    } finally {
      setBusy(null)
    }
  }

  const logoutAll = async () => {
    if (busy) return

    if (!window.confirm('Keluar dari semua perangkat, termasuk perangkat ini?')) {
      return
    }

    setBusy('all')

    try {
      await api.post('/auth/logout-all')

      toast.success('Berhasil keluar dari semua perangkat.')
      clearSession()
    } catch {
      toast.error('Gagal keluar dari semua perangkat.')
    } finally {
      setBusy(null)
    }
  }

  return {
    sessions: sessionsData?.data ?? [],
    sessionsLoading,
    sessionsError,

    history: historyData?.data ?? [],
    historyLoading,
    historyError,

    busy,
    refreshSessions,
    refreshHistory,
    revokeSession,
    logoutAll,
  }
}

export type ProfileData = ReturnType<typeof useProfile>
