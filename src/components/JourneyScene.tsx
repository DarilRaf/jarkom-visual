import { useEffect, useRef } from 'react'
import { DEVICES, LINKS, ZONES, type Device, type DeviceId, type Scene } from '../content/journey'

const pos = new Map(DEVICES.map((d) => [d.id, d]))
const SEG_SECONDS = 0.55

function pathD(path: DeviceId[]) {
  return path.map((id, i) => `${i ? 'L' : 'M'} ${pos.get(id)!.x} ${pos.get(id)!.y}`).join(' ')
}

function DeviceShape({ d, active }: { d: Device; active: boolean }) {
  const stroke = active ? '#fcd34d' : '#475569'
  const fill = active ? 'rgba(252,211,77,0.15)' : '#0f172a'
  const common = { stroke, fill, strokeWidth: active ? 2.5 : 1.5 }
  let shape
  if (d.kind === 'router') shape = <circle cx={d.x} cy={d.y} r={22} {...common} />
  else if (d.kind === 'switch') shape = <rect x={d.x - 30} y={d.y - 14} width={60} height={28} rx={5} {...common} />
  else if (d.kind === 'server') shape = <rect x={d.x - 16} y={d.y - 24} width={32} height={48} rx={4} {...common} />
  else shape = <rect x={d.x - 22} y={d.y - 16} width={44} height={32} rx={4} {...common} />

  const below = d.kind === 'server' ? 40 : 38
  return (
    <g>
      {shape}
      {d.kind === 'router' && (
        <text x={d.x} y={d.y + 5} textAnchor="middle" fontSize={14} fill={stroke}>
          ⇄
        </text>
      )}
      <text x={d.x} y={d.y + below} textAnchor="middle" fontSize={13} fontWeight={600} fill={active ? '#fef3c7' : '#cbd5e1'}>
        {d.label}
      </text>
      <text x={d.x} y={d.y + below + 15} textAnchor="middle" fontSize={11} fill="#64748b">
        {d.sub}
      </text>
    </g>
  )
}

export function JourneyScene({ stepId, scene }: { stepId: string; scene: Scene }) {
  const svg = useRef<SVGSVGElement>(null)
  const used = new Set(scene.paths.flatMap((p) => p.slice(1).map((id, i) => [p[i], id].sort().join('|'))))
  const color = scene.plane === 'control' ? '#c084fc' : '#fcd34d'
  const reduceMotion = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

  // SMIL dihitung dari awal dokumen, jadi animasi di-restart manual tiap ganti tahap
  useEffect(() => {
    svg.current?.querySelectorAll('animateMotion').forEach((a) => (a as SVGAnimationElement).beginElement())
  }, [stepId])

  return (
    <div className="-mx-1 overflow-x-auto px-1">
    <svg ref={svg} viewBox="0 0 1000 340" className="h-auto w-full min-w-[640px] sm:min-w-0" role="img" aria-label={scene.caption}>
      {ZONES.map((z) => (
        <g key={z.label}>
          <rect x={z.x} y={z.y} width={z.w} height={z.h} rx={14} fill="#0b1222" stroke="#1e293b" strokeDasharray="6 5" />
          <text x={z.x + 12} y={z.y + 20} fontSize={12} fill="#64748b">
            {z.label}
          </text>
        </g>
      ))}

      {LINKS.map(([a, b]) => {
        const on = used.has([a, b].sort().join('|'))
        return (
          <line
            key={`${a}-${b}`}
            x1={pos.get(a)!.x}
            y1={pos.get(a)!.y}
            x2={pos.get(b)!.x}
            y2={pos.get(b)!.y}
            stroke={on ? color : '#334155'}
            strokeWidth={on ? 3 : 2}
            strokeDasharray={on && scene.plane === 'control' ? '8 6' : undefined}
            opacity={on ? 0.9 : 1}
          />
        )
      })}

      {DEVICES.map((d) => (
        <DeviceShape key={d.id} d={d} active={scene.active.includes(d.id)} />
      ))}

      {!reduceMotion &&
        scene.paths.map((p, i) => (
          <circle key={`${stepId}-${i}`} r={8} fill={color} stroke="#0f172a" strokeWidth={2}>
            <animateMotion
              begin="indefinite"
              dur={`${(p.length - 1) * SEG_SECONDS + 0.6}s`}
              repeatCount="indefinite"
              path={pathD(p)}
              keyPoints="0;1;1"
              keyTimes={`0;${(((p.length - 1) * SEG_SECONDS) / ((p.length - 1) * SEG_SECONDS + 0.6)).toFixed(3)};1`}
              calcMode="linear"
            />
          </circle>
        ))}
    </svg>
    </div>
  )
}
