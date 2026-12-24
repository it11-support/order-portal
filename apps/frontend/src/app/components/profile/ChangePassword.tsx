import { useState, type FormEvent } from 'react'
import { Eye, EyeOff, CheckCircle2, Circle } from 'lucide-react'
import { isAxiosError } from 'axios'
import { toast } from 'sonner'
import { api } from '@lib'
import { useAuth } from '@contexts'
import { Button } from '@/app/components/ui/button'
import { Input } from '@/app/components/ui/input'
import { Label } from '@/app/components/ui/label'

const MIN_PASSWORD_LENGTH = 8
const MAX_PASSWORD_BYTES = 72

type PasswordInputProps = {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  autoComplete: 'current-password' | 'new-password'
  disabled?: boolean
  minLength?: number
  invalid?: boolean
  describedBy?: string
}

const PasswordInput = ({
  id,
  label,
  value,
  onChange,
  autoComplete,
  disabled,
  minLength,
  invalid,
  describedBy,
}: PasswordInputProps) => {
  const [visible, setVisible] = useState(false)

  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>

      <div className="relative">
        <Input
          id={id}
          type={visible ? 'text' : 'password'}
          autoComplete={autoComplete}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          minLength={minLength}
          disabled={disabled}
          required
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          className="pr-10"
        />

        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          disabled={disabled}
          aria-label={
            visible ? `Sembunyikan ${label.toLowerCase()}` : `Tampilkan ${label.toLowerCase()}`
          }
          aria-pressed={visible}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground disabled:opacity-50"
        >
          {visible ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
    </div>
  )
}

type PasswordStrength = 0 | 1 | 2 | 3 | 4

const getPasswordStrength = (password: string): PasswordStrength => {
  if (!password) return 0

  const uniqueChars = new Set(password).size

  if (password.length < MIN_PASSWORD_LENGTH || uniqueChars < 4) {
    return 1
  }

  if (password.length >= 16 && uniqueChars >= 8) {
    return 4
  }

  if (password.length >= 12 && uniqueChars >= 6) {
    return 3
  }

  return 2
}

const STRENGTH_CONFIG = {
  0: {
    label: '',
    color: 'bg-secondary',
    text: '',
  },
  1: {
    label: 'Lemah',
    color: 'bg-red-500',
    text: 'text-red-600',
  },
  2: {
    label: 'Cukup',
    color: 'bg-amber-500',
    text: 'text-amber-600',
  },
  3: {
    label: 'Baik',
    color: 'bg-lime-500',
    text: 'text-lime-600',
  },
  4: {
    label: 'Kuat',
    color: 'bg-emerald-500',
    text: 'text-emerald-600',
  },
} as const

const PasswordMeter = ({ password }: { password: string }) => {
  const strength = getPasswordStrength(password)
  const config = STRENGTH_CONFIG[strength]

  return (
    <div className="space-y-1">
      <div
        role="meter"
        aria-label="Kekuatan password"
        aria-valuemin={0}
        aria-valuemax={4}
        aria-valuenow={strength}
        aria-valuetext={config.label || 'Belum diisi'}
        className="grid grid-cols-4 gap-1"
      >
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

const PasswordRule = ({ valid, label }: { valid: boolean; label: string }) => {
  const Icon = valid ? CheckCircle2 : Circle

  return (
    <div
      className={`flex items-center gap-1.5 text-xs ${
        valid ? 'text-emerald-600' : 'text-muted-foreground'
      }`}
    >
      <Icon size={12} aria-hidden />
      <span>{label}</span>
    </div>
  )
}

const ChangePassword = () => {
  const { clearSession } = useAuth()

  const [isOpen, setIsOpen] = useState(false)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')

  const isValidLength = newPassword.length >= MIN_PASSWORD_LENGTH && Boolean(newPassword.trim())

  const isValidBytes = new TextEncoder().encode(newPassword).length <= MAX_PASSWORD_BYTES

  const isDifferent = currentPassword !== newPassword

  const isMatch = confirmPassword.length > 0 && newPassword === confirmPassword

  const canSubmit =
    Boolean(currentPassword) &&
    isValidLength &&
    isValidBytes &&
    isDifferent &&
    isMatch &&
    !isSubmitting

  const resetForm = () => {
    setCurrentPassword('')
    setNewPassword('')
    setConfirmPassword('')
    setError('')
  }

  const toggleForm = () => {
    if (isSubmitting) return

    if (isOpen) {
      resetForm()
    }

    setIsOpen((prev) => !prev)
  }

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    if (!canSubmit) return

    setError('')
    setIsSubmitting(true)

    try {
      await api.post('/auth/change-password', {
        currentPassword,
        newPassword,
      })

      toast.success('Password berhasil diubah. Silakan login kembali.')

      resetForm()
      setIsOpen(false)
      clearSession()
    } catch (error) {
      setError(
        isAxiosError<{ message?: string }>(error)
          ? error.response?.data?.message || 'Gagal mengubah password.'
          : 'Gagal mengubah password.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="bg-white border border-border rounded-xl p-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold">Password</h2>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isSubmitting}
          aria-expanded={isOpen}
          aria-controls="password-change-form"
          onClick={toggleForm}
        >
          {isOpen ? 'Batal' : 'Ubah Password'}
        </Button>
      </div>

      {isOpen && (
        <form
          id="password-change-form"
          onSubmit={handleSubmit}
          className="mt-4 pt-4 space-y-4 border-t border-border"
        >
          <PasswordInput
            id="current-password"
            label="Password saat ini"
            autoComplete="current-password"
            value={currentPassword}
            onChange={(value) => {
              setCurrentPassword(value)
              setError('')
            }}
            disabled={isSubmitting}
          />

          <div className="space-y-2">
            <PasswordInput
              id="new-password"
              label="Password baru"
              autoComplete="new-password"
              value={newPassword}
              onChange={(value) => {
                setNewPassword(value)
                setError('')
              }}
              minLength={MIN_PASSWORD_LENGTH}
              disabled={isSubmitting}
              invalid={Boolean(newPassword) && (!isValidLength || !isValidBytes || !isDifferent)}
              describedBy="new-password-rules"
            />

            <PasswordMeter password={newPassword} />

            <div id="new-password-rules" className="space-y-1">
              <PasswordRule
                valid={isValidLength}
                label={`Minimal ${MIN_PASSWORD_LENGTH} karakter`}
              />

              {currentPassword && (
                <PasswordRule
                  valid={Boolean(newPassword) && isDifferent}
                  label="Berbeda dari password saat ini"
                />
              )}

              {!isValidBytes && (
                <p className="text-xs text-destructive">
                  Password maksimal {MAX_PASSWORD_BYTES} byte.
                </p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <PasswordInput
              id="confirm-password"
              label="Konfirmasi password baru"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(value) => {
                setConfirmPassword(value)
                setError('')
              }}
              disabled={isSubmitting}
              invalid={Boolean(confirmPassword) && !isMatch}
              describedBy={confirmPassword ? 'confirm-password-message' : undefined}
            />

            {confirmPassword && (
              <div
                id="confirm-password-message"
                aria-live="polite"
                className={`flex items-center gap-1.5 text-xs ${
                  isMatch ? 'text-emerald-600' : 'text-destructive'
                }`}
              >
                {isMatch && <CheckCircle2 size={12} aria-hidden />}

                <span>{isMatch ? 'Password sesuai.' : 'Password tidak sesuai.'}</span>
              </div>
            )}
          </div>

          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}

          <div className="flex justify-end">
            <Button type="submit" size="sm" disabled={!canSubmit}>
              {isSubmitting ? 'Menyimpan...' : 'Simpan'}
            </Button>
          </div>
        </form>
      )}
    </section>
  )
}

export default ChangePassword
