import { Link, Navigate, useParams } from 'react-router-dom'
import { nodes } from '../content/nodes'
import { SIMS, simById } from '../sims/registry'

function relatedNodes(simId: string) {
  return nodes.filter((n) => n.meta.sim === simId)
}

export function LabIndex() {
  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-10">
      <h1 className="text-3xl font-bold text-slate-50">Lab Simulator</h1>
      <p className="mt-2 max-w-2xl text-slate-400">
        Simulator buat bagian yang sering keluar sebagai soal hitungan. Tiap langkah bisa dimaju-mundurin (tombol atau panah
        keyboard), dan logikanya dites otomatis.
      </p>
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {SIMS.map((s) =>
          s.Component ? (
            <Link
              key={s.id}
              to={`/lab/${s.id}`}
              className="rounded-xl border border-amber-300/60 bg-slate-900 p-5 transition hover:border-amber-300 hover:bg-slate-800"
            >
              <h2 className="font-semibold text-slate-50">{s.title} →</h2>
              <p className="mt-2 text-sm text-slate-400">{s.summary}</p>
              <p className="mt-3 text-xs text-slate-500">{s.weeks.join(' · ')}</p>
            </Link>
          ) : (
            <div key={s.id} className="rounded-xl border border-slate-800 bg-slate-900/50 p-5">
              <h2 className="font-semibold text-slate-400">
                {s.title} <span className="ml-1 rounded bg-slate-800 px-1.5 py-0.5 text-xs text-slate-500">segera</span>
              </h2>
              <p className="mt-2 text-sm text-slate-500">{s.summary}</p>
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
        <Link to="/lab" className="text-sm text-slate-400 hover:text-slate-100">
          ← Lab
        </Link>
        <h1 className="text-2xl font-bold text-slate-50">{sim.title}</h1>
        {rel.length > 0 && (
          <span className="flex flex-wrap gap-x-3 gap-y-1 text-sm">
            <span className="text-slate-500">Teori:</span>
            {rel.map((n) => (
              <Link key={n.meta.id} to={`/layers/${n.meta.id}`} className="text-sky-400 hover:underline">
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
