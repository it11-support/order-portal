import type { InputJsonValue } from '@prisma/client/runtime/client'

export const toJsonValue = (value: unknown): InputJsonValue =>
  JSON.parse(
    JSON.stringify(value, (_, current: unknown) =>
      typeof current === 'bigint'
        ? current.toString()
        : current,
    ),
  ) as InputJsonValue