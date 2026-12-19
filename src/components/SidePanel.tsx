import { useEffect, useRef, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { nodeById } from '../content/nodes'
import { simById } from '../sims/registry'
import { LAYERS } from '../content/schema'
import { mdxComponents } from './mdxComponents'

const SECTIONS = [
  { id: 'why', label: 'Why' },
  { id: 'how', label: 'How' },
  { id: 'rumus', label: 'Rumus' },
  { id: 'jebakan-ujian', label: 'Jebakan' },
  { id: 'alur', label: 'Sebelum/Sesudah' },
]

type BasePath = '/layers' | '/journey'

/** Link ke node lain. Di Journey, node yang bukan bagian alur dibuka di Peta Layer. */
function hrefFor(id: string, base: BasePath) {
  const n = nodeById.get(id)
  if (base === '/journey' && n?.meta.journey === undefined) return `/layers/${id}`
  return `${base}/${id}`
}

function NodeChip({ id, base, label }: { id: string; base: BasePath; label?: string }) {
  const n = nodeById.get(id)
  if (!n) return null
  return (
    <Link
      to={hrefFor(id, base)}
      className="rounded-md border border-slate-700 bg-slate-800 px-2.5 py-1 text-sm text-slate-200 hover:border-amber-300"
    >
      {label ? `${label} ` : ''}
      {n.meta.title}
    </Link>
  )
}

interface Props {
  nodeId: string
  basePath?: BasePath
  /** overlay = melayang di atas peta; docked = kolom tetap di samping/bawah */
  mode?: 'overlay' | 'docked'
}

export function SidePanel({ nodeId, basePath = '/layers', mode = 'overlay' }: Props) {
  const node = nodeById.get(nodeId)
  const scroller = useRef<HTMLDivElement>(null)
  const root = useRef<HTMLElement>(null)

  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 })
  }, [nodeId])

  const shell =
    mode === 'overlay'
      ? 'absolute inset-y-0 right-0 z-10 flex w-full max-w-xl flex-col border-l border-slate-800 bg-slate-950/95 shadow-2xl backdrop-blur'
      : 'flex flex-col border-t border-slate-800 bg-slate-950 lg:min-h-0 lg:w-[30rem] lg:shrink-0 lg:border-t-0 lg:border-l'
  const scrollCls = mode === 'overlay' ? 'flex-1 overflow-y-auto' : 'lg:flex-1 lg:overflow-y-auto'

  if (!node) {
    return (
      <aside className={`${shell} p-6`}>
        <p className="text-slate-300">Node "{nodeId}" ga ketemu.</p>
        <Link to={basePath} className="text-sky-400 underline">
          Balik ke peta
        </Link>
      </aside>
    )
  }

  const { meta, Content } = node
  const ContentEl = Content as (p: { components: typeof mdxComponents }) => ReactNode
  const layer = LAYERS.find((l) => l.id === meta.layer)
  const crossLink =
    basePath === '/journey'
      ? { to: `/layers/${meta.id}`, label: 'Lihat di Peta Layer' }
      : meta.journey !== undefined
        ? { to: `/journey/${meta.id}`, label: `▶ Lihat di Journey (tahap ${meta.journey})` }
        : undefined

  return (
    <aside ref={root} className={shell} aria-label={`Detail ${meta.title}`}>
      <header className="border-b border-slate-800 px-5 pt-5 pb-3 sm:px-6">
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
            {crossLink && (
              <Link to={crossLink.to} className="mt-2 inline-block text-sm text-sky-400 hover:underline">
                {crossLink.label}
              </Link>
            )}
          </div>
          {mode === 'overlay' && (
            <Link
              to={basePath}
              aria-label="Tutup panel"
              className="rounded-md px-2 py-1 text-xl leading-none text-slate-400 hover:bg-slate-800 hover:text-slate-100"
            >
              ×
            </Link>
          )}
        </div>
        <nav className="mt-3 flex flex-wrap gap-1.5">
          {SECTIONS.map((s) => (
            <button
              key={s.id}
              onClick={() => root.current?.querySelector(`#${s.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
              className="rounded-full border border-slate-700 px-3 py-1 text-xs text-slate-300 hover:border-amber-300 hover:text-amber-200"
            >
              {s.label}
            </button>
          ))}
        </nav>
      </header>

      <div ref={scroller} className={`${scrollCls} px-5 py-5 sm:px-6`}>
        <ContentEl components={mdxComponents} />

        <h2 id="alur" className="mt-8 mb-3 scroll-mt-4 border-b border-slate-700 pb-1 text-lg font-semibold text-amber-300">
          Sebelum & Sesudah
          <span className="ml-2 text-xs font-normal text-slate-500">
            {meta.journey !== undefined ? 'alur Day in the Life' : 'urutan baca bab'}
          </span>
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          {meta.prev ? <NodeChip id={meta.prev} base={basePath} label="←" /> : <span className="text-sm text-slate-500">(awal)</span>}
          <span className="text-slate-600">·</span>
          {meta.next ? <NodeChip id={meta.next} base={basePath} label="→" /> : <span className="text-sm text-slate-500">(akhir)</span>}
        </div>
        {meta.related && meta.related.length > 0 && (
          <>
            <h3 className="mt-5 mb-2 text-sm font-semibold text-slate-400">Terkait</h3>
            <div className="flex flex-wrap gap-2">
              {meta.related.map((r) => (
                <NodeChip key={r} id={r} base={basePath} />
              ))}
            </div>
          </>
        )}
        {meta.sim &&
          (simById.get(meta.sim)?.Component ? (
            <Link
              to={`/lab/${meta.sim}`}
              className="mt-5 block rounded-md border border-amber-300/60 bg-amber-300/10 px-3 py-2 text-sm font-semibold text-amber-200 hover:border-amber-300"
            >
              ▶ Coba di Lab: {simById.get(meta.sim)!.title}
            </Link>
          ) : (
            <p className="mt-5 rounded-md border border-dashed border-slate-700 px-3 py-2 text-sm text-slate-400">
              Simulator interaktif buat konsep ini menyusul di Lab.
            </p>
          ))}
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
