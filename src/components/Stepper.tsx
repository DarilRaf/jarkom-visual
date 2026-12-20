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
    'zine-btn px-2.5 py-1 text-sm text-ink disabled:opacity-30 disabled:shadow-none'
  return (
    <div className="zine-card p-3">
      <div className="flex flex-wrap items-center gap-2">
        <button className={`${btn} bg-card`} onClick={() => onChange(0)} disabled={index === 0} aria-label="Ke awal">
          ⏮
        </button>
        <button className={`${btn} bg-card`} onClick={() => onChange(index - 1)} disabled={index === 0} aria-label="Langkah sebelumnya">
          ◀
        </button>
        <button
          className={`${btn} min-w-16 font-semibold ${playing ? 'bg-hi' : 'bg-card'}`}
          onClick={() => {
            if (!playing && index >= count - 1) onChange(0)
            setPlaying((p) => !p)
          }}
        >
          {playing ? '❚❚ Jeda' : '▶ Putar'}
        </button>
        <button className={`${btn} bg-card`} onClick={() => onChange(index + 1)} disabled={index >= count - 1} aria-label="Langkah berikutnya">
          ▶
        </button>
        <button className={`${btn} bg-card`} onClick={() => onChange(count - 1)} disabled={index >= count - 1} aria-label="Ke akhir">
          ⏭
        </button>
        <span className="ml-1 text-sm text-muted">
          {label ?? 'Langkah'} <span className="text-faint">({index + 1}/{count})</span>
        </span>
        <input
          type="range"
          min={0}
          max={Math.max(0, count - 1)}
          value={index}
          onChange={(e) => onChange(Number(e.target.value))}
          className="ml-auto w-32 accent-ink sm:w-48"
          aria-label="Geser langkah"
        />
      </div>
      {caption && <p className="mt-2 text-sm leading-relaxed text-ink">{caption}</p>}
    </div>
  )
}
