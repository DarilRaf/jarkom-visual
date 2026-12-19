import { useMemo, useState } from 'react'
import { GraphView, type EdgeTone, type NodeTone } from '../components/GraphView'
import { Stepper } from '../components/Stepper'
import { dijkstra } from '../sim/dijkstra'
import { distanceVector, dvAfterChange } from '../sim/dv'
import { fmt, linkCost, neighbors, sortedNodes, withCost, type Graph } from '../sim/graph'
import { GRAPH_PRESETS } from '../sim/presets'

type Mode = 'dijkstra' | 'dv'

const sel = 'rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-sm text-slate-100'
const th = 'border border-slate-700 bg-slate-800 px-2 py-1 text-left font-semibold text-slate-200'
const td = 'border border-slate-800 px-2 py-1 font-mono text-sm'

const sameEdge = (a: string, b: string, x: string, y: string) => (a === x && b === y) || (a === y && b === x)

export function DijkstraDvSim() {
  const [presetId, setPresetId] = useState(GRAPH_PRESETS[0].id)
  const preset = GRAPH_PRESETS.find((p) => p.id === presetId)!
  const [graph, setGraph] = useState<Graph>(preset.graph)
  const [mode, setMode] = useState<Mode>('dijkstra')
  const [source, setSource] = useState(preset.source)
  const [focus, setFocus] = useState(preset.source)
  const [scenario, setScenario] = useState<'awal' | 'ubah'>('awal')
  const [change, setChange] = useState(preset.change ?? { ...preset.graph.edges[0], cost: preset.graph.edges[0].cost + 5 })
  const [poisoned, setPoisoned] = useState(false)
  const [index, setIndex] = useState(0)
  const [cellDest, setCellDest] = useState<string | undefined>()

  const loadPreset = (id: string) => {
    const p = GRAPH_PRESETS.find((x) => x.id === id)!
    setPresetId(id)
    setGraph(p.graph)
    setSource(p.source)
    setFocus(p.source)
    setChange(p.change ?? { ...p.graph.edges[0], cost: p.graph.edges[0].cost + 5 })
    setScenario(id === 'count-to-infinity' ? 'ubah' : 'awal')
    setIndex(0)
    setCellDest(undefined)
  }

  const nodes = sortedNodes(graph)
  const dj = useMemo(() => dijkstra(graph, source), [graph, source])
  const dvFrames = useMemo(
    () =>
      scenario === 'ubah'
        ? dvAfterChange(graph, change, { poisonedReverse: poisoned })
        : distanceVector(graph, { poisonedReverse: poisoned }),
    [graph, scenario, change, poisoned],
  )
  const count = mode === 'dijkstra' ? dj.frames.length : dvFrames.length
  const i = Math.min(index, count - 1)
  const reset = () => setIndex(0)

  // graf yang ditampilkan: kalau skenario ubah dan udah lewat t=0, pakai biaya baru
  const shownGraph = mode === 'dv' && scenario === 'ubah' && i > 0 ? withCost(graph, change.a, change.b, change.cost) : graph

  let nodeTone: (n: string) => NodeTone
  let edgeTone: (a: string, b: string) => EdgeTone
  let nodeLabel: (n: string) => string | undefined
  let caption: string
  let stepLabel: string

  if (mode === 'dijkstra') {
    const f = dj.frames[i]
    nodeTone = (n) => (n === source ? 'source' : n === f.picked ? 'picked' : f.nPrime.includes(n) ? 'done' : 'default')
    edgeTone = (a, b) => {
      const r = f.relax.find((r) => f.picked && sameEdge(a, b, f.picked, r.v))
      if (r) return r.updated ? 'relax-update' : 'relax'
      const inTree = f.nPrime.some((v) => v !== source && sameEdge(a, b, v, f.table[v].p ?? ''))
      return inTree ? 'tree' : 'default'
    }
    nodeLabel = (n) => (n === source ? 'source' : `${fmt(f.table[n].d)},${f.table[n].p ?? '–'}`)
    caption = f.note
    stepLabel = `Step ${f.step} · N' = ${f.nPrime.join('')}`
  } else {
    const f = dvFrames[i]
    const changedLink = scenario === 'ubah' && i > 0
    nodeTone = (n) => (n === focus ? 'focus' : f.changed.some((c) => c.startsWith(`${n}:`)) ? 'done' : 'default')
    edgeTone = (a, b) => {
      if (changedLink && sameEdge(a, b, change.a, change.b)) return 'changed'
      const usesFocus = nodes.some((y) => {
        const via = f.vectors[focus][y].via
        return via && sameEdge(a, b, focus, via)
      })
      return usesFocus ? 'tree' : 'default'
    }
    nodeLabel = (n) => (n === focus ? 'fokus' : undefined)
    caption = f.note
    stepLabel = `t = ${f.t}`
  }

  return (
    <div className="space-y-4">
      {/* kontrol */}
      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-800 bg-slate-900/40 p-3 text-sm">
        <div className="flex gap-1" role="tablist">
          {(['dijkstra', 'dv'] as Mode[]).map((m) => (
            <button
              key={m}
              role="tab"
              aria-selected={mode === m}
              onClick={() => {
                setMode(m)
                reset()
              }}
              className={`rounded-md px-3 py-1 font-semibold ${mode === m ? 'bg-amber-300 text-slate-950' : 'text-slate-300 hover:bg-slate-800'}`}
            >
              {m === 'dijkstra' ? 'Dijkstra (Link State)' : 'Distance Vector'}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-1.5 text-slate-300">
          Graf
          <select className={sel} value={presetId} onChange={(e) => loadPreset(e.target.value)}>
            {GRAPH_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        {mode === 'dijkstra' ? (
          <label className="flex items-center gap-1.5 text-slate-300">
            Source
            <select
              className={sel}
              value={source}
              onChange={(e) => {
                setSource(e.target.value)
                reset()
              }}
            >
              {nodes.map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
        ) : (
          <>
            <label className="flex items-center gap-1.5 text-slate-300">
              Fokus node
              <select className={sel} value={focus} onChange={(e) => setFocus(e.target.value)}>
                {nodes.map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-1.5 text-slate-300">
              Skenario
              <select
                className={sel}
                value={scenario}
                onChange={(e) => {
                  setScenario(e.target.value as 'awal' | 'ubah')
                  reset()
                }}
              >
                <option value="awal">Dari awal (t = 0)</option>
                <option value="ubah">Setelah biaya link berubah</option>
              </select>
            </label>
            {scenario === 'ubah' && (
              <span className="flex items-center gap-1.5 text-slate-300">
                <select
                  className={sel}
                  value={`${change.a}-${change.b}`}
                  onChange={(e) => {
                    const [a, b] = e.target.value.split('-')
                    setChange({ a, b, cost: change.cost })
                    reset()
                  }}
                >
                  {graph.edges.map((e) => (
                    <option key={`${e.a}-${e.b}`} value={`${e.a}-${e.b}`}>
                      {e.a}–{e.b} ({e.cost})
                    </option>
                  ))}
                </select>
                jadi
                <input
                  type="number"
                  min={1}
                  max={999}
                  value={change.cost}
                  onChange={(e) => {
                    setChange({ ...change, cost: Math.max(1, Number(e.target.value) || 1) })
                    reset()
                  }}
                  className={`${sel} w-16`}
                />
              </span>
            )}
            <label className="flex items-center gap-1.5 text-slate-300">
              <input
                type="checkbox"
                className="accent-amber-300"
                checked={poisoned}
                onChange={(e) => {
                  setPoisoned(e.target.checked)
                  reset()
                }}
              />
              Poisoned reverse
            </label>
          </>
        )}
      </div>
      <p className="text-sm text-slate-400">{preset.hint}</p>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="space-y-3">
          <div className="rounded-lg border border-slate-800 bg-slate-950 p-2">
            <GraphView
              graph={shownGraph}
              pos={preset.pos}
              nodeTone={nodeTone}
              edgeTone={edgeTone}
              nodeLabel={nodeLabel}
              onNodeClick={(n) => (mode === 'dijkstra' ? (setSource(n), reset()) : setFocus(n))}
            />
          </div>
          <Legend mode={mode} />
          <CostEditor
            graph={graph}
            onChange={(g) => {
              setGraph(g)
              reset()
            }}
          />
        </div>
        <div className="min-w-0 space-y-3">
          <Stepper index={i} count={count} onChange={setIndex} label={stepLabel} caption={caption} />
          {mode === 'dijkstra' ? (
            <DijkstraTable result={dj} index={i} source={source} nodes={nodes} />
          ) : (
            <DvTables
              frames={dvFrames}
              index={i}
              focus={focus}
              graph={shownGraph}
              nodes={nodes}
              cellDest={cellDest}
              setCellDest={setCellDest}
            />
          )}
        </div>
      </div>
    </div>
  )
}

function Legend({ mode }: { mode: Mode }) {
  const item = (color: string, label: string, dashed = false) => (
    <span className="flex items-center gap-1.5">
      <span className={`inline-block h-0.5 w-5 ${dashed ? 'border-t-2 border-dashed' : ''}`} style={dashed ? { borderColor: color } : { background: color }} />
      {label}
    </span>
  )
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-400">
      {mode === 'dijkstra' ? (
        <>
          {item('#fcd34d', 'pohon jalur termurah (p)')}
          {item('#38bdf8', 'dicek dari node terpilih: update')}
          {item('#38bdf8', 'dicek, ga update', true)}
          <span>Klik node buat ganti source.</span>
        </>
      ) : (
        <>
          {item('#fcd34d', 'link next hop node fokus')}
          {item('#f43f5e', 'link yang biayanya berubah')}
          <span>Klik node buat ganti fokus.</span>
        </>
      )}
    </div>
  )
}

function CostEditor({ graph, onChange }: { graph: Graph; onChange: (g: Graph) => void }) {
  return (
    <details className="rounded-lg border border-slate-800 p-3 text-sm text-slate-300">
      <summary className="cursor-pointer text-slate-200">Ubah biaya link</summary>
      <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4">
        {graph.edges.map((e) => (
          <label key={`${e.a}-${e.b}`} className="flex items-center gap-1.5">
            <span className="w-8 font-mono">
              {e.a}–{e.b}
            </span>
            <input
              type="number"
              min={1}
              max={99}
              value={e.cost}
              onChange={(ev) => onChange(withCost(graph, e.a, e.b, Math.max(1, Number(ev.target.value) || 1)))}
              className={`${sel} w-14`}
            />
          </label>
        ))}
      </div>
    </details>
  )
}

function DijkstraTable({
  result,
  index,
  source,
  nodes,
}: {
  result: ReturnType<typeof dijkstra>
  index: number
  source: string
  nodes: string[]
}) {
  const dests = nodes.filter((n) => n !== source)
  const rows = result.frames.slice(0, index + 1)
  const done = index === result.frames.length - 1
  return (
    <div className="space-y-3">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr>
              <th className={th}>Step</th>
              <th className={th}>N'</th>
              {dests.map((v) => (
                <th key={v} className={th}>
                  D({v}),p({v})
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((f, r) => (
              <tr key={f.step} className={r === index ? 'bg-slate-800/60' : ''}>
                <td className={td}>{f.step}</td>
                <td className={`${td} text-amber-200`}>{f.nPrime.join('')}</td>
                {dests.map((v) => {
                  const c = f.table[v]
                  const settledBefore = rows[r - 1]?.nPrime.includes(v)
                  const upd = f.relax.find((x) => x.v === v && x.updated)
                  return (
                    <td
                      key={v}
                      className={`${td} ${
                        v === f.picked
                          ? 'bg-amber-300/20 font-bold text-amber-200'
                          : upd
                            ? 'text-sky-300'
                            : settledBefore
                              ? 'text-slate-600'
                              : 'text-slate-200'
                      }`}
                    >
                      {fmt(c.d)},{c.p ?? '–'}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-slate-500">
        Aturan: D(v) cuma diganti kalau hasil baru <b>lebih kecil</b> (sama = p tetap). Kalau seri, pilih huruf alfabet duluan.
        Kuning = node yang masuk N' di step itu, biru = baru di-update, abu = udah di N'.
      </p>
      {done && (
        <div className="overflow-x-auto">
          <h3 className="mb-1 text-sm font-semibold text-slate-300">Forwarding table di {source}</h3>
          <table className="border-collapse text-sm">
            <thead>
              <tr>
                <th className={th}>Tujuan</th>
                <th className={th}>Link keluar</th>
                <th className={th}>Jalur</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(result.forwarding).map(([d, link]) => (
                <tr key={d}>
                  <td className={td}>{d}</td>
                  <td className={td}>{link}</td>
                  <td className={`${td} text-slate-400`}>{result.paths[d].join(' → ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function DvTables({
  frames,
  index,
  focus,
  graph,
  nodes,
  cellDest,
  setCellDest,
}: {
  frames: ReturnType<typeof distanceVector>
  index: number
  focus: string
  graph: Graph
  nodes: string[]
  cellDest?: string
  setCellDest: (d?: string) => void
}) {
  const f = frames[index]
  const nbrs = neighbors(graph, focus)
  const changed = new Set(f.changed)
  const received = f.received[focus]
  const dest = cellDest && cellDest !== focus ? cellDest : undefined

  return (
    <div className="space-y-4">
      <div className="overflow-x-auto">
        <h3 className="mb-1 text-sm font-semibold text-slate-300">
          Tabel distance vector di node <span className="text-sky-300">{focus}</span> (t = {f.t})
        </h3>
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr>
              <th className={th}>dari \ ke</th>
              {nodes.map((y) => (
                <th key={y} className={th}>
                  {y}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr className="bg-sky-500/10">
              <td className={`${td} font-bold text-sky-300`}>{focus}</td>
              {nodes.map((y) => {
                const c = f.vectors[focus][y]
                return (
                  <td
                    key={y}
                    onClick={() => setCellDest(y === dest ? undefined : y)}
                    className={`${td} cursor-pointer ${changed.has(`${focus}:${y}`) ? 'font-bold text-amber-200' : 'text-slate-100'} ${
                      y === dest ? 'outline outline-1 outline-sky-400' : ''
                    } hover:bg-slate-800`}
                  >
                    {fmt(c.d)}
                    {c.via ? `,${c.via}` : ''}
                  </td>
                )
              })}
            </tr>
            {nbrs.map((v) => (
              <tr key={v}>
                <td className={`${td} text-slate-300`}>{v}</td>
                {nodes.map((y) => (
                  <td key={y} className={`${td} text-slate-400`}>
                    {received ? fmt(received[v][y].d) : y === v ? '0' : '∞'}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-1 text-xs text-slate-500">
          Baris {focus} = hasil hitungan {focus} di t = {f.t} (format biaya,next-hop). Baris tetangga = DV yang diterima{' '}
          {focus} dari mereka {f.t === 0 ? '(belum ada di t = 0, jadi ∞)' : `(hasil t = ${f.t - 1})`}. Klik sel baris {focus} buat lihat hitungannya.
        </p>
        {dest && <Computation f={f} focus={focus} dest={dest} graph={graph} nbrs={nbrs} />}
      </div>

      <div className="overflow-x-auto">
        <h3 className="mb-1 text-sm font-semibold text-slate-300">DV semua node (t = {f.t})</h3>
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr>
              <th className={th}>node</th>
              {nodes.map((y) => (
                <th key={y} className={th}>
                  D(·,{y})
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {nodes.map((x) => (
              <tr key={x} className={x === focus ? 'bg-sky-500/10' : ''}>
                <td className={`${td} font-bold`}>{x}</td>
                {nodes.map((y) => {
                  const c = f.vectors[x][y]
                  return (
                    <td key={y} className={`${td} ${changed.has(`${x}:${y}`) ? 'font-bold text-amber-200' : 'text-slate-300'}`}>
                      {fmt(c.d)}
                      {c.via ? `,${c.via}` : ''}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-1 text-xs text-slate-500">Kuning = berubah dibanding iterasi sebelumnya.</p>
      </div>
    </div>
  )
}

function Computation({
  f,
  focus,
  dest,
  graph,
  nbrs,
}: {
  f: ReturnType<typeof distanceVector>[number]
  focus: string
  dest: string
  graph: Graph
  nbrs: string[]
}) {
  if (f.t === 0) {
    const c = linkCost(graph, focus, dest)
    return (
      <p className="mt-2 rounded-md border border-sky-900 bg-sky-950/40 p-2 font-mono text-sm text-sky-100">
        t = 0: D<sub>{focus}</sub>({dest}) = {c === undefined ? `∞ (bukan tetangga)` : `c(${focus},${dest}) = ${c}`}
      </p>
    )
  }
  const terms = nbrs.map((v) => {
    const c = linkCost(graph, focus, v)!
    const d = f.received[focus][v][dest].d
    return { v, c, d, sum: c + d }
  })
  const best = f.vectors[focus][dest]
  return (
    <div className="mt-2 rounded-md border border-sky-900 bg-sky-950/40 p-2 font-mono text-sm text-sky-100">
      D<sub>{focus}</sub>({dest}) = min {'{'}{' '}
      {terms.map((t, k) => (
        <span key={t.v} className={t.v === best.via ? 'font-bold text-amber-200' : ''}>
          c({focus},{t.v}) + D<sub>{t.v}</sub>({dest}) = {t.c} + {fmt(t.d)} = {fmt(t.sum)}
          {k < terms.length - 1 ? ' ; ' : ' '}
        </span>
      ))}
      {'}'} = {fmt(best.d)}
      {best.via ? ` lewat ${best.via}` : ''}
    </div>
  )
}
