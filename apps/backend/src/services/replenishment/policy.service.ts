import { prisma } from '@/utils'

export type ProcurementMethod =
  | 'PURCHASE'
  | 'PRODUCTION'
  | 'REVIEW_REQUIRED'

export type PlanningPolicy = {
  leadTimeDays?: number
  safetyDays?: number
  reviewDays?: number
  minOrderQty?: number
  orderMultiple?: number
}

export type ReplenishmentItem = {
  itemCode: string
  preferredVendor?: string | null
  procurementMethod?: ProcurementMethod
}

export type ResolvedPolicies = {
  policies: Record<string, PlanningPolicy>
  procurementOverrides: Record<string, ProcurementMethod>
  excludedProductionDocEntries: number[]
}

const WAREHOUSE_CODE = '01'

const PROCUREMENT_METHODS = new Set<string>([
  'PURCHASE',
  'PRODUCTION',
  'REVIEW_REQUIRED',
])

const isProcurementMethod = (
  value: unknown,
): value is ProcurementMethod => {
  return (
    typeof value === 'string' &&
    PROCUREMENT_METHODS.has(value)
  )
}

// ==================================================
// ITEM POLICIES
// ==================================================

export const getItemPolicies = async (
  itemCodes: string[],
  warehouseCode = WAREHOUSE_CODE,
) => {
  const codes = [...new Set(itemCodes)]

  if (!codes.length) return []

  return prisma.replenishmentPolicy.findMany({
    where: {
      itemCode: {
        in: codes,
      },
      warehouseCode,
      isActive: true,
    },
  })
}

// ==================================================
// SUPPLIER POLICIES
// ==================================================

export const getSupplierPolicies = async (
  supplierCodes: string[],
  warehouseCode = WAREHOUSE_CODE,
) => {
  const codes = [...new Set(supplierCodes)]

  if (!codes.length) return []

  return prisma.replenishmentSupplierPolicy.findMany({
    where: {
      supplierCode: {
        in: codes,
      },
      warehouseCode,
      isActive: true,
    },
  })
}

// ==================================================
// PRODUCTION EXCLUSIONS
// ==================================================

export const getProductionExclusions = async (
  warehouseCode = WAREHOUSE_CODE,
) => {
  const now = new Date()

  const rows =
    await prisma.replenishmentProductionExclusion.findMany({
      where: {
        warehouseCode,
        isActive: true,

        verifiedBy: {
          not: null,
        },

        verifiedAt: {
          lte: now,
        },

        OR: [
          {
            expiresAt: null,
          },
          {
            expiresAt: {
              gt: now,
            },
          },
        ],
      },

      select: {
        docEntry: true,
      },
    })

  return rows.map((row) => row.docEntry)
}

// ==================================================
// POLICY RESOLUTION
// ==================================================

export const resolveReplenishmentPolicies = async (
  items: ReplenishmentItem[],
  warehouseCode = WAREHOUSE_CODE,
): Promise<ResolvedPolicies> => {
  const itemCodes = [
    ...new Set(
      items.map((item) => item.itemCode),
    ),
  ]

  if (!itemCodes.length) {
    throw new Error('itemCodes cannot be empty')
  }

  const supplierCodes = [
    ...new Set(
      items
        .map((item) => item.preferredVendor)
        .filter(
          (code): code is string => Boolean(code),
        ),
    ),
  ]

  const [
    itemPolicies,
    supplierPolicies,
    excludedProductionDocEntries,
  ] = await Promise.all([
    getItemPolicies(
      itemCodes,
      warehouseCode,
    ),

    getSupplierPolicies(
      supplierCodes,
      warehouseCode,
    ),

    getProductionExclusions(
      warehouseCode,
    ),
  ])

  const itemPolicyMap = new Map(
    itemPolicies.map((policy) => [
      policy.itemCode,
      policy,
    ]),
  )

  const supplierPolicyMap = new Map(
    supplierPolicies.map((policy) => [
      policy.supplierCode,
      policy,
    ]),
  )

  const policies: Record<string, PlanningPolicy> =
    Object.create(null)

  const procurementOverrides: Record<
    string,
    ProcurementMethod
  > = Object.create(null)

  for (const item of items) {
    const itemPolicy = itemPolicyMap.get(
      item.itemCode,
    )

    const override =
      itemPolicy?.procurementOverride

    const procurementMethod =
      isProcurementMethod(override)
        ? override
        : item.procurementMethod

    // Supplier policy hanya berlaku untuk PURCHASE.
    const supplierPolicy =
      procurementMethod === 'PURCHASE' &&
      item.preferredVendor
        ? supplierPolicyMap.get(
            item.preferredVendor,
          )
        : undefined

    const policy: PlanningPolicy = {}

    // Item policy > supplier policy.
    const leadTimeDays =
      itemPolicy?.leadTimeDays ??
      supplierPolicy?.leadTimeDays

    if (leadTimeDays != null) {
      policy.leadTimeDays = leadTimeDays
    }

    const reviewDays =
      itemPolicy?.reviewDays ??
      supplierPolicy?.reviewDays

    if (reviewDays != null) {
      policy.reviewDays = reviewDays
    }

    // Parameter berikut tidak memiliki default.
    if (itemPolicy?.safetyDays != null) {
      policy.safetyDays = Number(
        itemPolicy.safetyDays,
      )
    }

    if (itemPolicy?.minOrderQty != null) {
      policy.minOrderQty = Number(
        itemPolicy.minOrderQty,
      )
    }

    if (itemPolicy?.orderMultiple != null) {
      policy.orderMultiple = Number(
        itemPolicy.orderMultiple,
      )
    }

    // Validate combined protection period.
    if (
      policy.leadTimeDays != null &&
      policy.reviewDays != null &&
      policy.leadTimeDays + policy.reviewDays > 365
    ) {
      throw new Error(
        `Planning period exceeds 365 days: ${item.itemCode}`,
      )
    }

    if (Object.keys(policy).length > 0) {
      policies[item.itemCode] = policy
    }

    if (isProcurementMethod(override)) {
      procurementOverrides[item.itemCode] =
        override
    }
  }

  return {
    policies,
    procurementOverrides,
    excludedProductionDocEntries,
  }
}