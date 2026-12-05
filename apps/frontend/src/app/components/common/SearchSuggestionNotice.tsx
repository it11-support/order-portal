import { Sparkles } from 'lucide-react'

const SearchSuggestionNotice = () => (
  <div role="status" className="flex items-start gap-2 border-b border-sky-100 bg-sky-50 px-4 py-3">
    <Sparkles size={16} className="mt-0.5 shrink-0 text-sky-600" />

    <div>
      <p className="text-xs font-semibold text-sky-800">Hasil pencarian serupa</p>
      <p className="mt-0.5 text-[11px] text-sky-600">Saran hasil pencarian</p>
    </div>
  </div>
)

export default SearchSuggestionNotice
