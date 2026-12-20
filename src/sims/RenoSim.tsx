import { useMemo, useState } from 'react'
import { Stepper } from '../components/Stepper'
import { renoTrace, type RenoEvent, type RenoRow } from '../sim/reno'

const inp = 'w-16 rounded-md border border-slate-700 bg-slate-900 px-2 py-1 font-mono text-sm text-slate-100'
const sel = 'rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-sm text-slate-100'
const th = 'border border-slate-700 bg-slate-800 px-2 py-1 text-left font-semibold text-slate-200'
const td = 'border border-slate-800 px-2 py-1 font-mono text-xs'

const STATE_COLOR = { SS: '#38bdf8', CA: '#fcd34d', FR: '#c084fc' } as const
const STATE_NAME = { SS: 'Slow start', CA: 'Congestion avoidance', FR: 'Fast recovery' } as const

const PRESETS: { name: string; cwnd0: number; ssthresh0: number; rounds: number; events: Record<number, RenoEvent> }[] = [
  { name: '3 dupACK sekali', cwnd0: 1, ssthresh0: 8, rounds: 14, events: { 9: 'dup3' } },
  { name: 'Timeout lalu 3 dupACK', cwnd0: 1, ssthresh0: 16, rounds: 22, events: { 7: 'timeout', 16: 'dup3' } },
  { name: 'Gergaji AIMD', cwnd0: 1, ssthresh0: 6, rounds: 26, events: { 8: 'dup3', 15: 'dup3', 22: 'dup3' } },
]

function intervals(rows: RenoRow[]) {
  const out: { state: RenoRow['state']; from: number; to: number }[] = []
  for (const r of rows) {
    const last = out.at(-1)
    if (last && last.state === r.state) last.to = r.round
    else out.push({ state: r.state, from: r.round, to: r.round })
  }
  return out
}

function Chart({ rows, cur, onPick }: { rows: RenoRow[]; cur: number; onPick: (round: number) => void }) {
  const W = 120
  const H = 52
  const pad = { l: 8, r: 3, t: 4, b: 7 }
  const maxY = Math.max(4, ...rows.map((r) => Math.max(r.cwnd, r.ssthresh))) + 1
  const x = (round: number) => pad.l + ((round - 1) / Math.max(1, rows.length - 1)) * (W - pad.l - pad.r)
  const y = (v: number) => H - pad.b - (v / maxY) * (H - pad.t - pad.b)
  const ticks = Array.from({ length: 5 }, (_, k) => Math.round((maxY * k) / 4))
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Grafik cwnd per ronde">
      {ticks.map((t) => (
        <g key={t}>
          <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke="#1e293b" strokeWidth={0.2} />
          <text x={pad.l - 1} y={y(t) + 0.7} fontSize={2} textAnchor="end" fill="#64748b">
            {t}
          </text>
        </g>
      ))}
      {/* ssthresh bertingkat */}
      <polyline
        points={rows
          .map((r) => {
            const h = (x(2) - x(1)) / 2
            return `${Math.max(pad.l, x(r.round) - h)},${y(r.ssthresh)} ${Math.min(W - pad.r, x(r.round) + h)},${y(r.ssthresh)}`
          })
          .join(' ')}
        fill="none"
        stroke="#f43f5e"
        strokeWidth={0.35}
        strokeDasharray="1 0.8"
      />
      {rows.slice(1).map((r, k) => (
        <line
          key={r.round}
          x1={x(rows[k].round)}
          y1={y(rows[k].cwnd)}
          x2={x(r.round)}
          y2={y(r.cwnd)}
          stroke={STATE_COLOR[rows[k].state]}
          strokeWidth={0.5}
        />
      ))}
      {rows.map((r, k) => (
        <g key={r.round} onClick={() => onPick(r.round)} className="cursor-pointer">
          <rect x={x(r.round) - 1.5} y={pad.t} width={3} height={H - pad.t - pad.b} fill="transparent" />
          <circle
            cx={x(r.round)}
            cy={y(r.cwnd)}
            r={k === cur ? 1.3 : 0.8}
            fill={STATE_COLOR[r.state]}
            stroke={k === cur ? '#f8fafc' : 'none'}
            strokeWidth={0.4}
          />
          {r.event && (
            <text x={x(r.round)} y={y(r.cwnd) - 2} fontSize={2.2} textAnchor="middle" fill={r.event === 'timeout' ? '#f43f5e' : '#c084fc'}>
              {r.event === 'timeout' ? 'TO' : '3d'}
            </text>
          )}
          <text x={x(r.round)} y={H - 3} fontSize={1.8} textAnchor="middle" fill={k === cur ? '#fcd34d' : '#64748b'}>
            {r.round}
          </text>
        </g>
      ))}
      <text x={W - pad.r} y={H - 0.5} fontSize={2} textAnchor="end" fill="#94a3b8">
        ronde transmisi →
      </text>
    </svg>
  )
}

export function RenoSim() {
  const [variant, setVariant] = useState<'reno' | 'tahoe'>('reno')
  const [frSimple, setFrSimple] = useState(false)
  const [ssCap, setSsCap] = useState(false)
  const [deflate, setDeflate] = useState(false)
  const [cwnd0, setCwnd0] = useState(PRESETS[0].cwnd0)
  const [ssthresh0, setSsthresh0] = useState(PRESETS[0].ssthresh0)
  const [rounds, setRounds] = useState(PRESETS[0].rounds)
  const [events, setEvents] = useState<Record<number, RenoEvent>>(PRESETS[0].events)
  const [index, setIndex] = useState(0)
  const rows = useMemo(
    () => renoTrace({ variant, cwnd0, ssthresh0, rounds, events, frSimple, ssCap, deflate }),
    [variant, cwnd0, ssthresh0, rounds, events, frSimple, ssCap, deflate],
  )
  const i = Math.min(index, rows.length - 1)
  const row = rows[i]
  const cycle = (round: number) => {
    setEvents((ev) => {
      const next = { ...ev }
      if (!ev[round]) next[round] = 'dup3'
      else if (ev[round] === 'dup3') next[round] = 'timeout'
      else delete next[round]
      return next
    })
    setIndex(round - 1)
  }
  const num = (set: (v: number) => void, min: number, max: number) => (e: React.ChangeEvent<HTMLInputElement>) =>
    set(Math.min(max, Math.max(min, Math.floor(Number(e.target.value) || min))))

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-800 bg-slate-900/40 p-3 text-sm text-slate-300">
        <label className="flex items-center gap-1.5">
          Varian
          <select className={sel} value={variant} onChange={(e) => setVariant(e.target.value as 'reno' | 'tahoe')}>
            <option value="reno">TCP Reno</option>
            <option value="tahoe">TCP Tahoe</option>
          </select>
        </label>
        <label className="flex items-center gap-1.5">
          cwnd awal <input type="number" className={inp} value={cwnd0} onChange={num(setCwnd0, 1, 64)} />
        </label>
        <label className="flex items-center gap-1.5">
          ssthresh awal <input type="number" className={inp} value={ssthresh0} onChange={num(setSsthresh0, 2, 64)} />
        </label>
        <label className="flex items-center gap-1.5">
          ronde <input type="number" className={inp} value={rounds} onChange={num(setRounds, 4, 40)} />
        </label>
        <select
          className={sel}
          value=""
          onChange={(e) => {
            const p = PRESETS[Number(e.target.value)]
            if (!p) return
            setCwnd0(p.cwnd0)
            setSsthresh0(p.ssthresh0)
            setRounds(p.rounds)
            setEvents(p.events)
            setIndex(0)
          }}
        >
          <option value="">Contoh…</option>
          {PRESETS.map((p, k) => (
            <option key={p.name} value={k}>
              {p.name}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-1.5" title="Gaya sebagian cheatsheet: dobel yang kelewat ssthresh dipotong jadi ssthresh">
          <input type="checkbox" className="accent-amber-300" checked={ssCap} onChange={(e) => setSsCap(e.target.checked)} />
          Slow start berhenti di ssthresh
        </label>
        {variant === 'reno' && (
          <label className="flex items-center gap-1.5" title="FSM slide 24: ACK baru pertama setelah fast recovery bikin cwnd = ssthresh">
            <input type="checkbox" className="accent-amber-300" checked={deflate} disabled={frSimple} onChange={(e) => setDeflate(e.target.checked)} />
            Keluar FR: cwnd = ssthresh (FSM)
          </label>
        )}
        {variant === 'reno' && (
          <label className="flex items-center gap-1.5" title="Beberapa grafik buku langsung nurunin cwnd ke ssthresh tanpa nampilin +3">
            <input type="checkbox" className="accent-amber-300" checked={frSimple} onChange={(e) => setFrSimple(e.target.checked)} />
            Tanpa +3 (cwnd langsung = ssthresh)
          </label>
        )}
      </div>
      <p className="text-sm text-slate-400">
        Satuan MSS. <b className="text-slate-300">Klik ronde di grafik</b> buat masang kejadian loss di window ronde itu:
        sekali = 3 dupACK, dua kali = timeout, tiga kali = hapus. Default-nya konvensi grafik slide 25 yang dipakai kunci
        latihan SCeLE (TCP-3): slow start tetap dobel walau lewat ssthresh, dan habis fast recovery cwnd lanjut + 1. Tiap
        soal bisa beda konvensi, jadi ikuti petunjuk soal kalau ada.
      </p>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <div className="space-y-3">
          <div className="rounded-lg border border-slate-800 bg-slate-950 p-2">
            <Chart rows={rows} cur={i} onPick={cycle} />
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
            {(['SS', 'CA', 'FR'] as const).map((s) => (
              <span key={s} style={{ color: STATE_COLOR[s] }}>
                ● {STATE_NAME[s]}
              </span>
            ))}
            <span className="text-rose-400">- - ssthresh</span>
            <span className="text-slate-400">3d = 3 dupACK, TO = timeout</span>
          </div>
          <Stepper
            index={i}
            count={rows.length}
            onChange={setIndex}
            label={`Ronde ${row.round}: ${STATE_NAME[row.state]}, cwnd ${row.cwnd}, ssthresh ${row.ssthresh}`}
            caption={row.note}
          />
        </div>
        <div className="min-w-0 space-y-3">
          <div className="max-h-96 overflow-auto">
            <table className="w-full border-collapse">
              <thead className="sticky top-0">
                <tr>
                  <th className={th}>Ronde</th>
                  <th className={th}>Fase</th>
                  <th className={th}>cwnd</th>
                  <th className={th}>ssthresh</th>
                  <th className={th}>Kejadian</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, k) => (
                  <tr key={r.round} onClick={() => setIndex(k)} className={`cursor-pointer ${k === i ? 'bg-slate-800/70' : 'hover:bg-slate-900'}`}>
                    <td className={td}>{r.round}</td>
                    <td className={td} style={{ color: STATE_COLOR[r.state] }}>
                      {r.state}
                    </td>
                    <td className={td}>{r.cwnd}</td>
                    <td className={td}>{r.ssthresh}</td>
                    <td className={`${td} ${r.event === 'timeout' ? 'text-rose-300' : 'text-purple-300'}`}>
                      {r.event === 'timeout' ? 'timeout' : r.event === 'dup3' ? '3 dupACK' : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="rounded-lg border border-slate-800 p-3 text-xs text-slate-300">
            <div className="mb-1 font-semibold">Interval tiap fase (format jawaban "ronde berapa saja slow start?")</div>
            <div className="flex flex-wrap gap-1.5 font-mono">
              {intervals(rows).map((v) => (
                <span key={v.from} className="rounded border border-slate-800 px-1.5 py-0.5" style={{ color: STATE_COLOR[v.state] }}>
                  {v.state} [{v.from}{v.to !== v.from ? `–${v.to}` : ''}]
                </span>
              ))}
            </div>
          </div>
          <div className="rounded-lg border border-slate-800 p-3 text-xs leading-relaxed text-slate-400">
            Soal essay versi per segmen (seq, ACK kumulatif, delayed ACK) tetap pakai aturan yang sama, cuma dicatat per ACK, bukan
            per ronde. Di slow start cwnd + 1 MSS tiap ACK baru (efeknya dobel per ronde), di CA + MSS·MSS/cwnd tiap ACK (efeknya +1
            per ronde). Retransmit selalu segmen terkecil yang belum di-ACK.
          </div>
        </div>
      </div>
    </div>
  )
}
