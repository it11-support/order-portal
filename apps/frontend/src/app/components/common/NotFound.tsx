import { memo } from 'react'
import { ArrowLeft } from 'lucide-react'

type NotFoundProps = {
  title?: string
  message?: string
  onBack: () => void
}

const NotFound = ({
  title = 'Halaman Tidak Ditemukan',
  message = 'Halaman yang Anda cari tidak tersedia atau telah dipindahkan.',
  onBack,
}: NotFoundProps) => {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-4">
      <section
        role="alert"
        className="w-full max-w-md rounded-2xl border border-border bg-white p-8 text-center"
      >
        <div className="mb-5 text-8xl font-extrabold tracking-tighter text-primary">404</div>

        <h1 className="mb-3 text-xl font-bold text-foreground">{title}</h1>

        <p className="mb-6 text-sm leading-relaxed text-muted-foreground">{message}</p>

        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-white px-5 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
        >
          <ArrowLeft size={16} />
          Kembali
        </button>
      </section>
    </main>
  )
}

export default memo(NotFound)
