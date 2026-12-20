import { useEffect, useRef, useState, type ReactNode } from 'react'

interface Props {
  index: number
  count: number
  onChange: (i: number) => void
  /** label langkah, mis. "t = 3" */
  label?: ReactNode
  caption?: ReactNode
  /** jeda autoplay (ms) */
  speed?: number
}

/** Kontrol langkah bersama buat semua simulator: ⏮ ◀ ▶ ⏭, play/pause, panah keyboard. */
export function Stepper({ index, count, onChange, label, caption, speed = 1200 }: Props) {
  const [playing, setPlaying] = useState(false)
  const cur = useRef(index)
  cur.current = index

  useEffect(() => {
    if (!playing) return
    const t = setInterval(() => {
      if (cur.current >= count - 1) setPlaying(false)
      else onChange(cur.current + 1)
    }, speed)
    return () => clearInterval(t)
  }, [playing, count, speed, onChange])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement
      if (el.tagName === 'INPUT' || el.tagName === 'SELECT' || el.tagName === 'TEXTAREA') return
      let next: number
      if (e.key === 'ArrowRight') next = Math.min(count - 1, cur.current + 1)
      else if (e.key === 'ArrowLeft') next = Math.max(0, cur.current - 1)
      else return
      // update ref langsung biar tekan cepat beberapa kali tetap maju sesuai jumlah tekanan
      cur.current = next
      onChange(next)
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [count, onChange])

  const btn =
    'rounded-md border border-slate-700 px-2.5 py-1 text-sm text-slate-200 hover:border-amber-300 disabled:opacity-30 disabled:hover:border-slate-700'
  return (
    <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3">
      <div className="flex flex-wrap items-center gap-2">
        <button className={btn} onClick={() => onChange(0)} disabled={index === 0} aria-label="Ke awal">
          ⏮
        </button>
        <button className={btn} onClick={() => onChange(index - 1)} disabled={index === 0} aria-label="Langkah sebelumnya">
          ◀
        </button>
        <button
          className={`${btn} min-w-16 font-semibold ${playing ? 'border-amber-300 text-amber-200' : ''}`}
          onClick={() => {
            if (!playing && index >= count - 1) onChange(0)
            setPlaying((p) => !p)
          }}
        >
          {playing ? '❚❚ Jeda' : '▶ Putar'}
        </button>
        <button className={btn} onClick={() => onChange(index + 1)} disabled={index >= count - 1} aria-label="Langkah berikutnya">
          ▶
        </button>
        <button className={btn} onClick={() => onChange(count - 1)} disabled={index >= count - 1} aria-label="Ke akhir">
          ⏭
        </button>
        <span className="ml-1 text-sm text-slate-400">
          {label ?? 'Langkah'} <span className="text-slate-500">({index + 1}/{count})</span>
        </span>
        <input
          type="range"
          min={0}
          max={Math.max(0, count - 1)}
          value={index}
          onChange={(e) => onChange(Number(e.target.value))}
          className="ml-auto w-32 accent-amber-300 sm:w-48"
          aria-label="Geser langkah"
        />
      </div>
      {caption && <p className="mt-2 text-sm leading-relaxed text-slate-200">{caption}</p>}
    </div>
  )
}
