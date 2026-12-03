import { Decimal } from '@/generated/prisma/internal/prismaNamespace'
import { prisma, round6, toNumber } from '@/utils'
import { resolveInvoicePrices } from './invoice'
import { productNames } from './product'
import type { InvoicePriceRow, PriceMovement, PriceRefreshResult } from './types'


type InvoicePriceMap = Awaited<ReturnType<typeof resolveInvoicePrices>>
type ResolvedInvoiceRow = InvoicePriceRow & { unitPrice: number }
type CachedPriceRow = {
  itemCode: string
  price: Decimal
  lastInvoicePrice: Decimal | null
  lastInvoiceDate: Date | null
}

type PreviousCustomerPrice = {
  price: number | null
  lastInvoicePrice: number | null
  lastInvoiceDate: Date | null
}

const removeStaleCustomerPrices = async (
  customerId: bigint,
  existing: CachedPriceRow[],
  invoice: InvoicePriceMap,
): Promise<{
  previous: Map<string, PreviousCustomerPrice>
  changed: boolean
}> => {
  const stale: string[] = []
  const previous = new Map<string, PreviousCustomerPrice>()

  for (const row of existing) {
    if (!invoice.has(row.itemCode)) {
      stale.push(row.itemCode)
      continue
    }

    previous.set(row.itemCode, {
      price: toNumber(row.lastInvoicePrice ?? row.price),
      lastInvoicePrice: toNumber(row.lastInvoicePrice),
      lastInvoiceDate: row.lastInvoiceDate,
    })
  }

  if (!stale.length) {
    return { previous, changed: false }
  }

  const result = await prisma.customerItemPrice.deleteMany({
    where: {
      customerId,
      itemCode: { in: stale },
    },
  })

  return {
    previous,
    changed: result.count > 0,
  }
}

const saveCustomerInvoicePrice = async (
  customerId: bigint,
  itemCode: string,
  row: ResolvedInvoiceRow,
  value: number,
  now: Date,
): Promise<void> => {
  await prisma.customerItemPrice.upsert({
    where: {
      customerId_itemCode: {
        customerId,
        itemCode,
      },
    },
    create: {
      customerId,
      itemCode,
      price: new Decimal(value),
      currency: row.currency ?? null,
      discountApplied: new Decimal(0),
      source: 'invoice',
      sourceDoc: invoiceRef(row),
      lastInvoicePrice: new Decimal(value),
      lastInvoiceDate: row.doc_date ?? null,
      lastChangedAt: now,
      lastPurchasedAt: row.doc_date ?? null,
      updatedAt: now,
    },
    update: {
      // Do not overwrite SAP master price or source.
      lastInvoicePrice: new Decimal(value),
      lastInvoiceDate: row.doc_date ?? null,
      lastPurchasedAt: row.doc_date ?? null,
      updatedAt: now,
    },
  })
}

const recordCustomerPriceMovement = async (
  customerId: bigint,
  itemCode: string,
  row: ResolvedInvoiceRow,
  oldPrice: number,
  newPrice: number,
  itemName?: string,
): Promise<PriceMovement> => {
  const changePct = oldPrice === 0 ? 0 : round6(((newPrice - oldPrice) / oldPrice) * 100)
  const direction: PriceMovement['direction'] = changePct > 0 ? 'up' : 'down'

  await prisma.priceChangeLog.create({
    data: {
      customerId,
      itemCode,
      oldPrice: new Decimal(oldPrice),
      newPrice: new Decimal(newPrice),
      changePct: new Decimal(changePct),
      direction,
    },
  })

  return {
    itemCode,
    itemName,
    oldPrice,
    newPrice,
    changePct,
    direction,
    currency: row.currency ?? null,
    sourceDoc: invoiceRef(row),
  }
}

const refreshOneCustomerPrice = async (
  customerId: bigint,
  itemCode: string,
  row: ResolvedInvoiceRow,
  previous: Map<string, PreviousCustomerPrice>,
  names: Map<string, string>,
  now: Date,
): Promise<{
  changed: boolean
  movement: PriceMovement | null
}> => {
  const value = round6(row.unitPrice)
  const cached = previous.get(itemCode)

  const oldPrice = cached?.price ?? null
  const lastInvoicePrice = cached?.lastInvoicePrice ?? null

  const priceChanged = oldPrice !== value
  const invoicePriceChanged = lastInvoicePrice !== value

  const dateChanged =
    (cached?.lastInvoiceDate?.getTime() ?? null) !==
    (row.doc_date?.getTime() ?? null)

  if (cached && !invoicePriceChanged && !dateChanged) {
    return { changed: false, movement: null }
  }

  await saveCustomerInvoicePrice(
    customerId,
    itemCode,
    row,
    value,
    now,
  )

  if (oldPrice === null || !priceChanged) {
    return { changed: true, movement: null }
  }

  const movement = await recordCustomerPriceMovement(
    customerId,
    itemCode,
    row,
    oldPrice,
    value,
    names.get(itemCode),
  )

  return { changed: true, movement }
}

export const refreshCustomerPrices = async (
  customer: {
    id: bigint
    CardCode: string | null
  },
  itemCodes: string[],
): Promise<PriceRefreshResult> => {
  if (!customer.CardCode || !itemCodes.length) {
    return { changed: false, movements: [] }
  }

  const [invoice, existing] = await Promise.all([
    resolveInvoicePrices(customer.CardCode, itemCodes),

    prisma.customerItemPrice.findMany({
      where: {
        customerId: customer.id,
        itemCode: { in: itemCodes },
      },
      select: {
        itemCode: true,
        price: true,
        lastInvoicePrice: true,
        lastInvoiceDate: true,
      },
    }),
  ])

  const staleResult = await removeStaleCustomerPrices(
    customer.id,
    existing,
    invoice,
  )

  const { previous } = staleResult
  let changed = staleResult.changed

  if (!invoice.size) {
    return { changed, movements: [] }
  }

  const changedCodes: string[] = []

  for (const [itemCode, row] of invoice) {
    const oldPrice = previous.get(itemCode)?.price

    if (
      oldPrice != null &&
      oldPrice !== round6(row.unitPrice)
    ) {
      changedCodes.push(itemCode)
    }
  }

  const names = changedCodes.length
    ? await productNames(changedCodes)
    : new Map<string, string>()

  const now = new Date()
  const movements: PriceMovement[] = []

  for (const [itemCode, row] of invoice) {
    const result = await refreshOneCustomerPrice(
      customer.id,
      itemCode,
      row,
      previous,
      names,
      now,
    )

    if (result.changed) {
      changed = true
    }

    if (result.movement) {
      movements.push(result.movement)
    }
  }

  return { changed, movements }
}

const invoiceRef = (row: InvoicePriceRow) =>
  row.doc_entry === null ? null : `INV ${row.doc_entry}/${row.line_num ?? 0}`
