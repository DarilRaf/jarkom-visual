import type { Graph } from '../sim/graph'

export type NodeTone = 'default' | 'done' | 'picked' | 'focus' | 'source'
export type EdgeTone = 'default' | 'tree' | 'relax' | 'relax-update' | 'changed'

interface Props {
  graph: Graph
  pos: Record<string, [number, number]>
  nodeTone?: (n: string) => NodeTone
  edgeTone?: (a: string, b: string) => EdgeTone
  /** label kecil di bawah node, mis. "2,u" */
  nodeLabel?: (n: string) => string | undefined
  onNodeClick?: (n: string) => void
}

const W = 100
const H = 60
const NODE_FILL: Record<NodeTone, string> = {
  default: '#0f172a',
  done: '#78350f',
  picked: '#fcd34d',
  focus: '#0c4a6e',
  source: '#fcd34d',
}
const NODE_STROKE: Record<NodeTone, string> = {
  default: '#64748b',
  done: '#fcd34d',
  picked: '#fde68a',
  focus: '#38bdf8',
  source: '#fde68a',
}
const EDGE: Record<EdgeTone, { stroke: string; width: number; dash?: string }> = {
  default: { stroke: '#334155', width: 0.5 },
  tree: { stroke: '#fcd34d', width: 1.1 },
  relax: { stroke: '#38bdf8', width: 0.8, dash: '1.5 1' },
  'relax-update': { stroke: '#38bdf8', width: 1.1 },
  changed: { stroke: '#f43f5e', width: 1.1 },
}

/** Graf berbobot dalam SVG (koordinat 0..100 x 0..60). */
export function GraphView({ graph, pos, nodeTone, edgeTone, nodeLabel, onNodeClick }: Props) {
  return (
    <svg viewBox={`-6 -6 ${W + 12} ${H + 14}`} className="w-full" role="img" aria-label="Graf topologi">
      {graph.edges.map((e) => {
        const [x1, y1] = pos[e.a]
        const [x2, y2] = pos[e.b]
        const tone = EDGE[edgeTone?.(e.a, e.b) ?? 'default']
        const mx = (x1 + x2) / 2
        const my = (y1 + y2) / 2
        return (
          <g key={`${e.a}-${e.b}`}>
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={tone.stroke} strokeWidth={tone.width} strokeDasharray={tone.dash} />
            <rect x={mx - 2.6} y={my - 2.3} width={5.2} height={4.4} rx={1} fill="#020617" stroke="#1e293b" strokeWidth={0.2} />
            <text x={mx} y={my + 1.1} textAnchor="middle" fontSize={3} fill="#e2e8f0">
              {e.cost}
            </text>
          </g>
        )
      })}
      {graph.nodes.map((n) => {
        const [x, y] = pos[n]
        const tone = nodeTone?.(n) ?? 'default'
        const label = nodeLabel?.(n)
        const dark = tone === 'picked' || tone === 'source'
        return (
          <g key={n} onClick={() => onNodeClick?.(n)} className={onNodeClick ? 'cursor-pointer' : undefined}>
            <circle cx={x} cy={y} r={4.2} fill={NODE_FILL[tone]} stroke={NODE_STROKE[tone]} strokeWidth={0.6} />
            <text x={x} y={y + 1.3} textAnchor="middle" fontSize={3.8} fontWeight={700} fill={dark ? '#020617' : '#f1f5f9'}>
              {n}
            </text>
            {label && (
              <text x={x} y={y + 8.2} textAnchor="middle" fontSize={2.6} fill="#94a3b8">
                {label}
              </text>
            )}
          </g>
        )
      })}
    </svg>
  )
}
