import { useEffect, useRef } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { JourneyScene } from '../components/JourneyScene'
import { SidePanel } from '../components/SidePanel'
import { SCENES } from '../content/journey'
import { nodes } from '../content/nodes'

const steps = nodes.filter((n) => n.meta.journey !== undefined).sort((a, b) => a.meta.journey! - b.meta.journey!)

const LAYER_STYLE: Record<string, string> = {
  Application: 'bg-l-app',
  Transport: 'bg-l-transport',
  Network: 'bg-l-netdata',
  Link: 'bg-l-link',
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
        <p className="font-hand text-xl text-ink-2">a day in the life of a web request ↓</p>
        <h1 className="mt-0.5 font-display text-2xl font-extrabold text-ink sm:text-3xl">
          Laptop nyala, lalu buka <span className="stabilo font-mono">www.example.com</span>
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
                  className={`flex items-center gap-1.5 rounded-full border-2 px-3 py-1 text-sm font-bold whitespace-nowrap transition ${
                    on
                      ? 'border-ink bg-hi text-ink shadow-[2px_2px_0_0_var(--color-ink)]'
                      : done
                        ? 'border-ink bg-card text-ink hover:bg-hi-soft'
                        : 'border-ink/30 text-muted hover:border-ink hover:text-ink'
                  }`}
                >
                  <span className="text-xs opacity-70">{s.meta.journey}</span>
                  {s.meta.title}
                </Link>
              </li>
            )
          })}
        </ol>

        <div className="mt-3 zine-card p-3 sm:p-4">
          <JourneyScene stepId={step.meta.id} scene={scene} />
          <div className="mt-2 flex items-start gap-3">
            <p className="flex-1 text-sm leading-relaxed text-ink-2">
              <span className="mr-1.5 rounded bg-ink px-1 font-bold text-hi">#{step.meta.journey}</span>
              {scene.caption}
            </p>
            {scene.plane === 'control' && (
              <span className="shrink-0 rounded border-2 border-ink bg-l-netctrl px-2 py-0.5 text-xs font-bold">control plane</span>
            )}
          </div>
          <div className="mt-3 flex justify-between gap-2">
            {prev ? (
              <Link to={`/journey/${prev.meta.id}`} className="zine-btn bg-card px-3 py-1.5 text-sm text-ink-2 hover:border-ink">
                ← {prev.meta.title}
              </Link>
            ) : (
              <span />
            )}
            {next && (
              <Link to={`/journey/${next.meta.id}`} className="zine-btn bg-hi px-3 py-1.5 text-sm font-semibold text-ink hover:bg-hi">
                {next.meta.title} →
              </Link>
            )}
          </div>
        </div>

        <div className="mt-4 grid gap-4 xl:grid-cols-2">
          <div>
            <h2 className="mb-2 font-display text-sm font-bold text-ink-2">Isi paket per layer (enkapsulasi)</h2>
            <div className="space-y-1.5">
              {scene.headers.map((h) => (
                <div key={h.layer + h.text} className={`flex gap-3 rounded-md border-2 border-ink px-3 py-2 text-sm ${LAYER_STYLE[h.layer]}`}>
                  <span className="w-24 shrink-0 font-display font-bold">{h.layer}</span>
                  <span className="font-mono text-[13px] break-all text-ink">{h.text}</span>
                </div>
              ))}
            </div>
          </div>
          {scene.table && (
            <div>
              <h2 className="mb-2 font-display text-sm font-bold text-ink-2">{scene.table.title}</h2>
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr>
                    {scene.table.head.map((h) => (
                      <th key={h} className="border border-ink bg-wash px-2 py-1.5 text-left text-ink">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {scene.table.rows.map((r, i) => (
                    <tr key={i} className={i === scene.table!.highlight ? 'bg-hi-soft' : ''}>
                      {r.map((c, j) => (
                        <td
                          key={j}
                          className={`border border-ink px-2 py-1.5 font-mono text-[13px] ${
                            i === scene.table!.highlight ? 'text-accent' : 'text-ink-2'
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
        <p className="mt-4 hidden text-xs text-faint lg:block">Tips: tombol panah kiri/kanan di keyboard buat pindah tahap.</p>
      </section>

      <SidePanel nodeId={step.meta.id} basePath="/journey" mode="docked" />
    </div>
  )
}
