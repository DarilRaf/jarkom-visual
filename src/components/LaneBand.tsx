import type { Node, NodeProps } from '@xyflow/react'

export type LaneData = { name: string; hint: string; index: number }
export type LaneNode = Node<LaneData, 'lane'>

export function LaneBand({ data, width, height }: NodeProps<LaneNode>) {
  return (
    <div
      style={{ width, height }}
      className={`flex rounded-xl border border-slate-800 ${data.index % 2 ? 'bg-slate-900/40' : 'bg-slate-900/70'}`}
    >
      <div className="flex w-48 shrink-0 flex-col justify-center border-r border-slate-800 px-4">
        <span className="text-sm font-semibold text-slate-200">{data.name}</span>
        <span className="text-xs text-slate-500">{data.hint}</span>
      </div>
    </div>
  )
}
