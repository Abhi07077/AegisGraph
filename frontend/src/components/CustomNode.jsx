import { Handle, Position } from 'reactflow';
import { getRiskColor, getRiskGlow, getRiskLabel } from '../utils/riskColors';
import './CustomNode.css';

const ZONE_ICONS = {
  'Heavy Process Zone':        '⚗️',
  'Pyrometallurgical Reactor': '🔥',
  'Utility Infrastructure':    '⚙️',
  'Storage Asset':             '🧪',
  'Operational Workspace':     '🔧',
  'Waste Handling Area':       '♻️',
  'Atmospheric Infrastructure':'💨',
  'Automation Core':           '🖥️',
  'Safety Interlock Asset':    '🔒',
  'Power Distribution':        '⚡',
  'Pneumatic Utility':         '🔩',
  'Logistics Storage':         '📦',
};

export function CustomNode({ data, selected }) {
  const rts       = data.real_time_state;
  const sp        = data.static_properties;
  const risk      = rts.total_combined_risk;
  const riskColor = getRiskColor(risk);
  const riskGlow  = getRiskGlow(risk);
  const label     = getRiskLabel(risk);
  const icon      = ZONE_ICONS[sp.zone_type] || '🏭';
  const isAlert   = risk >= 0.8;
  const isWarning = risk >= 0.5 && risk < 0.8;

  return (
    <div
      className={[
        'aegis-node',
        isAlert   && 'aegis-node--alert',
        isWarning && 'aegis-node--warning',
        selected  && 'aegis-node--selected',
      ].filter(Boolean).join(' ')}
      style={{
        borderColor: risk > 0.05 ? riskColor : undefined,
        boxShadow:   isAlert ? riskGlow : undefined,
      }}
    >
      {/* Handles */}
      <Handle type="target" position={Position.Top}    className="aegis-handle" />
      <Handle type="target" position={Position.Left}   className="aegis-handle" id="left-target" />
      <Handle type="source" position={Position.Bottom} className="aegis-handle" />
      <Handle type="source" position={Position.Right}  className="aegis-handle" id="right-source" />

      {/* Top accent strip */}
      <div className="aegis-node__accent" style={{ background: riskColor }} />

      {/* Header */}
      <div className="aegis-node__header">
        <span className="aegis-node__icon">{icon}</span>
        <span className="aegis-node__id">{data.node_id}</span>
      </div>

      {/* Name */}
      <div className="aegis-node__name">{sp.name}</div>

      {/* Sensor reading */}
      <div className="aegis-node__reading">
        <span className="aegis-node__val">{rts.current_sensor_reading.toFixed(1)}</span>
        <span className="aegis-node__unit">{sp.sensor_envelope.unit}</span>
      </div>

      {/* Risk bar */}
      <div className="aegis-node__bar">
        <div
          className="aegis-node__bar-fill"
          style={{ width: `${Math.min(risk * 100, 100)}%`, backgroundColor: riskColor }}
        />
      </div>

      {/* Footer */}
      <div className="aegis-node__footer">
        <span className={`aegis-node__label aegis-node__label--${label.toLowerCase()}`}>
          {label}
        </span>
        <span className="aegis-node__score">{risk.toFixed(2)}</span>
      </div>
    </div>
  );
}
