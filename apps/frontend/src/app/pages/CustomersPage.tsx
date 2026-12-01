import { CustomerList } from '@components'
import { Shell } from '@layouts'

const CustomersPage = () => {
  return (
    <Shell title={'Pelanggan'} showBack>
      <CustomerList />
    </Shell>
  )
}

export default CustomersPage
