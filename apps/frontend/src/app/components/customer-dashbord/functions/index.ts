import { User } from "@repo/shared";

export const getRows = (currentUser: User | null) => {
  const customer = currentUser?.customer
  return [
    {
      label: 'Nama',
      value: customer?.CardName ?? currentUser?.name,
    },
    {
      label: 'Kode Pelanggan',
      value: customer?.CardCode ?? '-',
    },
    {
      label: 'Kota',
      value: customer?.City ?? '-',
    },
    {
      label: 'Payment Term',
      value: customer?.PaymentTerm ?? '-',
    },
  ]
}