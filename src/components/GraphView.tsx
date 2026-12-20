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
  default: '#fffcf4',
  done: '#fff0b3',
  picked: '#ffd43b',
  focus: '#cfe1ff',
  source: '#ffd43b',
}
const NODE_STROKE: Record<NodeTone, string> = {
  default: '#1c1a17',
  done: '#1c1a17',
  picked: '#1c1a17',
  focus: '#0369a1',
  source: '#1c1a17',
}
const EDGE: Record<EdgeTone, { stroke: string; width: number; dash?: string }> = {
  default: { stroke: '#b9af9b', width: 0.5 },
  tree: { stroke: '#1c1a17', width: 1.3 },
  relax: { stroke: '#0369a1', width: 0.8, dash: '1.5 1' },
  'relax-update': { stroke: '#0369a1', width: 1.1 },
  changed: { stroke: '#e11d48', width: 1.1 },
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
            <rect x={mx - 2.6} y={my - 2.3} width={5.2} height={4.4} rx={1} fill="#fffcf4" stroke="#1c1a17" strokeWidth={0.3} />
            <text x={mx} y={my + 1.1} textAnchor="middle" fontSize={3} fill="#1c1a17">
              {e.cost}
            </text>
          </g>
        )
      })}
      {graph.nodes.map((n) => {
        const [x, y] = pos[n]
        const tone = nodeTone?.(n) ?? 'default'
        const label = nodeLabel?.(n)
        return (
          <g key={n} onClick={() => onNodeClick?.(n)} className={onNodeClick ? 'cursor-pointer' : undefined}>
            <circle cx={x} cy={y} r={4.2} fill={NODE_FILL[tone]} stroke={NODE_STROKE[tone]} strokeWidth={0.7} />
            <text x={x} y={y + 1.3} textAnchor="middle" fontSize={3.8} fontWeight={700} fill="#1c1a17">
              {n}
            </text>
            {label && (
              <text x={x} y={y + 8.2} textAnchor="middle" fontSize={2.6} fill="#5f584b">
                {label}
              </text>
            )}
          </g>
        )
      })}
    </svg>
  )
}
