import { Decimal } from '@/generated/prisma/internal/prismaNamespace'
import { prisma, round6, toNumber } from '@/utils'
import { resolveInvoicePrices } from './invoice'
import { productNames } from './product'
import type { InvoicePriceRow, PriceableCustomer, PriceMovement } from './types'

export const priceableCustomer = async (
  customerId: bigint | string,
): Promise<PriceableCustomer | null> => {
  const row = await prisma.customers.findUnique({
    where: { id: BigInt(String(customerId)) },
    select: { id: true, CardCode: true, priceListNum: true, discountLevel: true },
  })
  if (!row) return null
  return {
    id: BigInt(String(row.id)),
    CardCode: row.CardCode,
    priceListNum: row.priceListNum,
    discountLevel: row.discountLevel,
  }
}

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
  lastInvoiceDate: Date | null
}

const removeStaleCustomerPrices = async (
  customerId: bigint,
  existing: CachedPriceRow[],
  invoice: InvoicePriceMap,
): Promise<Map<string, PreviousCustomerPrice>> => {
  const stale = existing
    .filter((row) => !invoice.has(row.itemCode))
    .map((row) => row.itemCode)

  if (stale.length) {
    await prisma.customerItemPrice.deleteMany({
      where: {
        customerId,
        itemCode: { in: stale },
      },
    })
  }

  return new Map(
    existing
      .filter((row) => invoice.has(row.itemCode))
      .map((row) => [
        row.itemCode,
        {
          price: toNumber(row.lastInvoicePrice ?? row.price),
          lastInvoiceDate: row.lastInvoiceDate,
        },
      ] as const),
  )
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
): Promise<PriceMovement | null> => {
  const value = round6(row.unitPrice)
  const cached = previous.get(itemCode)
  const oldPrice = cached?.price ?? null

  const priceChanged = oldPrice !== value

  const dateChanged =
    (cached?.lastInvoiceDate?.getTime() ?? null) !==
    (row.doc_date?.getTime() ?? null)

  // Skip jika harga dan tanggal invoice tidak berubah.
  if (cached && !priceChanged && !dateChanged) {
    return null
  }

  await saveCustomerInvoicePrice(
    customerId,
    itemCode,
    row,
    value,
    now,
  )

  // Produk baru atau hanya perubahan tanggal invoice.
  if (oldPrice === null || !priceChanged) {
    return null
  }

  return recordCustomerPriceMovement(
    customerId,
    itemCode,
    row,
    oldPrice,
    value,
    names.get(itemCode),
  )
}

export const refreshCustomerPrices = async (
  customer: {
    id: bigint
    CardCode: string | null
  },
  itemCodes: string[],
): Promise<PriceMovement[]> => {
  if (!customer.CardCode || !itemCodes.length) {
    return []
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

  const previous = await removeStaleCustomerPrices(
    customer.id,
    existing,
    invoice,
  )

  if (!invoice.size) return []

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
    const movement = await refreshOneCustomerPrice(
      customer.id,
      itemCode,
      row,
      previous,
      names,
      now,
    )

    if (movement) {
      movements.push(movement)
    }
  }

  return movements
}

const invoiceRef = (row: InvoicePriceRow) =>
  row.doc_entry === null ? null : `INV ${row.doc_entry}/${row.line_num ?? 0}`
