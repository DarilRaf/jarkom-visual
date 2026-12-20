import type { Node, NodeProps } from '@xyflow/react'

export type LaneData = { name: string; hint: string; index: number; bg: string }
export type LaneNode = Node<LaneData, 'lane'>

export function LaneBand({ data, width, height }: NodeProps<LaneNode>) {
  return (
    <div style={{ width, height }} className="relative flex overflow-hidden rounded-xl border-2 border-ink bg-card/70">
      <div className={`${data.bg} absolute inset-0 opacity-35`} />
      <div className={`${data.bg} relative flex w-48 shrink-0 flex-col justify-center border-r-2 border-ink px-4`}>
        <span className="font-display text-sm font-extrabold text-ink">{data.name}</span>
        <span className="font-mono text-[10px] leading-snug text-ink-2">{data.hint}</span>
      </div>
    </div>
  )
}
