import { prisma } from '@/utils'
import type { SapInvoiceItem } from '@repo/shared'

export const getInvoiceDetails = async (
  requestId: string,
): Promise<SapInvoiceItem[]> => {
  return prisma.$queryRaw<SapInvoiceItem[]>`
    SELECT
      si.doc_entry AS "docEntry",
      si.doc_num AS "docNum",
      si.line_num AS "lineNum",
      si.item_code AS "itemCode",
      si.description AS "itemName",
      si.quantity::float8 AS "qty",
      si.unit_msr AS "unit",
      si.price_bef_disc::float8 AS "price",
      si.price_after_disc::float8 AS "netPrice",
      si.price_after_vat::float8 AS "priceAfterVat",
      si.vat_group AS "vatGroup",
      si.vat_rate::float8 AS "vatRate",
      si.vat_amount::float8 AS "vatAmount",
      si.disc_line::float8 AS "discountApplied",
      si.line_total::float8 AS "lineTotal"
    FROM portal_requests pr
    INNER JOIN customers c
      ON c.id = pr.customer_id
    CROSS JOIN LATERAL jsonb_array_elements(
      pr.invoices
    ) AS inv
    INNER JOIN sales_invoices si
      ON si.doc_entry = (inv->>'docEntry')::integer
      AND si.doc_num = (inv->>'docNum')::integer
      AND si.card_code = c.card_code
      AND si.canceled = 'N'
    WHERE pr.id = ${requestId}
    ORDER BY si.doc_entry, si.line_num
  `
}