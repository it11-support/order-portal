import { useCustomerList } from "./hooks"

export type CustomerCardViewProps = {
  customerList: ReturnType<typeof useCustomerList>
}

export type CustomerListHeaderProps = {
  customerList: ReturnType<typeof useCustomerList>
}

export type CustomerTableProps = {
  customerList: ReturnType<typeof useCustomerList>
}

export type CustomerCredentialsProps = {
  username: string
  password?: string | null
}
