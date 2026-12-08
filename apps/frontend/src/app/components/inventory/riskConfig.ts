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