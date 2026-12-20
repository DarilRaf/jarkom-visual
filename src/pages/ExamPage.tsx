import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { mdxComponents } from '../components/mdxComponents'
import { nodes } from '../content/nodes'
import { LAYERS, type ConceptNode, type Exam } from '../content/schema'
import { GENERATORS, isCorrect, type Quiz } from '../sim/quiz'

/**
 * Jebakan Ujian selalu jadi heading terakhir di tiap MDX (dicek tes), jadi cukup sembunyiin
 * heading itu dan semua elemen sebelumnya pakai CSS. (Wrapper MDX ga bisa dipakai buat nyaring,
 * karena dia cuma dapet satu elemen konten, bukan daftar blok.)
 */
const onlyJebakan = '[&>*:has(~h2#jebakan-ujian)]:hidden! [&>h2#jebakan-ujian]:hidden!'

function JebakanCard({ node }: { node: ConceptNode }) {
  const Content = node.Content as (p: { components: typeof mdxComponents }) => ReactNode
  return (
    <article className="rounded-lg border border-slate-800 bg-slate-900/60 p-4 text-sm">
      <h3 className="flex flex-wrap items-baseline gap-2">
        <Link to={`/layers/${node.meta.id}`} className="font-semibold text-slate-100 hover:text-amber-300">
          {node.meta.title}
        </Link>
        <span className="text-xs text-slate-500">{node.meta.weeks.join(' · ')}</span>
        {node.meta.sim && (
          <Link to={`/lab/${node.meta.sim}`} className="text-xs text-sky-300 hover:underline">
            ▶ Lab
          </Link>
        )}
      </h3>
      <div className={`${onlyJebakan} [&_p]:my-2 [&_ul]:my-2`}>
        <Content components={mdxComponents} />
      </div>
    </article>
  )
}

function QuizCard({ make }: { make: () => Quiz }) {
  const [quiz, setQuiz] = useState(make)
  const [inputs, setInputs] = useState<string[]>(() => quiz.fields.map(() => ''))
  const [checked, setChecked] = useState(false)
  const [reveal, setReveal] = useState(false)
  const renew = () => {
    const q = make()
    setQuiz(q)
    setInputs(q.fields.map(() => ''))
    setChecked(false)
    setReveal(false)
  }
  const allOk = quiz.fields.every((f, k) => isCorrect(f, inputs[k]))
  return (
    <div className="flex flex-col rounded-lg border border-slate-800 bg-slate-900 p-4 text-sm">
      <div className="mb-1 text-xs font-semibold tracking-wide text-amber-300 uppercase">{quiz.title}</div>
      <p className="text-slate-200">{quiz.prompt}</p>
      <form
        className="mt-3 flex flex-wrap items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          setChecked(true)
        }}
      >
        {quiz.fields.map((f, k) => {
          const ok = isCorrect(f, inputs[k])
          return (
            <label key={f.label} className="flex flex-col gap-0.5 text-xs text-slate-400">
              {f.label}
              <input
                value={inputs[k]}
                onChange={(e) => {
                  setInputs((xs) => xs.map((x, j) => (j === k ? e.target.value : x)))
                  setChecked(false)
                }}
                className={`w-36 rounded-md border bg-slate-950 px-2 py-1 font-mono text-sm text-slate-100 ${
                  checked ? (ok ? 'border-emerald-400' : 'border-rose-400') : 'border-slate-700'
                }`}
              />
            </label>
          )
        })}
        <button type="submit" className="rounded-md bg-amber-300 px-3 py-1 font-semibold text-slate-950">
          Cek
        </button>
      </form>
      {checked && <p className={`mt-2 ${allOk ? 'text-emerald-300' : 'text-rose-300'}`}>{allOk ? 'Benar semua.' : 'Masih ada yang salah (kotak merah).'}</p>}
      {reveal && (
        <div className="mt-2 rounded bg-slate-950 p-2 text-xs leading-relaxed text-slate-300">
          <div className="mb-1 font-mono text-amber-200">{quiz.fields.map((f) => `${f.label} = ${f.answer}`).join(' · ')}</div>
          {quiz.explain}
        </div>
      )}
      <div className="mt-auto flex flex-wrap gap-3 pt-3 text-xs">
        <button onClick={() => setReveal((r) => !r)} className="text-slate-400 hover:text-slate-100">
          {reveal ? 'Tutup jawaban' : 'Lihat jawaban'}
        </button>
        <button onClick={renew} className="text-slate-400 hover:text-slate-100">
          Soal baru ↻
        </button>
        <Link to={`/lab/${quiz.lab}`} className="ml-auto text-sky-300 hover:underline">
          Langkahnya di Lab →
        </Link>
      </div>
    </div>
  )
}

export function ExamPage() {
  const [exam, setExam] = useState<Exam>('UAS')
  const list = nodes.filter((n) => n.meta.exam.includes(exam))
  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-10">
      <h1 className="text-3xl font-bold text-slate-50">Persiapan Ujian</h1>
      <p className="mt-2 max-w-3xl text-slate-400">
        Dua bagian: latihan hitungan acak (soalnya beda tiap klik, jawabannya dihitung pakai logika Lab yang sama) dan
        rangkuman bagian <i>Jebakan Ujian</i> dari tiap konsep. Ikuti konvensi dosen atau soal kalau beda.
      </p>

      <h2 className="mt-10 mb-4 text-xl font-semibold text-slate-100">Latihan hitungan</h2>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {GENERATORS.map((g) => (
          <QuizCard key={g.name} make={() => g(Math.random)} />
        ))}
      </div>

      <div className="mt-12 mb-4 flex flex-wrap items-center gap-3">
        <h2 className="text-xl font-semibold text-slate-100">Jebakan ujian</h2>
        <div className="flex gap-1" role="tablist">
          {(
            [
              ['UTS', 'UTS · Bab 1-4'],
              ['UAS', 'UAS · Bab 5-7'],
            ] as [Exam, string][]
          ).map(([e, label]) => (
            <button
              key={e}
              role="tab"
              aria-selected={exam === e}
              onClick={() => setExam(e)}
              className={`rounded-md px-3 py-1 text-sm font-semibold ${exam === e ? 'bg-amber-300 text-slate-950' : 'text-slate-300 hover:bg-slate-800'}`}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="text-sm text-slate-500">{list.length} konsep</span>
      </div>
      {LAYERS.map((layer) => {
        const inLayer = list.filter((n) => n.meta.layer === layer.id)
        if (!inLayer.length) return null
        return (
          <section key={layer.id} className="mb-8">
            <h3 className="mb-2 text-sm font-semibold tracking-wide text-slate-400 uppercase">{layer.name}</h3>
            <div className="grid gap-3 md:grid-cols-2">
              {inLayer.map((n) => (
                <JebakanCard key={n.meta.id} node={n} />
              ))}
            </div>
          </section>
        )
      })}
    </main>
  )
}
