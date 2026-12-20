import { useState } from 'react'
import { Tex } from '../components/Tex'
import { makeKeys, modPow, suggestE, type PowStep } from '../sim/rsa'

const inp = 'w-20 rounded-md border border-slate-700 bg-slate-900 px-2 py-1 font-mono text-sm text-slate-100'
const th = 'border border-slate-700 bg-slate-800 px-2 py-1 text-left font-semibold text-slate-200'
const td = 'border border-slate-800 px-2 py-1 font-mono text-xs'
const card = 'rounded-lg border border-slate-800 bg-slate-900 p-4'

const PRESETS = [
  { p: 5, q: 7, e: 5, m: 12 },
  { p: 3, q: 11, e: 7, m: 4 },
  { p: 61, q: 53, e: 17, m: 65 },
]

type Tab = 'kunci' | 'enkripsi' | 'tanda' | 'notasi'

function PowTable({ base, exp, n, steps }: { base: bigint; exp: bigint; n: bigint; steps: PowStep[] }) {
  return (
    <div className="overflow-x-auto">
      <p className="mb-2 text-xs text-slate-400">
        Square-and-multiply: tulis pangkat {exp.toString()} dalam biner ({exp.toString(2)}). Mulai dari 1, tiap bit: kuadratkan,
        kalau bitnya 1 kali {base.toString()} juga. Semua di-mod {n.toString()} biar angkanya tetap kecil.
      </p>
      <table className="w-full border-collapse">
        <thead>
          <tr>
            <th className={th}>Bit</th>
            <th className={th}>Kuadrat</th>
            <th className={th}>× basis (kalau bit 1)</th>
            <th className={th}>Hasil</th>
          </tr>
        </thead>
        <tbody>
          {steps.map((s, k) => (
            <tr key={k}>
              <td className={`${td} ${s.bit === '1' ? 'text-amber-200' : 'text-slate-500'}`}>{s.bit}</td>
              <td className={td}>
                {s.before.toString()}² mod {n.toString()} = {s.squared.toString()}
              </td>
              <td className={td}>{s.bit === '1' ? `${s.squared} × ${base} mod ${n} = ${s.after}` : '–'}</td>
              <td className={`${td} font-bold`}>{s.after.toString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function RsaSim() {
  const [p, setP] = useState(PRESETS[0].p)
  const [q, setQ] = useState(PRESETS[0].q)
  const [e, setE] = useState(PRESETS[0].e)
  const [m, setM] = useState(PRESETS[0].m)
  const [tab, setTab] = useState<Tab>('kunci')
  const keys = makeKeys(p, q, e)
  const ok = keys.d !== undefined
  const M = BigInt(m)
  const mOk = ok && m >= 0 && M < keys.n
  const enc = mOk ? modPow(M, keys.e, keys.n) : undefined
  const dec = enc ? modPow(enc.result, keys.d!, keys.n) : undefined
  const sig = mOk ? modPow(M, keys.d!, keys.n) : undefined
  const ver = sig ? modPow(sig.result, keys.e, keys.n) : undefined
  const num = (set: (v: number) => void) => (ev: React.ChangeEvent<HTMLInputElement>) => set(Math.max(0, Math.floor(Number(ev.target.value) || 0)))

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-800 bg-slate-900/40 p-3 text-sm text-slate-300">
        <label className="flex items-center gap-1.5">
          p <input type="number" className={inp} value={p} onChange={num(setP)} />
        </label>
        <label className="flex items-center gap-1.5">
          q <input type="number" className={inp} value={q} onChange={num(setQ)} />
        </label>
        <label className="flex items-center gap-1.5">
          e <input type="number" className={inp} value={e} onChange={num(setE)} />
        </label>
        <label className="flex items-center gap-1.5">
          pesan m <input type="number" className={inp} value={m} onChange={num(setM)} />
        </label>
        <span className="flex gap-1">
          {PRESETS.map((x) => (
            <button
              key={`${x.p}-${x.q}`}
              onClick={() => (setP(x.p), setQ(x.q), setE(x.e), setM(x.m))}
              className="rounded-md border border-slate-700 px-2 py-1 font-mono text-xs text-slate-300 hover:border-amber-300"
            >
              p={x.p}, q={x.q}
            </button>
          ))}
        </span>
      </div>

      <div className="flex flex-wrap gap-1" role="tablist">
        {(
          [
            ['kunci', '1. Bikin kunci'],
            ['enkripsi', '2. Enkripsi & dekripsi'],
            ['tanda', '3. Tanda tangan'],
            ['notasi', 'Notasi kripto'],
          ] as [Tab, string][]
        ).map(([k, label]) => (
          <button
            key={k}
            role="tab"
            aria-selected={tab === k}
            onClick={() => setTab(k)}
            className={`rounded-md px-3 py-1 text-sm font-semibold ${tab === k ? 'bg-amber-300 text-slate-950' : 'text-slate-300 hover:bg-slate-800'}`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab !== 'notasi' && keys.problems.length > 0 && (
        <div className="rounded-md border border-rose-500/50 bg-rose-950/30 p-3 text-sm text-rose-200">
          {keys.problems.join('. ')}.
          {keys.z > 3n && (
            <span className="block text-rose-200/80">Pilihan e yang sah buat z = {keys.z.toString()}: {suggestE(keys.z).join(', ')}, …</span>
          )}
        </div>
      )}
      {tab !== 'notasi' && tab !== 'kunci' && ok && !mOk && (
        <div className="rounded-md border border-rose-500/50 bg-rose-950/30 p-3 text-sm text-rose-200">
          Pesan m harus lebih kecil dari n = {keys.n.toString()}. Pesan panjang dipecah jadi blok-blok kecil dulu.
        </div>
      )}

      {tab === 'kunci' && (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className={`${card} space-y-2 text-sm text-slate-300`}>
            <p>
              <b className="text-slate-100">1.</b> Pilih dua prima besar (di sini kecil biar bisa dihitung tangan): p = {p}, q = {q}.
            </p>
            <p>
              <b className="text-slate-100">2.</b> <Tex>{`n = pq = ${p}\\cdot${q} = ${keys.n}`}</Tex>, dan{' '}
              <Tex>{`z = (p-1)(q-1) = ${p - 1}\\cdot${q - 1} = ${keys.z}`}</Tex>.
            </p>
            <p>
              <b className="text-slate-100">3.</b> Pilih e &lt; n yang ga punya faktor sama dengan z (relatif prima). e = {e}
              {ok ? ' memenuhi.' : ' belum memenuhi.'}
            </p>
            <p>
              <b className="text-slate-100">4.</b> Cari d supaya <Tex>{`ed \\bmod z = 1`}</Tex>.
              {ok && (
                <>
                  {' '}
                  Ketemu <b className="text-amber-200">d = {keys.d!.toString()}</b>, cek: <Tex>{`${e}\\cdot${keys.d} = ${keys.e * keys.d!}`}</Tex>,
                  dan <Tex>{`${keys.e * keys.d!} \\bmod ${keys.z} = 1`}</Tex>.
                </>
              )}
            </p>
            {ok && (
              <>
                <p>
                  <b className="text-slate-100">5.</b> Kunci publik <Tex>{`K^+ = (n, e) = (${keys.n}, ${e})`}</Tex>, kunci privat{' '}
                  <Tex>{`K^- = (n, d) = (${keys.n}, ${keys.d})`}</Tex>.
                </p>
                <p className="text-xs text-slate-400">
                  d + kz juga sah (misal {(keys.d! + keys.z).toString()}), jadi kalau buku atau soal nulis d yang beda, cek aja ed mod z = 1.
                </p>
              </>
            )}
          </div>
          {ok && (
            <div className={`${card} text-sm`}>
              <h3 className="mb-2 font-semibold text-slate-200">Nyari d pakai Extended Euclid</h3>
              <p className="mb-2 text-xs text-slate-400">
                Bagi z dengan e, lalu terus bagi pembagi dengan sisanya sampai sisa 0. Kolom t nyatat pembagi di baris itu sebagai
                kelipatan e (pembagi ≡ t·e mod z). Di baris yang pembaginya 1, t itu d (kalau negatif, tambah z).
              </p>
              <table className="w-full border-collapse">
                <thead>
                  <tr>
                    <th className={th}>Pembagian</th>
                    <th className={th}>t (pembagi ≡ t·e)</th>
                  </tr>
                </thead>
                <tbody>
                  {keys.euclid.map((r, k) => (
                    <tr key={k}>
                      <td className={td}>
                        {r.a.toString()} = {r.q.toString()}·{r.b.toString()} + {r.r.toString()}
                      </td>
                      <td className={td}>{r.t.toString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-2 text-xs text-slate-400">
                Buat angka kecil, coba-coba juga boleh: cari k sehingga (kz + 1) habis dibagi e. Di sini{' '}
                {((keys.e * keys.d! - 1n) / keys.z).toString()}·{keys.z.toString()} + 1 = {(keys.e * keys.d!).toString()} = {e}·
                {keys.d!.toString()}.
              </p>
            </div>
          )}
        </div>
      )}

      {tab === 'enkripsi' && enc && dec && (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className={`${card} space-y-3`}>
            <h3 className="font-semibold text-slate-200">
              Alice enkripsi pakai kunci publik Bob: <Tex>{`c = m^e \\bmod n`}</Tex>
            </h3>
            <PowTable base={M} exp={keys.e} n={keys.n} steps={enc.steps} />
            <p className="font-mono text-amber-200">
              c = {m}^{e} mod {keys.n.toString()} = {enc.result.toString()}
            </p>
          </div>
          <div className={`${card} space-y-3`}>
            <h3 className="font-semibold text-slate-200">
              Bob dekripsi pakai kunci privatnya: <Tex>{`m = c^d \\bmod n`}</Tex>
            </h3>
            <PowTable base={enc.result} exp={keys.d!} n={keys.n} steps={dec.steps} />
            <p className={`font-mono ${dec.result === M ? 'text-emerald-300' : 'text-rose-300'}`}>
              m = {enc.result.toString()}^{keys.d!.toString()} mod {keys.n.toString()} = {dec.result.toString()}{' '}
              {dec.result === M ? '✓ balik ke pesan asli' : '✗'}
            </p>
          </div>
        </div>
      )}

      {tab === 'tanda' && sig && ver && (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className={`${card} space-y-3`}>
            <h3 className="font-semibold text-slate-200">
              Bob tanda tangan pakai kunci <i>privat</i>-nya: <Tex>{`s = K_B^-(m) = m^d \\bmod n`}</Tex>
            </h3>
            <PowTable base={M} exp={keys.d!} n={keys.n} steps={sig.steps} />
            <p className="font-mono text-amber-200">s = {sig.result.toString()}</p>
          </div>
          <div className={`${card} space-y-3`}>
            <h3 className="font-semibold text-slate-200">
              Siapa pun verifikasi pakai kunci <i>publik</i> Bob: <Tex>{`K_B^+(s) = s^e \\bmod n`}</Tex>
            </h3>
            <PowTable base={sig.result} exp={keys.e} n={keys.n} steps={ver.steps} />
            <p className={`font-mono ${ver.result === M ? 'text-emerald-300' : 'text-rose-300'}`}>
              {ver.result.toString()} {ver.result === M ? '= m ✓ berarti yang nanda tangan pasti pemegang d' : '≠ m'}
            </p>
          </div>
          <p className="text-sm text-slate-400 lg:col-span-2">
            Bisa dibolak-balik karena <Tex>{`(m^e)^d = (m^d)^e = m^{ed}`}</Tex>, dan <Tex>{`m^{ed} \\bmod n = m`}</Tex> kalau{' '}
            <Tex>{`ed \\bmod z = 1`}</Tex>. Di dunia nyata yang ditandatangani itu hash-nya, <Tex>{`K_B^-(H(m))`}</Tex>, biar
            cepat.
          </p>
        </div>
      )}

      {tab === 'notasi' && (
        <div className={`${card} overflow-x-auto`}>
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr>
                <th className={th}>Notasi</th>
                <th className={th}>Artinya</th>
              </tr>
            </thead>
            <tbody className="text-slate-300">
              {(
                [
                  ['K_B^+,\\; K_B^-', 'Kunci publik dan kunci privat milik Bob.'],
                  ['K_{A\\text{-}B}', 'Kunci simetris bersama Alice dan Bob (dipakai dua arah).'],
                  ['K_B^+(m)', 'Pesan m dienkripsi pakai kunci publik Bob. Cuma Bob yang bisa buka → kerahasiaan.'],
                  ['K_B^-(K_B^+(m)) = m', 'Dekripsi pakai kunci privat Bob balikin pesan asli.'],
                  ['K_B^+(K_B^-(m)) = m', 'Urutan dibalik juga jalan. Ini dasar tanda tangan digital.'],
                  ['H(m)', 'Hash pesan: pendek, ukurannya tetap, susah nyari pesan lain dengan hash sama.'],
                  ['K_B^-(H(m))', 'Tanda tangan digital Bob atas m. Dikirim bareng m, penerima cek K_B^+ dari tanda tangan = H(m).'],
                  ['H(m + s)', 'MAC: hash pesan digabung rahasia bersama s. Integritas + autentikasi, tanpa kunci publik.'],
                  ['K_{CA}^-(K_B^+)', 'Sertifikat: kunci publik Bob ditandatangani CA. Penerima cek pakai K_CA^+ yang udah dipercaya.'],
                  ['K_B^+(K_S),\\; K_S(m)', 'Pola hybrid (PGP, TLS): kunci sesi K_S dikirim pakai RSA, isi pesannya pakai kripto simetris yang cepat.'],
                ] as [string, string][]
              ).map(([n, a]) => (
                <tr key={n}>
                  <td className={`${td} whitespace-nowrap`}>
                    <Tex>{n}</Tex>
                  </td>
                  <td className="border border-slate-800 px-2 py-1.5">{a}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 text-xs text-slate-400">
            Jebakan klasik: buat <b>kerahasiaan</b> enkripsi pakai kunci publik <i>penerima</i>; buat <b>tanda tangan</b> pakai
            kunci privat <i>pengirim</i>. Kalau ketuker, pesannya bisa dibuka siapa aja atau tanda tangannya bisa dipalsukan.
          </p>
        </div>
      )}
    </div>
  )
}
