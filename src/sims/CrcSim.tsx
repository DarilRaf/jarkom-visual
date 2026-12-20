import { useMemo, useState } from 'react'
import { Stepper } from '../components/Stepper'
import { crcReceiver, crcSender, flipBits, isBits } from '../sim/crc'

const inp = 'rounded-md border-2 border-ink bg-card px-2 py-0.5 font-mono text-sm text-ink'

const PRESETS = [
  { d: '101110', g: '1001' },
  { d: '110101', g: '1011' },
  { d: '1101011011', g: '10011' },
]

/** Tampilan pembagian panjang ala kertas: tiap baris digeser sesuai posisi. */
function LongDivision({ dividend, rows, upto, g }: { dividend: string; rows: ReturnType<typeof crcSender>['rows']; upto: number; g: string }) {
  const shown = rows.slice(0, upto + 1)
  const q = shown.map((r) => r.qbit).join('')
  const pad = (n: number) => '\u00a0'.repeat(n)
  return (
    <div className="overflow-x-auto zine-card p-3 font-mono text-sm leading-6">
      <div className="text-muted">
        {pad(g.length + 3 + g.length - 1)}
        <span className="text-emerald-800">{q}</span>
        <span className="text-faint">{'·'.repeat(rows.length - shown.length)}</span>
        <span className="ml-3 text-xs text-faint">← hasil bagi (ga dipakai)</span>
      </div>
      <div>
        <span className="text-sky-800">{g}</span> ) <span className="text-ink">{dividend}</span>
      </div>
      {shown.map((r, k) => {
        const last = k === shown.length - 1
        return (
          <div key={r.pos} className={last ? 'rounded bg-wash' : ''}>
            <div className="text-ink-2">
              {pad(g.length + 3 + r.pos)}
              {r.window}
            </div>
            <div className={r.qbit === '1' ? 'text-sky-800' : 'text-faint'}>
              {pad(g.length + 1 + r.pos)}⊕ {r.divisor}
              {last && <span className="ml-3 font-sans text-xs text-muted">{r.qbit === '1' ? 'bit depan 1 → XOR dengan G' : 'bit depan 0 → XOR dengan 0000'}</span>}
            </div>
            <div className="text-accent">
              {pad(g.length + 3 + r.pos)}
              <span className="text-faint">{r.result[0]}</span>
              {r.result.slice(1)}
              {k < shown.length - 1 || shown.length < rows.length ? (
                <span className="text-faint">{dividend[r.pos + g.length] ? ` ↓${dividend[r.pos + g.length]}` : ''}</span>
              ) : null}
            </div>
          </div>
        )
      })}
    </div>
  )
}

export function CrcSim() {
  const [d, setD] = useState(PRESETS[0].d)
  const [g, setG] = useState(PRESETS[0].g)
  const [mode, setMode] = useState<'kirim' | 'terima'>('kirim')
  const [flips, setFlips] = useState<number[]>([])
  const [index, setIndex] = useState(0)
  const valid = isBits(d) && isBits(g) && g.length >= 2 && g[0] === '1' && d.length <= 24 && g.length <= 9
  const sender = useMemo(() => (valid ? crcSender(d, g) : undefined), [d, g, valid])
  const received = sender ? flipBits(sender.codeword, flips) : ''
  const receiver = useMemo(() => (sender ? crcReceiver(received, g) : undefined), [sender, received, g])
  const res = mode === 'kirim' ? sender : receiver
  const i = res ? Math.min(index, res.rows.length - 1) : 0
  const done = res && i === res.rows.length - 1
  const r = g.length - 1

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3 zine-card p-3 text-sm text-ink-2">
        <label className="flex items-center gap-1.5">
          D (data)
          <input className={`${inp} w-44`} value={d} onChange={(e) => (setD(e.target.value.trim()), setIndex(0), setFlips([]))} />
        </label>
        <label className="flex items-center gap-1.5">
          G (generator)
          <input className={`${inp} w-24`} value={g} onChange={(e) => (setG(e.target.value.trim()), setIndex(0), setFlips([]))} />
        </label>
        <span className="flex gap-1">
          {PRESETS.map((p) => (
            <button
              key={p.d + p.g}
              onClick={() => (setD(p.d), setG(p.g), setIndex(0), setFlips([]))}
              className="zine-btn bg-card px-2 py-1 font-mono text-xs text-ink-2 hover:border-ink"
            >
              {p.d} / {p.g}
            </button>
          ))}
        </span>
        <div className="flex gap-1" role="tablist">
          {(['kirim', 'terima'] as const).map((m) => (
            <button
              key={m}
              role="tab"
              aria-selected={mode === m}
              onClick={() => (setMode(m), setIndex(0))}
              className={`rounded-md border-2 px-3 py-0.5 font-bold ${mode === m ? 'border-ink bg-hi text-ink shadow-[2px_2px_0_0_var(--color-ink)]' : 'border-transparent text-ink-2 hover:border-ink hover:bg-card'}`}
            >
              {m === 'kirim' ? 'Pengirim (hitung R)' : 'Penerima (cek)'}
            </button>
          ))}
        </div>
      </div>

      {!valid || !sender || !res ? (
        <p className="rounded-md border-2 border-ink bg-rose-100 p-3 text-sm text-rose-800">
          D dan G harus berisi 0/1 aja, G minimal 2 bit dan diawali 1. Biar muat di layar: D maksimal 24 bit, G maksimal 9 bit.
        </p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          <div className="min-w-0 space-y-3">
            <Stepper
              index={i}
              count={res.rows.length}
              onChange={setIndex}
              label={`Langkah XOR ${i + 1}`}
              caption={
                mode === 'kirim'
                  ? `G punya ${g.length} bit, jadi r = ${r}. Tambah ${r} nol di belakang D, lalu bagi pakai XOR. Tiap langkah: lihat bit paling depan jendela, kalau 1 XOR dengan G, kalau 0 XOR dengan nol. Turunin bit berikutnya.`
                  : `Penerima bagi seluruh <D,R> yang diterima dengan G yang sama. Sisa 0 berarti ga ada error yang ketahuan.`
              }
            />
            <LongDivision dividend={res.dividend} rows={res.rows} upto={i} g={g} />
          </div>
          <div className="min-w-0 space-y-3">
            {mode === 'kirim' ? (
              <div className="space-y-2 zine-card p-3 text-sm">
                <div className="font-mono text-ink-2">
                  D·2<sup>r</sup> = {d}
                  <span className="text-faint">{'0'.repeat(r)}</span>
                </div>
                {done ? (
                  <>
                    <div className="font-mono text-accent">R = {sender.remainder}</div>
                    <div className="font-mono text-ink">
                      Dikirim &lt;D,R&gt; = {d}
                      <span className="text-accent">{sender.remainder}</span>
                    </div>
                    <p className="text-muted">R selalu {r} bit (sisa bagi selalu lebih pendek dari G). Kalau sisanya pendek, tambah nol di depan.</p>
                  </>
                ) : (
                  <p className="text-muted">Lanjut sampai langkah terakhir buat lihat R.</p>
                )}
              </div>
            ) : (
              <div className="space-y-2 zine-card p-3 text-sm">
                <div className="text-ink-2">Klik bit buat bikin error di jalan:</div>
                <div className="flex flex-wrap gap-0.5 font-mono">
                  {[...received].map((b, k) => (
                    <button
                      key={k}
                      onClick={() => (setFlips((f) => (f.includes(k) ? f.filter((x) => x !== k) : [...f, k])), setIndex(0))}
                      className={`h-7 w-6 rounded border text-sm ${
                        flips.includes(k)
                          ? 'border-rose-600 bg-rose-100 text-rose-800'
                          : k >= d.length
                            ? 'border-ink text-accent'
                            : 'border-ink text-ink'
                      } hover:border-ink`}
                      title={k >= d.length ? 'bit R' : 'bit D'}
                    >
                      {b}
                    </button>
                  ))}
                </div>
                {done &&
                  (receiver!.ok ? (
                    <p className={`rounded p-2 ${flips.length ? 'bg-hi-soft text-accent' : 'bg-emerald-100 text-emerald-800'}`}>
                      Sisa = {receiver!.remainder} → dianggap benar.
                      {flips.length > 0 && ' Padahal ada bit yang dibalik! Pola error-nya kebetulan kelipatan G, jadi lolos. Ini batas CRC.'}
                    </p>
                  ) : (
                    <p className="rounded bg-rose-100 p-2 text-rose-800">Sisa = {receiver!.remainder} ≠ 0 → error ketahuan, frame dibuang.</p>
                  ))}
              </div>
            )}
            <div className="rounded-lg border-2 border-dashed border-ink/35 p-3 text-xs leading-relaxed text-muted">
              Ingat: XOR itu tambah/kurang tanpa carry (1⊕1 = 0, 1⊕0 = 1). CRC dengan G sepanjang r+1 bit pasti nangkep
              semua burst error yang panjangnya ≤ r bit. Ethernet pakai CRC-32 (G 33 bit).
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
