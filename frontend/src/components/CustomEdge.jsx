/**
 * AegisGraph — Custom React Flow Edge
 * Animated directional edge with dynamic color/width based on risk flow.
 */

import { getBezierPath, BaseEdge, EdgeLabelRenderer } from 'reactflow';
import { getRiskColor } from '../utils/riskColors';

export function CustomEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
  markerEnd,
}) {
  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
  });

  const sourceRisk = data?.sourceRisk || 0;
  const flowRisk   = data?.flowRisk || 0;
  const isActive   = sourceRisk > 0.01;

  const strokeColor = isActive
    ? getRiskColor(Math.min(flowRisk, 1))
    : 'rgba(100, 116, 139, 0.12)';

  const strokeWidth = isActive ? 1.5 + Math.min(flowRisk, 1) * 2.5 : 1;

  return (
    <>
      <BaseEdge
        id={id}
        path={edgePath}
        style={{
          stroke: strokeColor,
          strokeWidth,
          strokeDasharray: isActive ? '8 5' : '6 6',
          animation: isActive ? 'edge-flow 1s linear infinite' : 'none',
          filter: flowRisk > 0.5 ? `drop-shadow(0 0 4px ${strokeColor})` : 'none',
          transition: 'stroke 0.4s ease, stroke-width 0.4s ease',
        }}
        markerEnd={markerEnd}
      />
      <EdgeLabelRenderer>
        <div
          style={{
            position: 'absolute',
            transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
            pointerEvents: 'all',
          }}
          className="aegis-edge-label"
        >
          <span className="aegis-edge-label__icon">
            {data?.connection_type === 'Physical' ? '⚡' : '🔗'}
          </span>
          <span className="aegis-edge-label__factor">
            {data?.base_propagation_factor?.toFixed(2)}
          </span>
        </div>
      </EdgeLabelRenderer>
    </>
  );
}
