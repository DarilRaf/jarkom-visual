import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { LayerMap, matchesFilter, type ExamFilter } from '../components/LayerMap'
import { SidePanel } from '../components/SidePanel'
import { nodes } from '../content/nodes'

const EXAMS: { id: ExamFilter; label: string; hint: string }[] = [
  { id: 'all', label: 'Semua', hint: 'Semua bab' },
  { id: 'UTS', label: 'UTS', hint: 'Bab 1-4 (W01-W07)' },
  { id: 'UAS', label: 'UAS', hint: 'Bab 5-7 (W08-W12)' },
]

export function MapPage() {
  const { nodeId } = useParams()
  const navigate = useNavigate()
  const [exam, setExam] = useState<ExamFilter>('all')
  const [query, setQuery] = useState('')
  const [showJourney, setShowJourney] = useState(false)
  const matches = nodes.filter(({ meta }) => matchesFilter(meta, exam, query))
  const filtering = exam !== 'all' || query.trim() !== ''

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex flex-wrap items-center gap-2 border-b-2 border-ink bg-paper px-3 py-2">
        <div className="flex overflow-hidden rounded-lg border-2 border-ink bg-card shadow-[2px_2px_0_0_var(--color-ink)]" role="group" aria-label="Filter ujian">
          {EXAMS.map((e) => (
            <button
              key={e.id}
              title={e.hint}
              aria-pressed={exam === e.id}
              onClick={() => setExam(e.id)}
              className={`border-ink px-3 py-1 text-xs font-bold not-first:border-l-2 ${
                exam === e.id ? 'bg-hi text-ink' : 'text-ink-2 hover:bg-wash'
              }`}
            >
              {e.label}
            </button>
          ))}
        </div>
        <input
          type="search"
          value={query}
          onChange={(ev) => setQuery(ev.target.value)}
          onKeyDown={(ev) => {
            if (ev.key === 'Enter' && matches[0]) navigate(`/layers/${matches[0].meta.id}`)
            if (ev.key === 'Escape') setQuery('')
          }}
          placeholder="Cari konsep… (Enter buka)"
          aria-label="Cari konsep"
          className="w-52 rounded-lg border-2 border-ink bg-card px-2.5 py-1 text-sm shadow-[2px_2px_0_0_var(--color-ink)] text-ink placeholder:text-faint focus:border-ink focus:outline-none"
        />
        {filtering && (
          <span className="text-xs text-muted">
            {matches.length}/{nodes.length} node
          </span>
        )}
        <label className="ml-auto flex cursor-pointer items-center gap-2 text-xs text-ink-2">
          <input
            type="checkbox"
            checked={showJourney}
            onChange={(ev) => setShowJourney(ev.target.checked)}
            className="accent-ink"
          />
          Tampilkan alur <span className="stabilo font-bold text-ink">Day in the Life</span>
        </label>
      </div>
      <div className="relative flex-1">
        <LayerMap selectedId={nodeId} exam={exam} query={query} showJourney={showJourney} />
        {nodeId && <SidePanel nodeId={nodeId} />}
      </div>
    </div>
  )
}
