import { Link, Navigate, useParams } from 'react-router-dom'
import { nodes } from '../content/nodes'
import { SIMS, simById } from '../sims/registry'

function relatedNodes(simId: string) {
  return nodes.filter((n) => n.meta.sim === simId)
}

export function LabIndex() {
  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-10">
      <h1 className="font-display text-4xl font-extrabold text-ink">Lab <span className="stabilo">simulator</span></h1>
      <p className="mt-2 max-w-2xl text-muted">
        Simulator buat bagian yang sering keluar sebagai soal hitungan. Tiap langkah bisa dimaju-mundurin (tombol atau panah
        keyboard), dan logikanya dites otomatis.
      </p>
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {SIMS.map((s) =>
          s.Component ? (
            <Link
              key={s.id}
              to={`/lab/${s.id}`}
              className="zine-card p-5"
            >
              <h2 className="font-display text-lg font-bold text-ink">{s.title} →</h2>
              <p className="mt-2 text-sm text-ink-2">{s.summary}</p>
              <p className="mt-3 flex gap-1">
                {s.weeks.map((w) => (
                  <span key={w} className="rounded border-2 border-ink bg-paper px-1.5 font-mono text-[11px] font-bold">
                    {w}
                  </span>
                ))}
              </p>
            </Link>
          ) : (
            <div key={s.id} className="zine-card p-5">
              <h2 className="font-semibold text-muted">
                {s.title} <span className="ml-1 rounded bg-wash px-1.5 py-0.5 text-xs text-faint">segera</span>
              </h2>
              <p className="mt-2 text-sm text-faint">{s.summary}</p>
            </div>
          ),
        )}
      </div>
    </main>
  )
}

export function LabSim() {
  const { simId } = useParams()
  const sim = simId ? simById.get(simId) : undefined
  if (!sim || !sim.Component) return <Navigate to="/lab" replace />
  const Sim = sim.Component
  const rel = relatedNodes(sim.id)
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6">
      <div className="mb-4 flex flex-wrap items-baseline gap-x-4 gap-y-2">
        <Link to="/lab" className="text-sm text-muted hover:text-ink">
          ← Lab
        </Link>
        <h1 className="font-display text-3xl font-extrabold text-ink">{sim.title}</h1>
        {rel.length > 0 && (
          <span className="flex flex-wrap gap-x-3 gap-y-1 text-sm">
            <span className="text-faint">Teori:</span>
            {rel.map((n) => (
              <Link key={n.meta.id} to={`/layers/${n.meta.id}`} className="text-sky-800 hover:underline">
                {n.meta.title}
              </Link>
            ))}
          </span>
        )}
      </div>
      <Sim />
    </main>
  )
}
