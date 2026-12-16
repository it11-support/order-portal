import { useEffect, useMemo, useRef, useState } from 'react'
import useSWRInfinite from 'swr/infinite'
import { api, swrFetcher } from '@lib'
import { useAuth } from '@/app/contexts/authHook'
import { useIntersectionObserver } from '@hooks'
import type { Customer, ApiResponse } from '@repo/shared'
import { DEFAULT_LIMIT } from '@repo/shared'

const getErrorMessage = (error: unknown): string | undefined => {
  if (typeof error !== 'object' || error === null || !('response' in error)) return undefined
  const response = error.response
  if (typeof response !== 'object' || response === null || !('data' in response)) return undefined
  const data = response.data
  if (typeof data !== 'object' || data === null || !('message' in data)) return undefined
  return typeof data.message === 'string' ? data.message : undefined
}

export const useCustomerList = () => {
  const { isAdmin, isSalesAdmin } = useAuth()
  const [busyId, setBusyId] = useState<string | null>(null)
  const [loginError, setLoginError] = useState('')
  const pendingLogin = useRef(false)
  const [search, setSearch] = useState('')
  const limit = DEFAULT_LIMIT
  const [debouncedSearch, setDebouncedSearch] = useState('')

  const canSetCustomerLogin = isAdmin || isSalesAdmin

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search.trim())
    }, 300)

    return () => clearTimeout(t)
  }, [search])

  const getKey = (pageIndex: number, previousPageData: ApiResponse<Customer> | null) => {
    if (previousPageData && previousPageData.data.length < limit) return null

    const params = new URLSearchParams({
      page: String(pageIndex + 1),
      limit: String(limit),
      search: debouncedSearch,
    })

    return `/customers?${params.toString()}`
  }

  const handleClearSearch = () => setSearch('')

  const {
    data: pages,
    setSize,
    isLoading,
    isValidating,
    mutate,
  } = useSWRInfinite<ApiResponse<Customer>>(getKey, swrFetcher, {
    revalidateFirstPage: false,
    revalidateOnFocus: false,
    persistSize: false,
  })

  const customers = useMemo(() => {
    const unique = new Map<string, Customer>()

    for (const page of pages ?? []) {
      for (const customer of [
        ...page.data,
        ...(page.suggestions ?? []),
      ]) {
        const cardCode = customer.CardCode?.trim()

        if (!cardCode) continue

        if (!unique.has(cardCode)) {
          unique.set(cardCode, customer)
        }
      }
    }

    return Array.from(unique.values())
  }, [pages])

  const setLoginEnabled = async (
    customer: Customer,
    enabled: boolean,
  ) => {
    const cardCode = customer.CardCode?.trim()

    if (!canSetCustomerLogin || pendingLogin.current || !cardCode) return

    pendingLogin.current = true
    setBusyId(cardCode)
    setLoginError('')

    try {
      let username: string | null = null
      let password: string | null = null

      const url = `/customers/${encodeURIComponent(cardCode)}/login`

      if (enabled) {
        const res = await api.post(url)

        username = res.data.data.username ?? null
        password = res.data.data.password ?? null
      } else {
        await api.delete(url)
      }

      await mutate(
        (current) =>
          current?.map((page) => {
            const updateCustomer = (row: Customer) =>
              row.CardCode === cardCode
                ? {
                  ...row,
                  hasLogin: enabled,
                  loginUsername: username,
                  loginPassword: password,
                }
                : row

            return {
              ...page,
              data: page.data.map(updateCustomer),
              suggestions: page.suggestions?.map(updateCustomer),
            }
          }),
        { revalidate: false },
      )
    } catch (error: unknown) {
      setLoginError(
        getErrorMessage(error) ?? 'Gagal mengubah login pelanggan.',
      )
    } finally {
      pendingLogin.current = false
      setBusyId(null)
    }
  }

  const handleReset = async (customer: Customer) => {
    const cardCode = customer.CardCode?.trim()

    if (!canSetCustomerLogin || pendingLogin.current || !cardCode) return

    if (!confirm('Reset password pelanggan ini? Password baru akan dibuat.')) return

    pendingLogin.current = true
    setBusyId(cardCode)
    setLoginError('')

    try {
      const res = await api.post(
        `/customers/${encodeURIComponent(cardCode)}/login/reset`,
      )

      const { username, password } = res.data.data

      await mutate(
        (current) =>
          current?.map((page) => {
            const updateCustomer = (row: Customer) =>
              row.CardCode === cardCode
                ? {
                  ...row,
                  loginUsername: username ?? null,
                  loginPassword: password ?? null,
                  hasLogin: true,
                }
                : row

            return {
              ...page,
              data: page.data.map(updateCustomer),
              suggestions: page.suggestions?.map(updateCustomer),
            }
          }),
        { revalidate: false },
      )
    } catch (error: unknown) {
      setLoginError(
        getErrorMessage(error) ?? 'Gagal mereset password pelanggan.',
      )
    } finally {
      pendingLogin.current = false
      setBusyId(null)
    }
  }

  const isEmpty = pages?.[0]?.data?.length === 0
  const isReachingEnd = isEmpty || (pages && pages[pages.length - 1]?.data?.length < limit) || false
  const isFetching = isLoading || isValidating

  const observerTargetRef = useIntersectionObserver({
    enabled: Boolean(pages) && !isReachingEnd && !isFetching,
    onIntersect: () => {
      if (isFetching || isReachingEnd) return
      setSize((prev) => prev + 1)
    },
    rootMargin: '0px 0px 200px 0px',
    threshold: 0,
  })
  return {
    canSetCustomerLogin,
    busyId,
    loginError,
    search,
    setSearch,
    handleClearSearch,
    customers,
    isLoading,
    isValidating,
    isFetching,
    isEmpty,
    isReachingEnd,
    observerTargetRef,
    setLoginEnabled,
    handleReset,
  }
}
