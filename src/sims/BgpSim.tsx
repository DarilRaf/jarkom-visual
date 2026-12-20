import { useMemo, useState } from 'react'
import { Stepper } from '../components/Stepper'
import { BGP_TOPO, runBgp } from '../sim/bgp'

const T = BGP_TOPO
const sel = 'rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-sm text-slate-100'
const th = 'border border-slate-700 bg-slate-800 px-2 py-1 text-left font-semibold text-slate-200'
const td = 'border border-slate-800 px-2 py-1 font-mono text-xs'
const REL_LABEL = { customer: 'customer', peer: 'peer', provider: 'provider', self: 'sendiri' } as const

export function BgpSim() {
  const [origin, setOrigin] = useState('W')
  const [policy, setPolicy] = useState(true)
  const [index, setIndex] = useState(0)
  const rounds = useMemo(() => runBgp(T, origin, { policy }), [origin, policy])
  const i = Math.min(index, rounds.length - 1)
  const r = rounds[i]
  const reset = () => setIndex(0)

  const msgKey = (a: string, b: string) => `${a}>${b}`
  const sent = new Map(r.messages.map((m) => [msgKey(m.from, m.to), m]))
  const blocked = new Map(r.blocked.map((b) => [msgKey(b.from, b.to), b]))

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-800 bg-slate-900/40 p-3 text-sm text-slate-300">
        <label className="flex items-center gap-1.5">
          Prefix asal (origin)
          <select className={sel} value={origin} onChange={(e) => (setOrigin(e.target.value), reset())}>
            {T.ases.map((a) => (
              <option key={a} value={a}>
                AS {a}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-1.5">
          <input type="checkbox" className="accent-amber-300" checked={policy} onChange={(e) => (setPolicy(e.target.checked), reset())} />
          Policy customer/provider/peer
        </label>
      </div>
      <p className="text-sm text-slate-400">
        A, B, C itu provider besar yang saling peering. W customer A, Y customer C, X customer B <i>dan</i> C (dual-homed). Matiin
        policy buat lihat apa yang terjadi kalau semua AS ngiklanin semua rute: B jadi transit gratis antar peer, X jadi
        transit antara B dan C.
      </p>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]">
        <div className="space-y-3">
          <div className="rounded-lg border border-slate-800 bg-slate-950 p-2">
            <svg viewBox="-4 2 108 62" className="w-full" role="img" aria-label="Topologi AS">
              <defs>
                <marker id="bgp-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                  <path d="M0 0 L10 5 L0 10 z" fill="#fcd34d" />
                </marker>
                <marker id="bgp-arrow-r" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                  <path d="M0 0 L10 5 L0 10 z" fill="#f43f5e" />
                </marker>
              </defs>
              {T.links.map((l) => {
                const [x1, y1] = T.pos[l.a]
                const [x2, y2] = T.pos[l.b]
                return (
                  <line
                    key={`${l.a}-${l.b}`}
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke={l.type === 'peer' ? '#64748b' : '#475569'}
                    strokeWidth={0.5}
                    strokeDasharray={l.type === 'peer' ? '1.5 1' : undefined}
                  />
                )
              })}
              {/* pesan UPDATE ronde ini */}
              {[...sent.values(), ...[...blocked.values()].map((b) => ({ ...b, blocked: true as const }))].map((m) => {
                const [x1, y1] = T.pos[m.from]
                const [x2, y2] = T.pos[m.to]
                const dx = x2 - x1
                const dy = y2 - y1
                const len = Math.hypot(dx, dy)
                const ox = (-dy / len) * 1.6
                const oy = (dx / len) * 1.6
                const isBlocked = 'blocked' in m
                const rejected = !isBlocked && !(m as { accepted: boolean }).accepted
                const s = 5 / len
                return (
                  <line
                    key={`m-${m.from}-${m.to}`}
                    x1={x1 + dx * s + ox}
                    y1={y1 + dy * s + oy}
                    x2={x2 - dx * s + ox}
                    y2={y2 - dy * s + oy}
                    stroke={isBlocked || rejected ? '#f43f5e' : '#fcd34d'}
                    strokeWidth={0.7}
                    strokeDasharray={isBlocked ? '1 1' : undefined}
                    markerEnd={`url(#${isBlocked || rejected ? 'bgp-arrow-r' : 'bgp-arrow'})`}
                  />
                )
              })}
              {T.ases.map((a) => {
                const [x, y] = T.pos[a]
                const best = r.best[a]
                const changed = r.changed.includes(a)
                return (
                  <g key={a}>
                    <circle
                      cx={x}
                      cy={y}
                      r={4.6}
                      fill={a === origin ? '#fcd34d' : '#0f172a'}
                      stroke={changed ? '#fcd34d' : best ? '#38bdf8' : '#64748b'}
                      strokeWidth={changed ? 0.9 : 0.5}
                    />
                    <text x={x} y={y + 1.2} textAnchor="middle" fontSize={3.4} fontWeight={700} fill={a === origin ? '#020617' : '#f1f5f9'}>
                      {a}
                    </text>
                    <text x={x} y={y + 8} textAnchor="middle" fontSize={2.3} fill="#94a3b8">
                      {a === origin ? 'origin' : best ? best.path.join(' ') : '–'}
                    </text>
                  </g>
                )
              })}
            </svg>
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-400">
            <span>garis penuh: provider (atas) – customer (bawah)</span>
            <span>putus-putus: peer</span>
            <span className="text-amber-300">→ UPDATE dikirim</span>
            <span className="text-rose-300">⇢ ditahan policy / ditolak (loop)</span>
            <span>teks kecil = AS-PATH terbaik</span>
          </div>
          <Stepper index={i} count={rounds.length} onChange={setIndex} label={`Ronde ${r.round}`} caption={r.note} />
        </div>

        <div className="min-w-0 space-y-3">
          {r.messages.length + r.blocked.length > 0 && (
            <div className="space-y-1 text-xs">
              <h3 className="text-sm font-semibold text-slate-300">Pesan ronde ini</h3>
              {r.messages.map((m) => (
                <div key={`${m.from}-${m.to}`} className={`rounded px-2 py-1 font-mono ${m.accepted ? 'bg-amber-300/10 text-amber-100' : 'bg-rose-500/10 text-rose-200'}`}>
                  {m.from} → {m.to}: UPDATE "{m.path.join(' ')}"{m.reason ? ` · ${m.reason}` : ''}
                </div>
              ))}
              {r.blocked.map((b) => (
                <div key={`b-${b.from}-${b.to}`} className="rounded bg-rose-500/10 px-2 py-1 text-rose-200">
                  {b.from} ⇢ {b.to} ditahan: {b.reason}
                </div>
              ))}
            </div>
          )}
          <div className="overflow-x-auto">
            <h3 className="mb-1 text-sm font-semibold text-slate-300">Rute ke prefix {origin} di tiap AS</h3>
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  <th className={th}>AS</th>
                  <th className={th}>Terbaik (AS-PATH)</th>
                  <th className={th}>Dari</th>
                  <th className={th}>Local pref</th>
                  <th className={th}>Alternatif</th>
                </tr>
              </thead>
              <tbody>
                {T.ases.map((a) => {
                  const best = r.best[a]
                  const alts = r.ribIn[a].filter((x) => x !== undefined && best && x.from !== best.from)
                  return (
                    <tr key={a} className={r.changed.includes(a) && r.round > 0 ? 'bg-amber-300/10' : ''}>
                      <td className={`${td} font-bold`}>{a}</td>
                      <td className={td}>{best ? (best.rel === 'self' ? '(prefix sendiri)' : best.path.join(' ')) : '–'}</td>
                      <td className={td}>{best && best.rel !== 'self' ? `${best.from} (${REL_LABEL[best.rel]})` : ''}</td>
                      <td className={td}>{best && best.rel !== 'self' ? best.localPref : ''}</td>
                      <td className={`${td} text-slate-500`}>
                        {alts.map((x) => `${x.path.join(' ')} [${REL_LABEL[x.rel]}, ${x.localPref}]`).join('; ')}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <div className="rounded-lg border border-slate-800 p-3 text-xs leading-relaxed text-slate-400">
            Urutan pilih rute: <b className="text-slate-300">local pref</b> paling tinggi (policy: customer 100 &gt; peer 90 &gt;
            provider 80, soalnya customer bayar kita) → <b className="text-slate-300">AS-PATH terpendek</b> → tie-break nama
            tetangga. Hot potato (NEXT-HOP terdekat di dalam AS) ga ditampilin di sini karena tiap AS digambar sebagai satu titik.
          </div>
        </div>
      </div>
    </div>
  )
}
