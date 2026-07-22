import React, { useState, useRef, useEffect } from 'react';
import { useGraph } from '../context/GraphContext';
import { getRiskColor, getRiskLabel } from '../utils/riskColors';
import './ControlPanel.css';

const PERMIT_OPTIONS = [
  { value: '',                  label: 'No Active Permit (Idle)' },
  { value: 'PTW-HOT-WELD-902', label: '🔥  Hot Work — Welding' },
  { value: 'PTW-CONF-CLR-411', label: '⚠️  Confined Space Entry' },
  { value: 'PTW-COLD-MNT-301', label: '🔧  Cold Maintenance' },
];

export function ControlPanel() {
  const { graphData, selectedNodeId, selectNode, updateTelemetry, updatePermit } = useGraph();

  // Timestamp-based optimistic slider: after user interaction, prefer local
  // value for COOLDOWN_MS so WebSocket round-trips don't cause snap-back.
  const COOLDOWN_MS = 600;
  const [localSliderValue, setLocalSliderValue] = useState(null);
  const lastInteraction = useRef(0);
  const cooldownTimer = useRef(null);

  // Reset local slider state when the selected node changes
  useEffect(() => {
    setLocalSliderValue(null);
    lastInteraction.current = 0;
  }, [selectedNodeId]);

  // Cleanup on unmount
  useEffect(() => {
    return () => { if (cooldownTimer.current) clearTimeout(cooldownTimer.current); };
  }, []);

  if (!graphData) return <aside className="cp"><p className="cp__loading">Loading…</p></aside>;

  const nodes   = graphData.nodes;
  const selNode = nodes.find((n) => n.node_id === selectedNodeId) || nodes[0];
  const sp      = selNode.static_properties;
  const rts     = selNode.real_time_state;
  const env     = sp.sensor_envelope;

  const isInverse = env.critical_max < env.normal_max;
  const sliderMax = isInverse ? env.normal_max * 1.15 : env.critical_max * 1.2;
  const sliderMin = isInverse ? Math.max(0, env.critical_max * 0.3) : env.min_value;

  const risk      = rts.total_combined_risk;
  const riskColor = getRiskColor(risk);
  const riskLabel = getRiskLabel(risk);

  // If the user interacted recently, show local value; otherwise show server value
  const isUserControlled = localSliderValue !== null && (Date.now() - lastInteraction.current < COOLDOWN_MS);
  const displayValue = isUserControlled ? localSliderValue : rts.current_sensor_reading;

  const handleSliderChange = (e) => {
    const val = parseFloat(e.target.value);
    lastInteraction.current = Date.now();
    setLocalSliderValue(val);

    // Reset the cooldown timer — when the user stops dragging for COOLDOWN_MS,
    // clear local state so we fall back to server value.
    if (cooldownTimer.current) clearTimeout(cooldownTimer.current);
    cooldownTimer.current = setTimeout(() => {
      setLocalSliderValue(null);
    }, COOLDOWN_MS);

    updateTelemetry(selNode.node_id, val);
  };

  const handlePermit = (e) => updatePermit(selNode.node_id, e.target.value ? [e.target.value] : []);

  return (
    <aside className="cp" id="control-panel">
      {/* ── Node Selector ─────────────────────── */}
      <section className="cp__section">
        <h3 className="cp__title">NODE SELECTOR</h3>
        <select
          id="node-selector"
          className="cp__select"
          value={selNode.node_id}
          onChange={(e) => selectNode(e.target.value)}
        >
          {nodes.map((n) => (
            <option key={n.node_id} value={n.node_id}>{n.node_id}</option>
          ))}
        </select>
      </section>

      {/* ── Zone Info ─────────────────────────── */}
      <section className="cp__section">
        <h3 className="cp__title">ZONE INFORMATION</h3>
        <div className="cp__info">
          <div className="cp__row"><span className="cp__label">Name</span><span className="cp__val">{sp.name}</span></div>
          <div className="cp__row"><span className="cp__label">Zone</span><span className="cp__val">{sp.zone_type}</span></div>
          <div className="cp__row"><span className="cp__label">Hazard</span><span className="cp__val cp__val--hazard">{sp.hazard_classification}</span></div>
          <div className="cp__row"><span className="cp__label">Personnel</span><span className="cp__val cp__val--num">{rts.personnel_count}</span></div>
        </div>
      </section>

      {/* ── Telemetry Slider ─────────────────── */}
      <section className="cp__section">
        <h3 className="cp__title">TELEMETRY CONTROL</h3>
        <div className="cp__sensor">
          <span className="cp__sensor-type">{env.sensor_type}</span>
          <div className="cp__sensor-display">
            <span className="cp__sensor-reading">{displayValue.toFixed(1)}</span>
            <span className="cp__sensor-unit">{env.unit}</span>
          </div>
          <input
            id="telemetry-slider"
            type="range"
            className="cp__slider"
            min={sliderMin}
            max={sliderMax}
            step={(sliderMax - sliderMin) / 200}
            value={displayValue}
            onChange={handleSliderChange}
          />
          <div className="cp__slider-marks">
            <span>Normal: {isInverse ? '≥' : '≤'} {env.normal_max}</span>
            <span className="cp__slider-crit">Critical: {isInverse ? '≤' : '≥'} {env.critical_max}</span>
          </div>
        </div>
      </section>

      {/* ── Work Permit ──────────────────────── */}
      <section className="cp__section">
        <h3 className="cp__title">WORK PERMIT</h3>
        <select
          id="permit-selector"
          className="cp__select"
          value={rts.active_permits[0] || ''}
          onChange={handlePermit}
        >
          {PERMIT_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
        {rts.active_permits.length > 0 && (
          <div className="cp__permit-badge">
            <span className="cp__permit-dot" />
            {rts.active_permits[0]}
          </div>
        )}
      </section>

      {/* ── Risk Assessment ──────────────────── */}
      <section className="cp__section">
        <h3 className="cp__title">RISK ASSESSMENT</h3>
        <div className="cp__risk">
          <div className="cp__risk-bar-wrap">
            <div className="cp__risk-bar" style={{ width: `${risk * 100}%`, backgroundColor: riskColor }} />
          </div>
          <div className="cp__risk-rows">
            <div className="cp__risk-row">
              <span>Internal</span>
              <span className="cp__risk-num">{rts.internal_risk_score.toFixed(4)}</span>
            </div>
            <div className="cp__risk-row">
              <span>Propagated</span>
              <span className="cp__risk-num">{rts.propagated_risk_score.toFixed(4)}</span>
            </div>
            <div className="cp__risk-row cp__risk-row--total">
              <span>Combined</span>
              <span className="cp__risk-num" style={{ color: riskColor }}>{risk.toFixed(4)}</span>
            </div>
          </div>
          <div className={`cp__risk-badge cp__risk-badge--${riskLabel.toLowerCase()}`}>
            {riskLabel.toUpperCase()}
          </div>
        </div>
      </section>
    </aside>
  );
}
