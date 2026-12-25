import { Star } from 'lucide-react'

type FavoriteButtonProps = {
  isFavorite?: boolean
  isLoading?: boolean
  onToggle: () => void
}

const FavoriteButton = ({
  isFavorite = false,
  isLoading = false,
  onToggle,
}: FavoriteButtonProps) => {
  const label = isFavorite ? 'Hapus dari favorit' : 'Tambahkan ke favorit'

  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={isFavorite}
      aria-busy={isLoading}
      disabled={isLoading}
      onClick={(event) => {
        event.preventDefault()
        event.stopPropagation()
        onToggle()
      }}
      className={`inline-flex h-8 w-8 shrink-0 items-center justify-center
        rounded-full transition-colors
        cursor-pointer disabled:cursor-wait disabled:opacity-50
        ${
          isFavorite
            ? 'text-amber-500 hover:bg-amber-50'
            : 'text-muted-foreground hover:bg-secondary hover:text-amber-500'
        }`}
    >
      <Star size={15} strokeWidth={1.8} fill={isFavorite ? 'currentColor' : 'none'} />
    </button>
  )
}

export default FavoriteButton
