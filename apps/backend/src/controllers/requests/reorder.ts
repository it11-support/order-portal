type ReorderEligibility = {
  status: string
  sap: {
    status: 'open' | 'closed' | 'unknown' | 'canceled'
  } | null
}

export const canReorder = ({
  status,
  sap,
}: ReorderEligibility): boolean => {
  if (status === 'cancelled') {
    return (
      sap === null ||
      sap.status === 'closed' ||
      sap.status === 'canceled'
    )
  }

  return (
    status === 'invoiced' &&
    sap?.status === 'closed'
  )
}