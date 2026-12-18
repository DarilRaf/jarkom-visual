import { useParams } from 'react-router-dom'
import { LayerMap } from '../components/LayerMap'
import { SidePanel } from '../components/SidePanel'

export function MapPage() {
  const { nodeId } = useParams()
  return (
    <div className="relative flex-1">
      <LayerMap selectedId={nodeId} />
      {nodeId && <SidePanel nodeId={nodeId} />}
    </div>
  )
}
