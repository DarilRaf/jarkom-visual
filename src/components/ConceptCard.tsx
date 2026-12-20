import { Handle, Position, type Node, type NodeProps } from '@xyflow/react'
import type { NodeMeta } from '../content/schema'

export type ConceptCardData = { meta: NodeMeta; selected: boolean; dimmed?: boolean; linked?: boolean }
export type ConceptCardNode = Node<ConceptCardData, 'concept'>

const hidden = '!h-1 !w-1 !min-h-0 !min-w-0 !border-0 !bg-transparent'

export function ConceptCard({ data }: NodeProps<ConceptCardNode>) {
  const { meta, selected, dimmed, linked } = data
  return (
    <div
      className={`flex h-[100px] w-56 cursor-pointer flex-col justify-center rounded-lg border-2 border-ink px-3 py-2 text-ink transition ${
        selected
          ? 'bg-hi shadow-[4px_4px_0_0_var(--color-ink)]'
          : linked
            ? 'bg-sky-100 shadow-[3px_3px_0_0_var(--color-ink)]'
            : 'bg-card shadow-[2px_2px_0_0_var(--color-ink)] hover:-translate-x-px hover:-translate-y-px hover:shadow-[3px_3px_0_0_var(--color-ink)]'
      } ${dimmed ? 'opacity-25' : ''}`}
    >
      <Handle id="top" type="target" position={Position.Top} className={hidden} />
      <Handle id="top-out" type="source" position={Position.Top} className={hidden} />
      <Handle id="bottom" type="source" position={Position.Bottom} className={hidden} />
      <Handle id="bottom-in" type="target" position={Position.Bottom} className={hidden} />
      <Handle id="left" type="target" position={Position.Left} className={hidden} />
      <Handle id="right" type="source" position={Position.Right} className={hidden} />
      <Handle id="left-out" type="source" position={Position.Left} className={hidden} />
      <Handle id="right-in" type="target" position={Position.Right} className={hidden} />
      <div className="flex items-center gap-2">
        {meta.journey !== undefined && (
          <span
            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
              selected ? 'bg-card text-ink ring-2 ring-ink' : 'bg-ink text-hi'
            }`}
            title="Urutan di alur Day in the Life"
          >
            {meta.journey}
          </span>
        )}
        <span className="line-clamp-2 font-display text-sm leading-tight font-bold" title={meta.title}>{meta.title}</span>
        <span className="ml-auto flex shrink-0 gap-1 self-start">
          {meta.exam.map((e) => (
            <span
              key={e}
              className={`rounded border border-ink px-1 font-mono text-[9px] font-bold ${
                e === 'UAS' ? 'bg-rose-100' : 'bg-sky-100'
              }`}
            >
              {e}
            </span>
          ))}
        </span>
      </div>
      <p className={`mt-1 line-clamp-2 text-xs ${selected ? 'text-ink' : 'text-ink-2'}`}>{meta.summary}</p>
    </div>
  )
}
