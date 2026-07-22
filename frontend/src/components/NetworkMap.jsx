import { useMemo, useCallback } from 'react';
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  MarkerType,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { CustomNode }  from './CustomNode';
import { CustomEdge }  from './CustomEdge';
import { useGraph }    from '../context/GraphContext';
import { getRiskColor } from '../utils/riskColors';
import './NetworkMap.css';

const nodeTypes = { aegisNode: CustomNode };
const edgeTypes = { aegisEdge: CustomEdge };

const SCALE_X = 2.0;
const SCALE_Y = 1.8;

export function NetworkMap() {
  const { graphData, selectedNodeId, selectNode } = useGraph();

  const { rfNodes, rfEdges } = useMemo(() => {
    if (!graphData) return { rfNodes: [], rfEdges: [] };

    const rfNodes = graphData.nodes.map((node) => ({
      id:       node.node_id,
      type:     'aegisNode',
      position: {
        x: node.static_properties.location_coordinates.x * SCALE_X,
        y: node.static_properties.location_coordinates.y * SCALE_Y,
      },
      data:       node,
      selected:   node.node_id === selectedNodeId,
      draggable:  false,
    }));

    const rfEdges = graphData.edges.map((edge) => {
      const src  = graphData.nodes.find((n) => n.node_id === edge.source);
      const srcRisk  = src?.real_time_state?.internal_risk_score || 0;
      const flowRisk = srcRisk * edge.base_propagation_factor;

      return {
        id:     edge.edge_id,
        source: edge.source,
        target: edge.target,
        type:   'aegisEdge',
        data:   { ...edge, sourceRisk: srcRisk, flowRisk },
        markerEnd: {
          type:   MarkerType.ArrowClosed,
          color:  flowRisk > 0.01 ? getRiskColor(Math.min(flowRisk, 1)) : '#334155',
          width:  18,
          height: 18,
        },
      };
    });

    return { rfNodes, rfEdges };
  }, [graphData, selectedNodeId]);

  const onNodeClick = useCallback(
    (_, node) => selectNode(node.id),
    [selectNode],
  );

  if (!graphData) {
    return <div className="netmap netmap--loading"><span>Awaiting graph state…</span></div>;
  }

  return (
    <div className="netmap" id="network-map">
      <ReactFlow
        nodes={rfNodes}
        edges={rfEdges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        onNodeClick={onNodeClick}
        fitView
        fitViewOptions={{ padding: 0.18 }}
        minZoom={0.25}
        maxZoom={2.5}
        proOptions={{ hideAttribution: true }}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable={true}
      >
        <Background color="#1e293b" gap={24} size={1} variant="dots" />
        <Controls className="rf-controls" showInteractive={false} />
        <MiniMap
          className="rf-minimap"
          nodeColor={(node) => {
            const r = node.data?.real_time_state?.total_combined_risk || 0;
            return getRiskColor(r);
          }}
          maskColor="rgba(3, 7, 18, 0.88)"
          style={{
            background: 'rgba(10, 15, 30, 0.92)',
            border: '1px solid rgba(56, 189, 248, 0.08)',
            borderRadius: '8px',
          }}
        />
      </ReactFlow>
    </div>
  );
}
