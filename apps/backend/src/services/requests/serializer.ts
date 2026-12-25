import { isRecord } from '@/utils'
import type { Actor } from './access'
import { RequestRow, RequestViews, SapView, SapViewData } from './types'
import { canReorder } from '@/controllers/requests/reorder'

export const sapView = (row: RequestRow, views?: RequestViews): SapView | null => {
  if (row.sapDocEntry === null) return null

  const view: SapViewData = views?.get(row.id) ?? {
    companyId: row.sapCompanyId,
    docEntry: row.sapDocEntry,
    docNum: row.sapDocNum,
    docStatus:
      row.sapDocStatus?.trim() === 'C'
        ? 'closed'
        : row.sapDocStatus?.trim() === 'O'
          ? 'open'
          : 'unknown',
    canceled: row.sapCanceled?.trim() === 'Y',
    syncedAt: row.sapSyncedAt?.toISOString() ?? null,
  }

  const status: SapView['status'] = view.canceled ? 'canceled' : view.docStatus

  return {
    ...view,
    status,
  }
}

export const serialize = (
  row: RequestRow,
  views?: RequestViews,
  viewer?: Actor | null,
) => {
  const forCustomer = viewer?.role === 'customer'
  const sap = sapView(row, views)

  return {
    id: row.id,
    kind: row.kind,
    userId: String(row.customerId),
    userName: row.customer.CntctPrsn || row.customer.CardName,
    company: row.customer.CardName,
    cardCode: row.customer.CardCode,
    phone: row.customer.Cellular || row.customer.Phone1,
    salesName: row.customer.SalesName,
    items: row.items,
    status: row.status,
    source: row.source ?? 'customer',
    createdByName: row.createdBy?.name ?? null,
    priceBasis: row.priceBasis ?? null,
    convertedOrderId: row.convertedOrderId ?? null,
    sap,
    canReorder:
      forCustomer &&
      canReorder({
        status: row.status,
        sap,
      }),
    invoices: Array.isArray(row.invoices) ? row.invoices : [],
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    notes: row.notes,
    ...(forCustomer
      ? {}
      : { salesNotes: row.salesNotes ?? null }),
  }
}

const summarizeItems = (items: unknown) => {
  if (!Array.isArray(items)) return []

  return items.filter(isRecord).map((item) => {
    const product = isRecord(item.product) ? item.product : {}

    return {
      qty: item.qty ?? 0,
      product: {
        itemCode: product.itemCode,
        itemName: product.itemName,
        salesUnit: product.salesUnit,
      },
    }
  })
}

export const serializeList = (
  row: RequestRow,
  views?: RequestViews,
  viewer?: Actor | null,
) => {
  const data = serialize(row, views, viewer)

  return {
    ...data,
    items:
      row.status === 'draft'
        ? row.items
        : summarizeItems(row.items),
  }
}