import { useMemo, useState } from 'react'
import { Stepper } from '../components/Stepper'
import { blockFor, intToIp, maskOf, vlsm, type SubnetReq } from '../sim/vlsm'

const inp = 'rounded-md border border-slate-700 bg-slate-900 px-2 py-1 font-mono text-sm text-slate-100'
const th = 'border border-slate-700 bg-slate-800 px-2 py-1 text-left font-semibold text-slate-200'
const td = 'border border-slate-800 px-2 py-1 font-mono text-xs'
const COLORS = ['#38bdf8', '#fcd34d', '#4ade80', '#c084fc', '#fb923c', '#f472b6', '#2dd4bf', '#a3e635', '#f87171', '#818cf8']

const PRESETS: { name: string; cidr: string; reqs: SubnetReq[] }[] = [
  {
    name: 'Kampus kecil',
    cidr: '172.16.0.0/20',
    reqs: [
      { name: 'Tamu', hosts: 25 },
      { name: 'Lab', hosts: 300 },
      { name: 'Link1', hosts: 2 },
      { name: 'Kantor', hosts: 120 },
      { name: 'Gudang', hosts: 60 },
      { name: 'Link2', hosts: 2 },
    ],
  },
  {
    name: 'Jebakan pas-pasan',
    cidr: '10.8.0.0/21',
    reqs: [
      { name: 'Server', hosts: 254 },
      { name: 'Staf', hosts: 256 },
      { name: 'Wifi', hosts: 62 },
      { name: 'CCTV', hosts: 64 },
      { name: 'Printer', hosts: 6 },
      { name: 'Admin', hosts: 7 },
    ],
  },
  {
    name: 'Ga muat',
    cidr: '192.168.10.0/24',
    reqs: [
      { name: 'A', hosts: 100 },
      { name: 'B', hosts: 60 },
      { name: 'C', hosts: 50 },
      { name: 'D', hosts: 2 },
    ],
  },
]

/** Tampilin ip, oktet yang ga berubah dari base dibuat redup biar mata fokus ke bagian yang beda. */
function Ip({ v, base }: { v: number; base: number }) {
  const a = intToIp(v).split('.')
  const b = intToIp(base).split('.')
  let same = 0
  while (same < 2 && a[same] === b[same]) same++
  return (
    <>
      <span className="text-slate-500">{a.slice(0, same).join('.')}.</span>
      {a.slice(same).join('.')}
    </>
  )
}

export function VlsmSim() {
  const [cidr, setCidr] = useState(PRESETS[0].cidr)
  const [reqs, setReqs] = useState<SubnetReq[]>(PRESETS[0].reqs)
  const [index, setIndex] = useState(0)
  const res = useMemo(() => vlsm(cidr, reqs.filter((r) => r.name.trim() && r.hosts > 0)), [cidr, reqs])
  const steps = res ? res.allocs.length + res.failed.length + 1 : 1
  const i = Math.min(index, steps - 1)
  const shown = res ? res.allocs.slice(0, Math.max(0, i)) : []
  const cur = res && i > 0 ? res.allocs[i - 1] : undefined
  const curFailed = res && i > res.allocs.length ? res.failed[i - res.allocs.length - 1] : undefined
  const update = (k: number, patch: Partial<SubnetReq>) => setReqs((rs) => rs.map((r, j) => (j === k ? { ...r, ...patch } : r)))

  let caption = ''
  if (res && i === 0) {
    caption = `Blok induk ${intToIp(res.base)}/${res.basePrefix} punya ${res.total} alamat. Langkah 1: tiap subnet butuh host + 2 (network + broadcast), dibulatkan ke pangkat 2. Langkah 2: urutkan dari blok terbesar. Langkah 3: alokasi berurutan dari alamat paling awal.`
  } else if (cur) {
    const b = blockFor(cur.hosts)
    caption = `${cur.name}: ${cur.hosts} host + 2 = ${cur.hosts + 2} → blok ${b.size} alamat (2^${32 - b.prefix}) → /${b.prefix}. Mulai di ${intToIp(cur.network)}${
      cur.skipped ? ` (loncat ${cur.skipped} alamat biar kelipatan ${cur.size})` : `, udah kelipatan ${cur.size}`
    }. Broadcast = network + ${cur.size} − 1 = ${intToIp(cur.broadcast)}.`
  } else if (curFailed) {
    caption = `${curFailed.name} (${curFailed.hosts} host, butuh ${blockFor(curFailed.hosts).size} alamat) ga muat lagi di sisa blok. Blok induknya kekecilan atau kebutuhannya harus dikurangi.`
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-800 bg-slate-900/40 p-3 text-sm text-slate-300">
        <label className="flex items-center gap-1.5">
          Blok induk <input className={`${inp} w-40`} value={cidr} onChange={(e) => (setCidr(e.target.value), setIndex(0))} />
        </label>
        <span className="flex gap-1">
          {PRESETS.map((p) => (
            <button
              key={p.name}
              onClick={() => (setCidr(p.cidr), setReqs(p.reqs), setIndex(0))}
              className="rounded-md border border-slate-700 px-2 py-1 text-xs text-slate-300 hover:border-amber-300"
            >
              {p.name}
            </button>
          ))}
        </span>
      </div>

      <div className="grid gap-4 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-slate-300">Kebutuhan (urutan bebas)</h3>
          {reqs.map((r, k) => (
            <div key={k} className="flex items-center gap-1.5">
              <input className={`${inp} w-28`} value={r.name} onChange={(e) => (update(k, { name: e.target.value }), setIndex(0))} aria-label="Nama subnet" />
              <input
                type="number"
                className={`${inp} w-20`}
                value={r.hosts}
                onChange={(e) => (update(k, { hosts: Math.max(0, Math.floor(Number(e.target.value) || 0)) }), setIndex(0))}
                aria-label="Jumlah host"
              />
              <span className="w-12 font-mono text-xs text-slate-500">{r.hosts > 0 ? `/${blockFor(r.hosts).prefix}` : ''}</span>
              <button className="text-slate-500 hover:text-rose-300" onClick={() => (setReqs((rs) => rs.filter((_, j) => j !== k)), setIndex(0))} aria-label="Hapus">
                ✕
              </button>
            </div>
          ))}
          <button
            className="rounded-md border border-slate-700 px-2.5 py-1 text-sm text-slate-200 hover:border-amber-300"
            onClick={() => (setReqs((rs) => [...rs, { name: `Net${rs.length + 1}`, hosts: 10 }]), setIndex(0))}
          >
            + Subnet
          </button>
          <p className="text-xs text-slate-500">Link antar router isi 2 host (jadi /30).</p>
        </div>

        <div className="min-w-0 space-y-3">
          {!res ? (
            <p className="rounded-md border border-rose-500/50 bg-rose-950/30 p-3 text-sm text-rose-200">
              Format blok induk harus a.b.c.d/x dengan x antara 8 dan 30, misal 172.16.0.0/20.
            </p>
          ) : (
            <>
              {res.problems.map((p) => (
                <p key={p} className="text-xs text-amber-300">
                  {p}
                </p>
              ))}
              {/* bar ruang alamat */}
              <div>
                <div className="relative h-8 overflow-hidden rounded border border-slate-700 bg-slate-900">
                  {shown.map((a, k) => (
                    <div
                      key={a.name + k}
                      title={`${a.name} ${intToIp(a.network)}/${a.prefix}`}
                      className="absolute top-0 h-full border-r border-slate-950"
                      style={{
                        left: `${((a.network - res.base) / res.total) * 100}%`,
                        width: `${(a.size / res.total) * 100}%`,
                        background: COLORS[k % COLORS.length],
                        opacity: a === cur ? 1 : 0.55,
                      }}
                    />
                  ))}
                </div>
                <div className="mt-1 flex justify-between font-mono text-[10px] text-slate-500">
                  <span>{intToIp(res.base)}</span>
                  <span>{intToIp(res.base + res.total - 1)}</span>
                </div>
              </div>
              <Stepper index={i} count={steps} onChange={setIndex} label={i === 0 ? 'Mulai' : `Langkah ${i}`} caption={caption} />
              <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead>
                    <tr>
                      <th className={th}>Subnet</th>
                      <th className={th}>Host</th>
                      <th className={th}>Blok</th>
                      <th className={th}>Prefix / mask</th>
                      <th className={th}>Network</th>
                      <th className={th}>First</th>
                      <th className={th}>Last</th>
                      <th className={th}>Broadcast</th>
                    </tr>
                  </thead>
                  <tbody>
                    {shown.map((a, k) => (
                      <tr key={a.name + k} className={a === cur ? 'bg-slate-800/70' : ''}>
                        <td className={td}>
                          <span className="mr-1.5 inline-block h-2 w-2 rounded-full" style={{ background: COLORS[k % COLORS.length] }} />
                          {a.name}
                        </td>
                        <td className={td}>{a.hosts}</td>
                        <td className={td}>{a.size}</td>
                        <td className={td}>
                          /{a.prefix} <span className="text-slate-500">{maskOf(a.prefix)}</span>
                        </td>
                        <td className={`${td} text-amber-200`}>
                          <Ip v={a.network} base={res.base} />
                        </td>
                        <td className={td}>
                          <Ip v={a.first} base={res.base} />
                        </td>
                        <td className={td}>
                          <Ip v={a.last} base={res.base} />
                        </td>
                        <td className={td}>
                          <Ip v={a.broadcast} base={res.base} />
                        </td>
                      </tr>
                    ))}
                    {i > res.allocs.length &&
                      res.failed.slice(0, i - res.allocs.length).map((f) => (
                        <tr key={'x' + f.name}>
                          <td className={`${td} text-rose-300`}>{f.name}</td>
                          <td className={td}>{f.hosts}</td>
                          <td className={`${td} text-rose-300`} colSpan={6}>
                            ga muat
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
              {i === steps - 1 && (
                <p className="text-sm text-slate-300">
                  Terpakai {res.used} dari {res.total} alamat, sisa <b className="text-amber-200">{res.total - res.used}</b> alamat
                  {res.allocs.length > 0 && (
                    <>
                      , alamat bebas berikutnya mulai {intToIp(res.allocs.at(-1)!.broadcast + 1)}
                    </>
                  )}
                  . Kalau soal nanya "sisa alamat", biasanya yang dihitung alamat, bukan host bersih (cek kalimat soalnya).
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
