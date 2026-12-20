import { useEffect, useMemo, useRef, useState } from 'react'
import { Stepper } from '../components/Stepper'
import { BCAST, LAN3, runLan, type SwitchEvent } from '../sim/switching'

const T = LAN3
const HOSTS = Object.keys(T.hosts)
const sel = 'rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-sm text-slate-100'
const th = 'border border-slate-700 bg-slate-800 px-2 py-1 text-left font-semibold text-slate-200'
const td = 'border border-slate-800 px-2 py-1 font-mono text-xs'
const btn = 'rounded-md border border-slate-700 px-2.5 py-1 text-sm text-slate-200 hover:border-amber-300'

// posisi di kanvas
const POS: Record<string, [number, number]> = { S4: [60, 8], S1: [20, 30], S2: [60, 30], S3: [100, 30] }
'ABCDEFGHI'.split('').forEach((h, i) => {
  const sw = Math.floor(i / 3)
  POS[h] = [20 + sw * 40 + ((i % 3) - 1) * 11, 52]
})

const PRESETS: { name: string; sends: { src: string; dst: string }[] }[] = [
  { name: 'C → I, lalu I → C', sends: [{ src: 'C', dst: 'I' }, { src: 'I', dst: 'C' }] },
  { name: 'A → E, E → A, A → B', sends: [{ src: 'A', dst: 'E' }, { src: 'E', dst: 'A' }, { src: 'A', dst: 'B' }] },
  { name: 'G → D, D → G, H → D', sends: [{ src: 'G', dst: 'D' }, { src: 'D', dst: 'G' }, { src: 'H', dst: 'D' }] },
]

const LINKS: [string, string, number, number][] = [] // [a, b, portA, portB]
for (const s of T.switches)
  for (const [p, d] of Object.entries(s.ports)) {
    const other = T.switches.find((x) => x.id === d)
    if (other) {
      if (s.id < d) LINKS.push([s.id, d, Number(p), Number(Object.entries(other.ports).find(([, v]) => v === s.id)![0])])
    } else LINKS.push([s.id, d, Number(p), 0])
  }

export function MultiSwitchSim() {
  const [sends, setSends] = useState(PRESETS[0].sends)
  const [withArp, setWithArp] = useState(false)
  const [src, setSrc] = useState('A')
  const [dst, setDst] = useState('F')
  const [index, setIndex] = useState(0)
  const run = useMemo(() => runLan(T, sends, withArp), [sends, withArp])
  const i = Math.min(index, Math.max(0, run.steps.length - 1))
  const step = run.steps[i]
  const ev = step?.event
  const frame = ev ? run.frames[ev.frame] : undefined
  const svg = useRef<SVGSVGElement>(null)
  useEffect(() => {
    svg.current?.querySelectorAll('animateMotion, animate').forEach((a) => (a as SVGAnimationElement).beginElement?.())
  }, [i])

  const color = frame?.kind === 'data' ? '#fcd34d' : '#38bdf8'
  const sw = ev?.type === 'switch' ? (ev as SwitchEvent) : undefined
  const activeLinks = new Set<string>()
  const moves: [string, string][] = []
  if (sw) {
    const s = T.switches.find((x) => x.id === sw.sw)!
    for (const p of sw.outPorts) {
      activeLinks.add([sw.sw, s.ports[p]].sort().join('|'))
      moves.push([sw.sw, s.ports[p]])
    }
    activeLinks.add([sw.sw, s.ports[sw.inPort]].sort().join('|'))
  }
  const hostEv = ev?.type === 'host' ? ev : undefined
  const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

  const frameLog = run.steps
    .slice(0, i + 1)
    .map((s) => s.event)
    .filter((e): e is SwitchEvent => e.type === 'switch' && ev !== undefined && e.frame === ev.frame)

  const load = (s: { src: string; dst: string }[]) => {
    setSends(s)
    setIndex(0)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-800 bg-slate-900/40 p-3 text-sm text-slate-300">
        <label className="flex items-center gap-1.5">
          Skenario
          <select
            className={sel}
            value={PRESETS.findIndex((p) => p.sends === sends)}
            onChange={(e) => Number(e.target.value) >= 0 && load(PRESETS[Number(e.target.value)].sends)}
          >
            <option value={-1} disabled>
              (urutan sendiri)
            </option>
            {PRESETS.map((p, k) => (
              <option key={p.name} value={k}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <span className="flex items-center gap-1.5">
          Tambah frame
          <select className={sel} value={src} onChange={(e) => setSrc(e.target.value)}>
            {HOSTS.map((h) => (
              <option key={h}>{h}</option>
            ))}
          </select>
          →
          <select className={sel} value={dst} onChange={(e) => setDst(e.target.value)}>
            {HOSTS.filter((h) => h !== src).map((h) => (
              <option key={h}>{h}</option>
            ))}
          </select>
          <button className={btn} onClick={() => src !== dst && load([...sends, { src, dst }])}>
            + Tambah
          </button>
          <button className={btn} onClick={() => load([])}>
            Kosongkan
          </button>
        </span>
        <label className="flex items-center gap-1.5">
          <input
            type="checkbox"
            className="accent-amber-300"
            checked={withArp}
            onChange={(e) => {
              setWithArp(e.target.checked)
              setIndex(0)
            }}
          />
          Pakai ARP dulu
        </label>
      </div>
      <p className="text-sm text-slate-400">
        Urutan: {sends.length ? sends.map((s) => `${s.src}→${s.dst}`).join(', ') : '(kosong, tambah frame dulu)'}. Semua switch
        table mulai kosong. {withArp && 'Tiap kiriman ke host yang MAC-nya belum diketahui didahului ARP request (broadcast) dan reply.'}
      </p>

      {run.steps.length > 0 && step && ev && frame && (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]">
          <div className="space-y-3">
            <div className="rounded-lg border border-slate-800 bg-slate-950 p-2">
              <svg ref={svg} viewBox="0 0 120 60" className="w-full" role="img" aria-label="Topologi multi-switch">
                {LINKS.map(([a, b, pa, pb]) => {
                  const on = activeLinks.has([a, b].sort().join('|'))
                  const [x1, y1] = POS[a]
                  const [x2, y2] = POS[b]
                  return (
                    <g key={`${a}-${b}`}>
                      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={on ? color : '#334155'} strokeWidth={on ? 0.8 : 0.4} />
                      <text x={x1 + (x2 - x1) * 0.3} y={y1 + (y2 - y1) * 0.3 + 0.7} fontSize={1.9} fill="#94a3b8" textAnchor="middle">
                        {pa}
                      </text>
                      {pb > 0 && (
                        <text x={x2 - (x2 - x1) * 0.3} y={y2 - (y2 - y1) * 0.3 + 0.7} fontSize={1.9} fill="#94a3b8" textAnchor="middle">
                          {pb}
                        </text>
                      )}
                    </g>
                  )
                })}
                {Object.entries(POS).map(([id, [x, y]]) => {
                  const isSw = id.startsWith('S')
                  const on = sw?.sw === id
                  const hostOn = hostEv?.host === id
                  const isSrc = frame.src === id
                  const stroke = on ? color : hostOn ? (hostEv!.accepted ? '#4ade80' : '#f43f5e') : isSrc ? '#fcd34d' : '#64748b'
                  return (
                    <g key={id}>
                      {isSw ? (
                        <rect x={x - 5} y={y - 2.6} width={10} height={5.2} rx={1} fill="#0f172a" stroke={stroke} strokeWidth={0.6} />
                      ) : (
                        <rect x={x - 3.2} y={y - 2.6} width={6.4} height={5.2} rx={1} fill="#0f172a" stroke={stroke} strokeWidth={0.6} />
                      )}
                      <text x={x} y={y + 1} textAnchor="middle" fontSize={2.6} fontWeight={700} fill="#f1f5f9">
                        {id}
                      </text>
                    </g>
                  )
                })}
                {!reduce &&
                  moves.map(([a, b], k) => (
                    <circle key={`${i}-${k}`} r={1.3} fill={color}>
                      <animateMotion dur="0.9s" begin="indefinite" fill="freeze" path={`M ${POS[a].join(' ')} L ${POS[b].join(' ')}`} />
                      <animate attributeName="opacity" values="1;1;0" keyTimes="0;0.8;1" dur="0.9s" begin="indefinite" fill="freeze" />
                    </circle>
                  ))}
              </svg>
            </div>
            <Stepper
              index={i}
              count={run.steps.length}
              onChange={setIndex}
              label={`Frame ${ev.frame + 1}/${run.frames.length}`}
              caption={step.note}
            />
          </div>
          <div className="min-w-0 space-y-3">
            <div className="rounded-lg border border-amber-300/40 bg-slate-900 p-3 font-mono text-xs text-slate-200">
              {frame.kind === 'arp-req' ? 'ARP request' : frame.kind === 'arp-rep' ? 'ARP reply' : 'Frame data'} · MAC src {frame.src} → dst{' '}
              {frame.dst === BCAST ? 'FF:FF:FF:FF:FF:FF (broadcast)' : frame.dst}
            </div>
            <div className="overflow-x-auto">
              <h3 className="mb-1 text-sm font-semibold text-slate-300">Jejak frame ini (format jawaban)</h3>
              <table className="w-full border-collapse">
                <thead>
                  <tr>
                    <th className={th}>Switch</th>
                    <th className={th}>Masuk</th>
                    <th className={th}>Learn</th>
                    <th className={th}>Keluar</th>
                  </tr>
                </thead>
                <tbody>
                  {frameLog.map((e, k) => (
                    <tr key={k} className={e === ev ? 'bg-slate-800/60' : ''}>
                      <td className={td}>{e.sw}</td>
                      <td className={td}>{e.inPort}</td>
                      <td className={td}>
                        {frame.src}:{e.inPort}
                      </td>
                      <td className={`${td} ${e.action === 'flood' ? 'text-sky-300' : e.action === 'filter' ? 'text-rose-300' : 'text-amber-200'}`}>
                        {e.action === 'filter' ? 'filter (drop)' : `${e.action} ${e.outPorts.join(',')}`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {T.switches.map((s) => {
                const tab = step.tables[s.id]
                return (
                  <div key={s.id} className={`rounded-md border p-2 ${sw?.sw === s.id ? 'border-amber-300/70' : 'border-slate-800'}`}>
                    <div className="mb-1 text-xs font-semibold text-slate-300">Switch table {s.id}</div>
                    {Object.keys(tab).length === 0 ? (
                      <div className="text-xs text-slate-500">(kosong)</div>
                    ) : (
                      <table className="w-full border-collapse">
                        <tbody>
                          {Object.entries(tab)
                            .sort()
                            .map(([mac, port]) => (
                              <tr key={mac}>
                                <td className={`${td} ${sw?.sw === s.id && mac === frame.src ? 'font-bold text-amber-200' : ''}`}>MAC {mac}</td>
                                <td className={td}>port {port}</td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                )
              })}
            </div>
            {withArp && (
              <div>
                <h3 className="mb-1 text-sm font-semibold text-slate-300">ARP table host</h3>
                <div className="flex flex-wrap gap-2 font-mono text-xs">
                  {Object.entries(step.arp)
                    .filter(([, t]) => Object.keys(t).length)
                    .map(([h, t]) => (
                      <span key={h} className="rounded border border-slate-800 px-2 py-1 text-slate-300">
                        {h}: {Object.entries(t).map(([ip, mac]) => `${ip} → ${mac}`).join(', ')}
                      </span>
                    ))}
                  {Object.values(step.arp).every((t) => Object.keys(t).length === 0) && <span className="text-slate-500">(masih kosong)</span>}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
