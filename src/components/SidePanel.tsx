import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { nodeById } from '../content/nodes'
import { LAYERS } from '../content/schema'
import { mdxComponents } from './mdxComponents'

const SECTIONS = [
  { id: 'why', label: 'Why' },
  { id: 'how', label: 'How' },
  { id: 'rumus', label: 'Rumus' },
  { id: 'jebakan-ujian', label: 'Jebakan' },
  { id: 'alur', label: 'Sebelum/Sesudah' },
]

function NodeChip({ id, label }: { id: string; label?: string }) {
  const n = nodeById.get(id)
  if (!n) return null
  return (
    <Link
      to={`/layers/${id}`}
      className="rounded-md border border-slate-700 bg-slate-800 px-2.5 py-1 text-sm text-slate-200 hover:border-amber-300"
    >
      {label ? `${label} ` : ''}
      {n.meta.title}
    </Link>
  )
}

export function SidePanel({ nodeId }: { nodeId: string }) {
  const node = nodeById.get(nodeId)
  const scroller = useRef<HTMLDivElement>(null)

  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 })
  }, [nodeId])

  if (!node) {
    return (
      <aside className="absolute inset-y-0 right-0 z-10 w-full max-w-md border-l border-slate-800 bg-slate-950 p-6">
        <p className="text-slate-300">Node "{nodeId}" ga ketemu.</p>
        <Link to="/layers" className="text-sky-400 underline">
          Balik ke peta
        </Link>
      </aside>
    )
  }

  const { meta, Content } = node
  const ContentEl = Content as (p: { components: typeof mdxComponents }) => React.ReactNode
  const layer = LAYERS.find((l) => l.id === meta.layer)

  return (
    <aside className="absolute inset-y-0 right-0 z-10 flex w-full max-w-xl flex-col border-l border-slate-800 bg-slate-950/95 shadow-2xl backdrop-blur">
      <header className="border-b border-slate-800 px-6 pt-5 pb-3">
        <div className="flex items-start gap-3">
          <div className="flex-1">
            <div className="flex flex-wrap gap-1.5 text-xs">
              <span className="rounded bg-slate-800 px-2 py-0.5 text-slate-300">{layer?.name}</span>
              {meta.weeks.map((w) => (
                <span key={w} className="rounded bg-slate-800 px-2 py-0.5 text-slate-400">
                  {w}
                </span>
              ))}
              {meta.exam.map((e) => (
                <span
                  key={e}
                  className={`rounded px-2 py-0.5 font-semibold ${e === 'UAS' ? 'bg-rose-500/20 text-rose-300' : 'bg-sky-500/20 text-sky-300'}`}
                >
                  {e}
                </span>
              ))}
            </div>
            <h1 className="mt-2 text-2xl font-bold text-slate-50">
              {meta.journey !== undefined && <span className="mr-2 text-amber-300">#{meta.journey}</span>}
              {meta.title}
            </h1>
            <p className="mt-1 text-sm text-slate-400">{meta.summary}</p>
          </div>
          <Link
            to="/layers"
            aria-label="Tutup panel"
            className="rounded-md px-2 py-1 text-xl leading-none text-slate-400 hover:bg-slate-800 hover:text-slate-100"
          >
            ×
          </Link>
        </div>
        <nav className="mt-3 flex flex-wrap gap-1.5">
          {SECTIONS.map((s) => (
            <button
              key={s.id}
              onClick={() => scroller.current?.querySelector(`#${s.id}`)?.scrollIntoView({ behavior: 'smooth' })}
              className="rounded-full border border-slate-700 px-3 py-1 text-xs text-slate-300 hover:border-amber-300 hover:text-amber-200"
            >
              {s.label}
            </button>
          ))}
        </nav>
      </header>

      <div ref={scroller} className="flex-1 overflow-y-auto px-6 py-5">
        <ContentEl components={mdxComponents} />

        <h2 id="alur" className="mt-8 mb-3 scroll-mt-4 border-b border-slate-700 pb-1 text-lg font-semibold text-amber-300">
          Sebelum & Sesudah
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          {meta.prev ? <NodeChip id={meta.prev} label="←" /> : <span className="text-sm text-slate-500">(awal alur)</span>}
          <span className="text-slate-600">·</span>
          {meta.next ? <NodeChip id={meta.next} label="→" /> : <span className="text-sm text-slate-500">(lanjutan menyusul)</span>}
        </div>
        {meta.related && meta.related.length > 0 && (
          <>
            <h3 className="mt-5 mb-2 text-sm font-semibold text-slate-400">Terkait</h3>
            <div className="flex flex-wrap gap-2">
              {meta.related.map((r) => (
                <NodeChip key={r} id={r} />
              ))}
            </div>
          </>
        )}
        {meta.refs && meta.refs.length > 0 && (
          <>
            <h3 className="mt-5 mb-2 text-sm font-semibold text-slate-400">Rujukan</h3>
            <ul className="list-disc space-y-1 pl-5 text-sm text-slate-400">
              {meta.refs.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </>
        )}
      </div>
    </aside>
  )
}
