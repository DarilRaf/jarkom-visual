import { Handle, Position, type Node, type NodeProps } from '@xyflow/react'
import type { NodeMeta } from '../content/schema'

export type ConceptCardData = { meta: NodeMeta; selected: boolean }
export type ConceptCardNode = Node<ConceptCardData, 'concept'>

const hidden = '!h-1 !w-1 !min-h-0 !min-w-0 !border-0 !bg-transparent'

export function ConceptCard({ data }: NodeProps<ConceptCardNode>) {
  const { meta, selected } = data
  return (
    <div
      className={`w-52 cursor-pointer rounded-lg border-2 px-3 py-2 shadow-lg transition ${
        selected
          ? 'border-amber-300 bg-amber-300 text-slate-950'
          : 'border-amber-300/70 bg-slate-900 text-slate-100 hover:border-amber-300 hover:bg-slate-800'
      }`}
    >
      <Handle id="top" type="target" position={Position.Top} className={hidden} />
      <Handle id="top-out" type="source" position={Position.Top} className={hidden} />
      <Handle id="bottom" type="source" position={Position.Bottom} className={hidden} />
      <Handle id="bottom-in" type="target" position={Position.Bottom} className={hidden} />
      <div className="flex items-center gap-2">
        {meta.journey !== undefined && (
          <span
            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
              selected ? 'bg-slate-950 text-amber-300' : 'bg-amber-300 text-slate-950'
            }`}
            title="Urutan di alur Day in the Life"
          >
            {meta.journey}
          </span>
        )}
        <span className="font-semibold">{meta.title}</span>
        <span className="ml-auto flex gap-1">
          {meta.exam.map((e) => (
            <span
              key={e}
              className={`rounded px-1 text-[10px] font-bold ${
                selected ? 'bg-slate-950/15' : e === 'UAS' ? 'bg-rose-500/20 text-rose-300' : 'bg-sky-500/20 text-sky-300'
              }`}
            >
              {e}
            </span>
          ))}
        </span>
      </div>
      <p className={`mt-1 line-clamp-2 text-xs ${selected ? 'text-slate-800' : 'text-slate-400'}`}>{meta.summary}</p>
    </div>
  )
}
