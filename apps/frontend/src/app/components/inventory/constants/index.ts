
export const RISK_CONFIG = {
  HEALTHY: {
    label: 'Healthy',
    color: '#16a34a',
    text: 'text-green-600',
    bar: 'bg-green-600',
    bg: 'bg-green-50',
  },
  WARNING: {
    label: 'Warning',
    color: '#eab308',
    text: 'text-yellow-600',
    bar: 'bg-yellow-500',
    bg: 'bg-yellow-50',
  },
  CRITICAL: {
    label: 'Critical',
    color: '#f97316',
    text: 'text-orange-600',
    bar: 'bg-orange-500',
    bg: 'bg-orange-50',
  },
  OUT_OF_STOCK: {
    label: 'Out of Stock',
    color: '#dc2626',
    text: 'text-red-600',
    bar: 'bg-red-600',
    bg: 'bg-red-50',
  },
  NO_MOVEMENT: {
    label: 'No Movement',
    color: '#94a3b8',
    text: 'text-slate-500',
    bar: 'bg-slate-400',
    bg: 'bg-slate-50',
  },
} as const

export const SEGMENTS = [
  {
    key: 'healthy',
    ...RISK_CONFIG.HEALTHY,
  },
  {
    key: 'warning',
    ...RISK_CONFIG.WARNING,
  },
  {
    key: 'critical',
    ...RISK_CONFIG.CRITICAL,
  },
  {
    key: 'out_of_stock',
    ...RISK_CONFIG.OUT_OF_STOCK,
  },
  {
    key: 'no_movement',
    ...RISK_CONFIG.NO_MOVEMENT,
  },
] as const


export const INITIAL_LIMIT = 5


export const RISK_BADGES: Record<string, { label: string; className: string }> = {
  OUT_OF_STOCK: {
    label: 'Out of Stock',
    className: 'bg-red-100 text-red-700',
  },
  CRITICAL: {
    label: 'Critical',
    className: 'bg-red-50 text-red-600',
  },
  WARNING: {
    label: 'Warning',
    className: 'bg-amber-50 text-amber-700',
  },
  HEALTHY: {
    label: 'Healthy',
    className: 'bg-emerald-50 text-emerald-700',
  },
  NO_MOVEMENT: {
    label: 'No Movement',
    className: 'bg-slate-100 text-slate-600',
  },
}

export const PROJECTION_DAYS = 7
