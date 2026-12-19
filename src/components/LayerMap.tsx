import { Background, BackgroundVariant, Controls, MarkerType, ReactFlow, useReactFlow, type Edge } from '@xyflow/react'
import { useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { nodeById, nodes } from '../content/nodes'
import { LAYERS } from '../content/schema'
import { ConceptCard, type ConceptCardNode } from './ConceptCard'
import { LaneBand, type LaneNode } from './LaneBand'

const LANE_H = 130
const LANE_GAP = 12
const maxOrder = Math.max(3, ...nodes.map((n) => n.meta.order))
const COL_W = 240
const FIRST_COL_X = 220
const LANE_W = FIRST_COL_X + maxOrder * COL_W + 20

const nodeTypes = { concept: ConceptCard, lane: LaneBand }
const laneIndex = new Map<string, number>(LAYERS.map((l, i) => [l.id, i]))

const PANEL_MAX_W = 576 // max-w-xl

/** Geser peta biar node terpilih kelihatan di sisi kiri panel, bukan ketutup panel. */
function FocusOnSelect({ selectedId }: { selectedId?: string }) {
  const { getNode, setCenter, fitView } = useReactFlow()
  useEffect(() => {
    const t = setTimeout(() => {
      if (!selectedId) {
        fitView({ padding: 0.08, duration: 400 })
        return
      }
      const n = getNode(selectedId)
      const vw = window.innerWidth
      if (!n || vw < 768) return // di HP panelnya full layar
      const zoom = 1
      const panelW = Math.min(PANEL_MAX_W, vw)
      const w = n.measured?.width ?? 208
      const h = n.measured?.height ?? 76
      setCenter(n.position.x + w / 2 + panelW / 2 / zoom, n.position.y + h / 2, { zoom, duration: 400 })
    }, 60)
    return () => clearTimeout(t)
  }, [selectedId, getNode, setCenter, fitView])
  return null
}

export function LayerMap({ selectedId }: { selectedId?: string }) {
  const navigate = useNavigate()

  const flowNodes = useMemo(() => {
    const lanes: LaneNode[] = LAYERS.map((l, i) => ({
      id: `lane-${l.id}`,
      type: 'lane',
      position: { x: 0, y: i * (LANE_H + LANE_GAP) },
      width: LANE_W,
      height: LANE_H,
      data: { name: l.name, hint: l.hint, index: i },
      draggable: false,
      selectable: false,
      focusable: false,
      zIndex: -1,
    }))
    const cards: ConceptCardNode[] = nodes.map(({ meta }) => {
      const i = laneIndex.get(meta.layer) ?? 0
      return {
        id: meta.id,
        type: 'concept',
        position: { x: FIRST_COL_X + (meta.order - 1) * COL_W, y: i * (LANE_H + LANE_GAP) + LANE_H / 2 - 38 },
        data: { meta, selected: meta.id === selectedId },
        draggable: false,
      }
    })
    return [...lanes, ...cards]
  }, [selectedId])

  // Garis alur cerita Day in the Life: prev -> next, lintas layer
  const edges = useMemo<Edge[]>(
    () =>
      nodes
        .filter(({ meta }) => meta.next && nodeById.has(meta.next))
        .map(({ meta }) => {
          const target = nodeById.get(meta.next!)!.meta
          const goesDown = (laneIndex.get(target.layer) ?? 0) >= (laneIndex.get(meta.layer) ?? 0)
          return {
            id: `${meta.id}->${target.id}`,
            source: meta.id,
            target: target.id,
            sourceHandle: goesDown ? 'bottom' : 'top-out',
            targetHandle: goesDown ? 'top' : 'bottom-in',
            type: 'smoothstep',
            animated: true,
            style: { stroke: '#fcd34d', strokeWidth: 2 },
            markerEnd: { type: MarkerType.ArrowClosed, color: '#fcd34d' },
          }
        }),
    [],
  )

  return (
    <ReactFlow
      nodes={flowNodes}
      edges={edges}
      nodeTypes={nodeTypes}
      fitView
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
      <Background variant={BackgroundVariant.Dots} gap={24} color="#1e293b" />
      <Controls showInteractive={false} />
      <FocusOnSelect selectedId={selectedId} />
    </ReactFlow>
  )
}
