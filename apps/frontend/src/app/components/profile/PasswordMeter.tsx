const getPasswordStrength = (password: string): number => {
  if (!password) return 0

  const uniqueChars = new Set(password).size

  if (password.length < 8 || uniqueChars < 4) return 1
  if (password.length >= 16 && uniqueChars >= 8) return 4
  if (password.length >= 12 && uniqueChars >= 6) return 3

  return 2
}

const STRENGTH_CONFIG = [
  { label: '', color: 'bg-secondary', text: '' },
  { label: 'Lemah', color: 'bg-red-500', text: 'text-red-600' },
  { label: 'Cukup', color: 'bg-amber-500', text: 'text-amber-600' },
  { label: 'Baik', color: 'bg-lime-500', text: 'text-lime-600' },
  { label: 'Kuat', color: 'bg-emerald-500', text: 'text-emerald-600' },
]

const PasswordMeter = ({ password }: { password: string }) => {
  const strength = getPasswordStrength(password)
  const config = STRENGTH_CONFIG[strength]

  return (
    <div className="space-y-1.5">
      <div className="grid grid-cols-4 gap-1">
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className={`h-1 rounded-full transition-colors ${
              index < strength ? config.color : 'bg-secondary'
            }`}
          />
        ))}
      </div>

      {password && (
        <div className="flex justify-end">
          <span className={`text-xs font-medium ${config.text}`}>{config.label}</span>
        </div>
      )}
    </div>
  )
}

export default PasswordMeter
