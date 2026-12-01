import type { User } from '@repo/shared'
import { useState, type ReactNode } from 'react'
import useSWR, { useSWRConfig } from 'swr'
import { api, swrFetcher } from '@lib'
import { AuthContext, type AuthContextType } from './authHook'

const AuthProvider = ({ children }: { children: ReactNode }) => {
  const { mutate } = useSWRConfig()

  const [token, setToken] = useState<string | null>(() => localStorage.getItem('token'))

  const [loginError, setLoginError] = useState<AuthContextType['loginError']>({})

  const { data: user, isLoading } = useSWR<User>(
    token ? (['/me', token] as const) : null,
    ([url]) => swrFetcher<User>(url),
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      shouldRetryOnError: false,
      keepPreviousData: false,
    },
  )

  const login = async (username: string, password: string) => {
    try {
      setLoginError({})

      const response = await api.post<{
        token: string
        user: User
      }>('/auth/login', {
        username,
        password,
      })

      const { token: newToken, user: loggedInUser } = response.data

      // Bersihkan seluruh cache sesi sebelumnya.
      await mutate(() => true, undefined, {
        revalidate: false,
      })

      // Isi cache menggunakan key token yang baru.
      await mutate(['/me', newToken], loggedInUser, {
        revalidate: false,
      })

      localStorage.setItem('token', newToken)
      setToken(newToken)
    } catch (err: unknown) {
      const error = err as {
        response?: {
          data?: {
            errors?: AuthContextType['loginError']
          }
        }
      }

      setLoginError(error.response?.data?.errors ?? {})
      throw err
    }
  }

  const logout = () => {
    localStorage.removeItem('token')
    setToken(null)
    setLoginError({})

    // Bersihkan seluruh data SWR.
    void mutate(() => true, undefined, {
      revalidate: false,
    })
  }

  const currentUser = token ? (user ?? null) : null

  const isAdmin = currentUser?.role?.name === 'admin'
  const isSalesAdmin = currentUser?.role?.name === 'sales_admin'
  const isCustomer = currentUser?.role?.name === 'customer'

  return (
    <AuthContext.Provider
      value={{
        user: currentUser,
        accessToken: token,
        login,
        logout,
        loading: Boolean(token && isLoading),
        loginError,
        setLoginError,
        isAdmin,
        isSalesAdmin,
        isCustomer,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export default AuthProvider
