import { useEffect, useRef } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { JourneyScene } from '../components/JourneyScene'
import { SidePanel } from '../components/SidePanel'
import { SCENES } from '../content/journey'
import { nodes } from '../content/nodes'

const steps = nodes.filter((n) => n.meta.journey !== undefined).sort((a, b) => a.meta.journey! - b.meta.journey!)

const LAYER_STYLE: Record<string, string> = {
  Application: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  Transport: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  Network: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  Link: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
}

export function JourneyPage() {
  const { nodeId } = useParams()
  const navigate = useNavigate()
  const index = steps.findIndex((s) => s.meta.id === nodeId)
  const step = steps[index]
  const prev = steps[index - 1]
  const next = steps[index + 1]

  // index terbaru disimpan di ref, biar tekan panah berkali-kali cepat tetap maju satu-satu
  const current = useRef(index)
  current.current = index
  const timeline = useRef<HTMLOListElement>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.closest('input, textarea, select')) return
      const delta = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
      const target = steps[current.current + delta]
      if (!delta || !target) return
      current.current += delta
      navigate(`/journey/${target.meta.id}`)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [navigate])

  useEffect(() => {
    timeline.current
      ?.querySelector('[aria-current="step"]')
      ?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' })
  }, [index])

  if (!step) return <Navigate to={`/journey/${steps[0].meta.id}`} replace />
  const scene = SCENES[step.meta.id]

  return (
    <div className="flex flex-1 flex-col lg:min-h-0 lg:flex-row">
      <section className="flex-1 px-4 py-5 sm:px-6 lg:overflow-y-auto">
        <p className="text-xs font-semibold tracking-wide text-amber-300 uppercase">A Day in the Life of a Web Request</p>
        <h1 className="mt-1 text-xl font-bold text-slate-50 sm:text-2xl">
          Laptop nyala, lalu buka <span className="font-mono text-sky-300">www.example.com</span>
        </h1>

        <ol ref={timeline} className="mt-4 flex gap-1.5 overflow-x-auto pb-2">
          {steps.map((s) => {
            const on = s.meta.id === step.meta.id
            const done = s.meta.journey! < step.meta.journey!
            return (
              <li key={s.meta.id} className="shrink-0">
                <Link
                  to={`/journey/${s.meta.id}`}
                  aria-current={on ? 'step' : undefined}
                  className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm whitespace-nowrap transition ${
                    on
                      ? 'border-amber-300 bg-amber-300 font-semibold text-slate-950'
                      : done
                        ? 'border-amber-300/40 text-amber-200/80 hover:border-amber-300'
                        : 'border-slate-700 text-slate-400 hover:border-slate-500 hover:text-slate-200'
                  }`}
                >
                  <span className="text-xs opacity-70">{s.meta.journey}</span>
                  {s.meta.title}
                </Link>
              </li>
            )
          })}
        </ol>

        <div className="mt-3 rounded-xl border border-slate-800 bg-slate-900/60 p-3 sm:p-4">
          <JourneyScene stepId={step.meta.id} scene={scene} />
          <div className="mt-2 flex items-start gap-3">
            <p className="flex-1 text-sm leading-relaxed text-slate-300">
              <span className="mr-1 font-bold text-amber-300">#{step.meta.journey}</span>
              {scene.caption}
            </p>
            {scene.plane === 'control' && (
              <span className="shrink-0 rounded bg-purple-500/20 px-2 py-0.5 text-xs text-purple-300">control plane</span>
            )}
          </div>
          <div className="mt-3 flex justify-between gap-2">
            {prev ? (
              <Link to={`/journey/${prev.meta.id}`} className="rounded-md border border-slate-700 px-3 py-1.5 text-sm text-slate-300 hover:border-slate-500">
                ← {prev.meta.title}
              </Link>
            ) : (
              <span />
            )}
            {next && (
              <Link to={`/journey/${next.meta.id}`} className="rounded-md bg-amber-300 px-3 py-1.5 text-sm font-semibold text-slate-950 hover:bg-amber-200">
                {next.meta.title} →
              </Link>
            )}
          </div>
        </div>

        <div className="mt-4 grid gap-4 xl:grid-cols-2">
          <div>
            <h2 className="mb-2 text-sm font-semibold text-slate-400">Isi paket per layer (enkapsulasi)</h2>
            <div className="space-y-1.5">
              {scene.headers.map((h) => (
                <div key={h.layer + h.text} className={`flex gap-3 rounded-md border px-3 py-2 text-sm ${LAYER_STYLE[h.layer]}`}>
                  <span className="w-24 shrink-0 font-semibold">{h.layer}</span>
                  <span className="font-mono text-[13px] break-all text-slate-200">{h.text}</span>
                </div>
              ))}
            </div>
          </div>
          {scene.table && (
            <div>
              <h2 className="mb-2 text-sm font-semibold text-slate-400">{scene.table.title}</h2>
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr>
                    {scene.table.head.map((h) => (
                      <th key={h} className="border border-slate-700 bg-slate-800 px-2 py-1.5 text-left text-slate-200">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {scene.table.rows.map((r, i) => (
                    <tr key={i} className={i === scene.table!.highlight ? 'bg-amber-300/10' : ''}>
                      {r.map((c, j) => (
                        <td
                          key={j}
                          className={`border border-slate-700 px-2 py-1.5 font-mono text-[13px] ${
                            i === scene.table!.highlight ? 'text-amber-200' : 'text-slate-300'
                          }`}
                        >
                          {c}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        <p className="mt-4 hidden text-xs text-slate-500 lg:block">Tips: tombol panah kiri/kanan di keyboard buat pindah tahap.</p>
      </section>

      <SidePanel nodeId={step.meta.id} basePath="/journey" mode="docked" />
    </div>
  )
}
