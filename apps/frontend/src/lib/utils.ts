import { formatDisplayDateTime } from "@repo/shared";

export const fmtDate = (value: Date | string): string =>
  formatDisplayDateTime(value) ?? '-'