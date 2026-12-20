import { Background, BackgroundVariant, Controls, MarkerType, ReactFlow, useReactFlow, type Edge } from '@xyflow/react'
import { useEffect, useMemo, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { nodeById, nodes } from '../content/nodes'
import { LAYERS, type NodeMeta } from '../content/schema'
import { ConceptCard, type ConceptCardNode } from './ConceptCard'
import { LaneBand, type LaneNode } from './LaneBand'

const LANE_H = 130
const LANE_GAP = 12
const CARD_H = 100 // samain sama h-[100px] di ConceptCard
const CARD_W = 224 // w-56
const maxOrder = Math.max(3, ...nodes.map((n) => n.meta.order))
const COL_W = 240
const FIRST_COL_X = 220
const LANE_W = FIRST_COL_X + maxOrder * COL_W + 20
const MAP_H = LAYERS.length * (LANE_H + LANE_GAP) - LANE_GAP

const nodeTypes = { concept: ConceptCard, lane: LaneBand }
const laneIndex = new Map<string, number>(LAYERS.map((l, i) => [l.id, i]))

const PANEL_MAX_W = 576 // max-w-xl

export type ExamFilter = 'all' | 'UTS' | 'UAS'

/** true kalau node cocok dengan filter ujian + kata kunci */
export function matchesFilter(meta: NodeMeta, exam: ExamFilter, query: string) {
  if (exam !== 'all' && !meta.exam.includes(exam)) return false
  const q = query.trim().toLowerCase()
  if (!q) return true
  return [meta.id, meta.title, meta.summary].some((t) => t.toLowerCase().includes(q))
}

/** Pilih handle biar garis ga nembus kartu: satu lane = samping, beda lane = atas/bawah. */
function handlesFor(a: NodeMeta, b: NodeMeta) {
  const la = laneIndex.get(a.layer) ?? 0
  const lb = laneIndex.get(b.layer) ?? 0
  if (la === lb) return b.order >= a.order ? { sourceHandle: 'right', targetHandle: 'left' } : { sourceHandle: 'left-out', targetHandle: 'right-in' }
  return lb > la ? { sourceHandle: 'bottom', targetHandle: 'top' } : { sourceHandle: 'top-out', targetHandle: 'bottom-in' }
}

/** Semua lane muat setinggi layar, mulai dari kiri; sisanya digeser ke samping. */
function homeViewport() {
  const h = document.querySelector('.react-flow')?.clientHeight ?? window.innerHeight - 110
  return { x: 12, y: 12, zoom: Math.min(1, Math.max(0.3, (h - 24) / MAP_H)) }
}

/** Geser peta biar node terpilih kelihatan di sisi kiri panel, bukan ketutup panel. */
function FocusOnSelect({ selectedId }: { selectedId?: string }) {
  const { getNode, setCenter, setViewport } = useReactFlow()
  const first = useRef(true)
  useEffect(() => {
    const t = setTimeout(() => {
      if (!selectedId) {
        setViewport(homeViewport(), { duration: first.current ? 0 : 400 })
        first.current = false
        return
      }
      first.current = false
      const n = getNode(selectedId)
      const vw = window.innerWidth
      if (!n || vw < 768) return // di HP panelnya full layar
      const zoom = 1
      const panelW = Math.min(PANEL_MAX_W, vw)
      const w = n.measured?.width ?? CARD_W
      const h = n.measured?.height ?? CARD_H
      setCenter(n.position.x + w / 2 + panelW / 2 / zoom, n.position.y + h / 2, { zoom, duration: 400 })
    }, 60)
    return () => clearTimeout(t)
  }, [selectedId, getNode, setCenter, setViewport])
  return null
}

interface Props {
  selectedId?: string
  exam?: ExamFilter
  query?: string
  /** tampilkan garis alur Day in the Life + redupkan node lain */
  showJourney?: boolean
}

export function LayerMap({ selectedId, exam = 'all', query = '', showJourney = false }: Props) {
  const navigate = useNavigate()

  const flowNodes = useMemo(() => {
    const lanes: LaneNode[] = LAYERS.map((l, i) => ({
      id: `lane-${l.id}`,
      type: 'lane',
      position: { x: 0, y: i * (LANE_H + LANE_GAP) },
      width: LANE_W,
      height: LANE_H,
      data: { name: l.name, hint: l.hint, index: i, bg: l.bg },
      draggable: false,
      selectable: false,
      focusable: false,
      zIndex: -1,
    }))
    const sel = selectedId ? nodeById.get(selectedId)?.meta : undefined
    const linked = new Set([sel?.prev, sel?.next, ...(sel?.related ?? [])].filter(Boolean) as string[])
    // node lain yang nyebut node terpilih di related-nya juga dianggap terhubung
    if (sel) for (const { meta } of nodes) if (meta.related?.includes(sel.id)) linked.add(meta.id)
    const cards: ConceptCardNode[] = nodes.map(({ meta }) => {
      const i = laneIndex.get(meta.layer) ?? 0
      return {
        id: meta.id,
        type: 'concept',
        position: { x: FIRST_COL_X + (meta.order - 1) * COL_W, y: i * (LANE_H + LANE_GAP) + (LANE_H - CARD_H) / 2 },
        data: {
          meta,
          selected: meta.id === selectedId,
          linked: linked.has(meta.id),
          dimmed: (!matchesFilter(meta, exam, query) || (showJourney && meta.journey === undefined)) && meta.id !== selectedId,
        },
        draggable: false,
      }
    })
    return [...lanes, ...cards]
  }, [selectedId, exam, query, showJourney])

  // Garis alur cerita Day in the Life: prev -> next, cuma antar node journey
  const journeyEdges = useMemo<Edge[]>(
    () =>
      !showJourney
        ? []
        : nodes
        .filter(({ meta }) => meta.journey !== undefined && meta.next && nodeById.get(meta.next)?.meta.journey !== undefined)
        .map(({ meta }) => {
          const target = nodeById.get(meta.next!)!.meta
          return {
            id: `${meta.id}->${target.id}`,
            source: meta.id,
            target: target.id,
            ...handlesFor(meta, target),
            type: 'smoothstep',
            animated: true,
            style: { stroke: '#1c1a17', strokeWidth: 2.5, strokeDasharray: '7 5', opacity: selectedId ? 0.35 : 1 },
            markerEnd: { type: MarkerType.ArrowClosed, color: '#1c1a17' },
          }
        }),
    [selectedId, showJourney],
  )

  // Node terpilih: garis biru ke node sebelum/sesudah dan yang terkait
  const linkEdges = useMemo<Edge[]>(() => {
    const sel = selectedId ? nodeById.get(selectedId)?.meta : undefined
    if (!sel) return []
    const out: Edge[] = []
    const seen = new Set<string>()
    const add = (from: NodeMeta, to: NodeMeta, dashed: boolean) => {
      const key = [from.id, to.id].sort().join('|')
      if (seen.has(key) || from.id === to.id) return
      seen.add(key)
      out.push({
        id: `link:${from.id}->${to.id}`,
        source: from.id,
        target: to.id,
        ...handlesFor(from, to),
        type: 'default',
        style: { stroke: '#0369a1', strokeWidth: 1.5, strokeDasharray: dashed ? '5 4' : undefined },
        markerEnd: dashed ? undefined : { type: MarkerType.ArrowClosed, color: '#0369a1' },
      })
    }
    const get = (id?: string) => (id ? nodeById.get(id)?.meta : undefined)
    const prev = get(sel.prev)
    const next = get(sel.next)
    if (prev) add(prev, sel, false)
    if (next) add(sel, next, false)
    for (const r of sel.related ?? []) {
      const m = get(r)
      if (m) add(sel, m, true)
    }
    for (const { meta } of nodes) if (meta.related?.includes(sel.id)) add(sel, meta, true)
    return out
  }, [selectedId])

  const edges = useMemo(() => [...journeyEdges, ...linkEdges], [journeyEdges, linkEdges])

  return (
    <ReactFlow
      nodes={flowNodes}
      edges={edges}
      nodeTypes={nodeTypes}
      fitViewOptions={{ padding: 0.08 }}
      minZoom={0.3}
      maxZoom={1.6}
      nodesConnectable={false}
      elementsSelectable={false}
      proOptions={{ hideAttribution: true }}
      onNodeClick={(_, n) => {
        if (n.type === 'concept') navigate(`/layers/${n.id}`)
      }}
      onPaneClick={() => selectedId && navigate('/layers')}
    >
      <Background variant={BackgroundVariant.Dots} gap={24} color="#c9bea8" />
      <Controls showInteractive={false} />
      <FocusOnSelect selectedId={selectedId} />
    </ReactFlow>
  )
}
