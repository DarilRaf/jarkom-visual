import { useEffect, useMemo, useRef, useState } from 'react'
import { Stepper } from '../components/Stepper'
import { BROADCAST, simulate, type HopFrame, type Packet } from '../sim/hop'
import { HOP_TOPOLOGY } from '../sim/presets'

const T = HOP_TOPOLOGY
const sel = 'rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-sm text-slate-100'
const th = 'border border-slate-700 bg-slate-800 px-2 py-1 text-left font-semibold text-slate-200'
const td = 'border border-slate-800 px-2 py-1 font-mono text-xs'

type Kind = 'host' | 'switch' | 'router'
const DEVICES: Record<string, { x: number; y: number; kind: Kind }> = {
  H1: { x: 8, y: 14, kind: 'host' },
  H2: { x: 8, y: 50, kind: 'host' },
  SW1: { x: 28, y: 32, kind: 'switch' },
  R1: { x: 48, y: 32, kind: 'router' },
  R2: { x: 72, y: 32, kind: 'router' },
  SW2: { x: 92, y: 32, kind: 'switch' },
  H3: { x: 112, y: 14, kind: 'host' },
  SRV: { x: 112, y: 50, kind: 'host' },
}
const LINKS: [string, string][] = [
  ['H1', 'SW1'],
  ['H2', 'SW1'],
  ['SW1', 'R1'],
  ['R1', 'R2'],
  ['R2', 'SW2'],
  ['SW2', 'H3'],
  ['SW2', 'SRV'],
]
const HOSTS = T.hosts.map((h) => h.id)

const nicById = (id: string) => T.nics.find((n) => n.id === id)!
const devOf = (nicId: string) => nicById(nicId).device
const nameOfMac = (mac?: string) => (mac === BROADCAST ? 'broadcast' : (T.nics.find((n) => n.mac === mac)?.id ?? '?'))

/** Jalur gambar sebuah frame: pengirim → (switch) → penerima. */
function framePaths(f: HopFrame): string[][] {
  if (f.kind !== 'data' && f.kind !== 'arp-req' && f.kind !== 'arp-rep') return []
  const sw = T.subnets.find((s) => s.id === f.subnet)?.switch
  const from = devOf(f.from)
  return f.to.map((t) => (sw ? [from, sw, devOf(t)] : [from, devOf(t)]))
}

function TopologyView({ frame, step }: { frame: HopFrame; step: number }) {
  const paths = framePaths(frame)
  const used = new Set(paths.flatMap((p) => p.slice(1).map((d, k) => [p[k], d].sort().join('|'))))
  const active = new Set(paths.flat())
  const at = frame.kind === 'drop' || frame.kind === 'deliver' ? devOf(frame.from) : undefined
  const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const svg = useRef<SVGSVGElement>(null)
  useEffect(() => {
    svg.current?.querySelectorAll('animateMotion').forEach((a) => (a as SVGAnimationElement).beginElement?.())
  }, [step])
  const color = frame.kind === 'data' ? '#fcd34d' : '#38bdf8'

  return (
    <svg ref={svg} viewBox="-4 -2 128 66" className="w-full" role="img" aria-label="Topologi hop-by-hop">
      {/* zona subnet */}
      <rect x={0} y={4} width={38} height={56} rx={3} fill="#0c4a6e22" stroke="#0c4a6e" strokeWidth={0.3} />
      <text x={2} y={8} fontSize={2.6} fill="#7dd3fc">LAN-A 192.168.1.0/24 (privat)</text>
      <rect x={50} y={20} width={20} height={20} rx={3} fill="#33415522" stroke="#334155" strokeWidth={0.3} />
      <text x={60} y={18.5} textAnchor="middle" fontSize={2.4} fill="#94a3b8">WAN 203.0.113.0/24</text>
      <rect x={82} y={4} width={38} height={56} rx={3} fill="#3f621222" stroke="#3f6212" strokeWidth={0.3} />
      <text x={84} y={8} fontSize={2.6} fill="#bef264">LAN-B 198.51.100.0/24</text>

      {LINKS.map(([a, b]) => {
        const on = used.has([a, b].sort().join('|'))
        return (
          <line
            key={`${a}-${b}`}
            x1={DEVICES[a].x}
            y1={DEVICES[a].y}
            x2={DEVICES[b].x}
            y2={DEVICES[b].y}
            stroke={on ? color : '#334155'}
            strokeWidth={on ? 0.9 : 0.5}
          />
        )
      })}

      {Object.entries(DEVICES).map(([id, d]) => {
        const on = active.has(id) || at === id
        const stroke = at === id ? (frame.kind === 'drop' ? '#f43f5e' : '#4ade80') : on ? color : '#64748b'
        const nic = T.nics.filter((n) => n.device === id)
        return (
          <g key={id}>
            {d.kind === 'router' ? (
              <circle cx={d.x} cy={d.y} r={4.5} fill="#0f172a" stroke={stroke} strokeWidth={0.7} />
            ) : d.kind === 'switch' ? (
              <rect x={d.x - 4.5} y={d.y - 2.5} width={9} height={5} rx={1} fill="#0f172a" stroke={stroke} strokeWidth={0.7} />
            ) : (
              <rect x={d.x - 4} y={d.y - 3} width={8} height={6} rx={1} fill="#0f172a" stroke={stroke} strokeWidth={0.7} />
            )}
            <text x={d.x} y={d.y + 1} textAnchor="middle" fontSize={2.6} fontWeight={700} fill="#f1f5f9">
              {id}
            </text>
            {d.kind === 'host' &&
              nic.map((n) => (
                <text key={n.id} x={d.x} y={d.y + 6} textAnchor="middle" fontSize={2.1} fill="#94a3b8">
                  {n.ip}
                </text>
              ))}
            {d.kind === 'router' &&
              nic.map((n, k) => (
                <text
                  key={n.id}
                  x={d.x + (k === 0 ? -5 : 5)}
                  y={d.y + (k === 0 ? -6 : 9)}
                  textAnchor={k === 0 ? 'end' : 'start'}
                  fontSize={2}
                  fill="#94a3b8"
                >
                  {n.id.split('.')[1]} {n.ip}
                </text>
              ))}
          </g>
        )
      })}

      {!reduce &&
        paths.map((p, k) => (
          <circle key={`${step}-${k}`} r={1.6} fill={color}>
            <animateMotion
              dur="1.1s"
              begin="indefinite"
              fill="freeze"
              path={`M ${p.map((d) => `${DEVICES[d].x} ${DEVICES[d].y}`).join(' L ')}`}
            />
          </circle>
        ))}
    </svg>
  )
}

const pk = (p?: Packet, which: 'src' | 'dst' = 'src') =>
  p ? (which === 'src' ? `${p.srcIp}:${p.srcPort}` : `${p.dstIp}:${p.dstPort}`) : ''

function FrameCard({ f }: { f: HopFrame }) {
  const kindLabel: Record<HopFrame['kind'], string> = {
    'arp-req': 'ARP request',
    'arp-rep': 'ARP reply',
    data: 'Frame data',
    drop: 'Paket dibuang',
    deliver: 'Sampai tujuan',
  }
  const tone =
    f.kind === 'drop'
      ? 'border-rose-500/60 bg-rose-950/30'
      : f.kind === 'deliver'
        ? 'border-emerald-500/60 bg-emerald-950/30'
        : f.kind === 'data'
          ? 'border-amber-300/50 bg-slate-900'
          : 'border-sky-500/50 bg-sky-950/30'
  return (
    <div className={`rounded-lg border p-3 ${tone}`}>
      <div className="mb-2 flex flex-wrap items-center gap-2 text-sm">
        <span className="font-semibold text-slate-100">{kindLabel[f.kind]}</span>
        <span className="rounded bg-slate-800 px-1.5 text-xs text-slate-300">{f.leg === 'request' ? 'request' : 'balasan'}</span>
        {f.subnet && <span className="text-xs text-slate-400">di {f.subnet}</span>}
      </div>
      {(f.srcMac || f.packet) && (
        <div className="space-y-1 font-mono text-xs">
          {f.srcMac && (
            <div className="rounded bg-sky-500/10 px-2 py-1 text-sky-200">
              L2 · MAC src {f.srcMac} <span className="text-slate-500">({nameOfMac(f.srcMac)})</span> → dst {f.dstMac}{' '}
              <span className="text-slate-500">({nameOfMac(f.dstMac)})</span>
            </div>
          )}
          {f.kind.startsWith('arp') && (
            <div className="rounded bg-slate-800 px-2 py-1 text-slate-300">ARP · tanya/jawab IP {f.arpTarget}</div>
          )}
          {f.packet && (
            <div className="rounded bg-amber-300/10 px-2 py-1 text-amber-100">
              L3 · IP src {pk(f.packet)} → dst {pk(f.packet, 'dst')} · TTL {f.packet.ttl}
            </div>
          )}
          {f.nat && (
            <div className="rounded bg-fuchsia-500/10 px-2 py-1 text-fuchsia-200">
              NAT · {f.nat.before} → {f.nat.after}
            </div>
          )}
        </div>
      )}
      <p className="mt-2 text-sm leading-relaxed text-slate-200">{f.note}</p>
    </div>
  )
}

export function HopByHopSim() {
  const [src, setSrc] = useState('H1')
  const [dst, setDst] = useState('SRV')
  const [natOn, setNatOn] = useState(true)
  const [arpEmpty, setArpEmpty] = useState(false)
  const [withReply, setWithReply] = useState(true)
  const [index, setIndex] = useState(0)

  const result = useMemo(() => simulate(T, src, dst, { natOn, arpEmpty, withReply }), [src, dst, natOn, arpEmpty, withReply])
  const i = Math.min(index, result.frames.length - 1)
  const f = result.frames[i]
  const reset = () => setIndex(0)
  const log = result.frames.slice(0, i + 1).filter((x) => x.kind === 'data')

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-800 bg-slate-900/40 p-3 text-sm text-slate-300">
        <label className="flex items-center gap-1.5">
          Dari
          <select
            className={sel}
            value={src}
            onChange={(e) => {
              const v = e.target.value
              setSrc(v)
              if (v === dst) setDst(HOSTS.find((h) => h !== v)!)
              reset()
            }}
          >
            {HOSTS.map((h) => (
              <option key={h}>{h}</option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-1.5">
          Ke
          <select className={sel} value={dst} onChange={(e) => (setDst(e.target.value), reset())}>
            {HOSTS.filter((h) => h !== src).map((h) => (
              <option key={h}>{h}</option>
            ))}
          </select>
        </label>
        {[
          { v: natOn, set: setNatOn, label: 'NAT di R1' },
          { v: arpEmpty, set: setArpEmpty, label: 'ARP cache kosong' },
          { v: withReply, set: setWithReply, label: 'Sertakan balasan' },
        ].map((o) => (
          <label key={o.label} className="flex items-center gap-1.5">
            <input type="checkbox" className="accent-amber-300" checked={o.v} onChange={(e) => (o.set(e.target.checked), reset())} />
            {o.label}
          </label>
        ))}
      </div>
      <p className="text-sm text-slate-400">
        Coba: H1 → H2 (satu subnet), H1 → SRV dengan dan tanpa NAT, lalu H3 → H1 waktu NAT nyala. Tanpa NAT, R2 dianggap
        punya rute statis ke LAN-A.
      </p>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]">
        <div className="space-y-3">
          <div className="rounded-lg border border-slate-800 bg-slate-950 p-2">
            <TopologyView frame={f} step={i} />
          </div>
          <Stepper
            index={i}
            count={result.frames.length}
            onChange={setIndex}
            label={`Event ${i + 1}`}
            caption={result.delivered ? undefined : 'Skenario ini berakhir dengan paket dibuang.'}
          />
        </div>
        <div className="min-w-0 space-y-3">
          <FrameCard f={f} />
          {natOn && (
            <div>
              <h3 className="mb-1 text-sm font-semibold text-slate-300">NAT table R1</h3>
              {result.natTable.length === 0 || !result.frames.slice(0, i + 1).some((x) => x.nat) ? (
                <p className="text-xs text-slate-500">(masih kosong)</p>
              ) : (
                <table className="border-collapse">
                  <thead>
                    <tr>
                      <th className={th}>WAN side</th>
                      <th className={th}>LAN side</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.natTable.map((e) => (
                      <tr key={e.wan}>
                        <td className={td}>{e.wan}</td>
                        <td className={td}>{e.lan}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="overflow-x-auto">
        <h3 className="mb-1 text-sm font-semibold text-slate-300">Log per hop (format jawaban soal hop-by-hop)</h3>
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className={th}>#</th>
              <th className={th}>Arah</th>
              <th className={th}>Link</th>
              <th className={th}>MAC src</th>
              <th className={th}>MAC dst</th>
              <th className={th}>IP src</th>
              <th className={th}>IP dst</th>
              <th className={th}>TTL</th>
            </tr>
          </thead>
          <tbody>
            {log.map((x, k) => {
              const prev = log[k - 1]
              const chg = (a?: string, b?: string) => (prev && prev.leg === x.leg && a !== b ? 'text-amber-200 font-bold' : 'text-slate-300')
              return (
                <tr key={k} className={x === f ? 'bg-slate-800/60' : ''}>
                  <td className={td}>{k + 1}</td>
                  <td className={td}>{x.leg === 'request' ? 'req' : 'balas'}</td>
                  <td className={td}>
                    {devOf(x.from)} → {devOf(x.to[0])}
                  </td>
                  <td className={`${td} text-slate-300`}>{nameOfMac(x.srcMac)}</td>
                  <td className={`${td} text-slate-300`}>{nameOfMac(x.dstMac)}</td>
                  <td className={`${td} ${chg(pk(x.packet), pk(prev?.packet))}`}>{pk(x.packet)}</td>
                  <td className={`${td} ${chg(pk(x.packet, 'dst'), pk(prev?.packet, 'dst'))}`}>{pk(x.packet, 'dst')}</td>
                  <td className={`${td} text-slate-300`}>{x.packet?.ttl}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
        <p className="mt-1 text-xs text-slate-500">
          MAC selalu ganti tiap link (hop-by-hop). IP cuma berubah di NAT (kuning). Switch ga kelihatan di tabel karena ga
          punya alamat dan ga nyentuh frame.
        </p>
      </div>
    </div>
  )
}
