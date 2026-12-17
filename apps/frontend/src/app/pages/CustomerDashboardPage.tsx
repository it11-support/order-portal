import { Shell } from '@layouts'
import CustomerWelcome from '@components/customer-dashbord/CustomerWelcome'
import CustomerAlerts from '@components/customer-dashbord/CustomerAlerts'
import DashboardStats from '@components/customer-dashbord/DashboardStats'
import DashboardQuickActions from '@components/customer-dashbord/DashboardQuickActions'
import CustomerAccountSummary from '@components/customer-dashbord/CustomerAccountSummary'
import { useCustomerDashboard } from '@components/customer-dashbord/hooks/useCustomerDashboard'

const CustomerDashboard = () => {
  const { currentUser, alerts, quickActions, stats } = useCustomerDashboard()

  return (
    <Shell title="Dashboard" showBack={false}>
      <div className="space-y-6">
        <CustomerWelcome currentUser={currentUser} />
        <CustomerAccountSummary currentUser={currentUser} />
        <CustomerAlerts alerts={alerts} />

        <DashboardStats stats={stats} />
        <DashboardQuickActions actions={quickActions} />
      </div>
    </Shell>
  )
}

export default CustomerDashboard
