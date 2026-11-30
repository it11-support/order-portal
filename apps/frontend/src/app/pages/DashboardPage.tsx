import { Users, UserCheck, UserX, LockIcon } from 'lucide-react'
import { Loader } from '@components'
import { Shell } from '@layouts'
import { useAuth } from '@contexts'
import { swrFetcher } from '@lib'
import useSWR from 'swr'

type CustomerStatsResponse = {
  data: {
    total: number
    active: number
    inactive: number
    withLogin: number
  }
}

const DashboardPage = () => {
  const { user: currentUser, isAdmin } = useAuth()

  const {
    data: customerData,
    isLoading,
    error,
  } = useSWR<CustomerStatsResponse>('/customers/stats', swrFetcher, {
    revalidateOnFocus: false,
  })

  const { total = 0, active = 0, inactive = 0, withLogin = 0 } = customerData?.data ?? {}

  const stats = [
    {
      label: 'Total Customer',
      value: total,
      icon: Users,
    },
    {
      label: 'Customer Dengan Login Aktif',
      value: withLogin,
      icon: LockIcon,
    },
    {
      label: 'Aktif',
      value: active,
      icon: UserCheck,
    },
    {
      label: 'Non-Aktif',
      value: inactive,
      icon: UserX,
    },
  ]

  return (
    <Shell title="Dashboard" showBack={false}>
      <div className="space-y-6">
        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error.message}
          </p>
        )}

        <div className="bg-primary text-white rounded-2xl p-5 lg:p-7 relative overflow-hidden">
          <div className="absolute right-6 top-1/2 -translate-y-1/2 text-7xl opacity-10 select-none pointer-events-none">
            <Users size={64} />
          </div>

          <p className="text-white/60 text-xs font-semibold uppercase tracking-wider">
            Selamat datang
          </p>

          <p className="font-bold text-xl lg:text-2xl mt-0.5">{currentUser?.name ?? '-'}</p>

          <p className="text-white/60 text-sm mt-1">
            {isAdmin ? 'Semua pelanggan' : 'Pelanggan di bawah tanggung jawab Anda'}
          </p>
        </div>

        {isLoading ? (
          <Loader label="Memuat dashboard..." className="py-20" />
        ) : (
          <>
            <h3 className="text-lg font-bold text-foreground mb-2">Customer</h3>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {stats.map((s) => (
                <div
                  key={s.label}
                  className="bg-white rounded-xl border border-border p-4 text-center"
                >
                  <div className="w-10 h-10 bg-secondary rounded-lg flex items-center justify-center mx-auto mb-2">
                    <s.icon size={20} className="text-muted-foreground" />
                  </div>

                  <p className="text-xs text-muted-foreground font-semibold">{s.label}</p>

                  <p className="text-2xl font-bold text-foreground mt-0.5">{s.value}</p>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </Shell>
  )
}

export default DashboardPage
