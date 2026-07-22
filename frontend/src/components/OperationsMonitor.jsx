import { useState } from 'react';
import { useGraph } from '../context/GraphContext';
import { getRiskColor, getRiskTextColor } from '../utils/riskColors';
import './OperationsMonitor.css';

function formatLeadTime(seconds) {
  if (seconds == null) return null;
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

export function OperationsMonitor() {
  const { graphData, selectNode } = useGraph();
  const [tab, setTab] = useState('warnings');

  if (!graphData) {
    return <aside className="opsmon"><p className="opsmon__loading">Loading…</p></aside>;
  }

  const warnings = graphData.nodes.filter((n) => {
    const r = n.real_time_state.total_combined_risk;
    return r >= 0.5 && r < 0.8;
  });

  const alerts = graphData.nodes.filter((n) => {
    return n.real_time_state.total_combined_risk >= 0.8;
  });

  return (
    <aside className="opsmon" id="operations-monitor">
      {/* ── Tabs ─────────────────────────────── */}
      <div className="opsmon__tabs">
        <button
          className={`opsmon__tab opsmon__tab--warn ${tab === 'warnings' ? 'opsmon__tab--active' : ''}`}
          onClick={() => setTab('warnings')}
        >
          ⚠ Warnings
          {warnings.length > 0 && (
            <span className="opsmon__badge opsmon__badge--warn">{warnings.length}</span>
          )}
        </button>
        <button
          className={`opsmon__tab opsmon__tab--alert ${tab === 'alerts' ? 'opsmon__tab--active' : ''}`}
          onClick={() => setTab('alerts')}
        >
          🚨 Alerts
          {alerts.length > 0 && (
            <span className="opsmon__badge opsmon__badge--alert">{alerts.length}</span>
          )}
        </button>
      </div>

      {/* ── Content ──────────────────────────── */}
      <div className="opsmon__body">
        {tab === 'warnings' && (
          <div className="opsmon__cards">
            {warnings.length === 0 ? (
              <EmptyState text="No active warnings" sub="All zones within normal parameters" />
            ) : (
              warnings.map((node) => <WarningCard key={node.node_id} node={node} onClick={selectNode} />)
            )}
          </div>
        )}

        {tab === 'alerts' && (
          <div className="opsmon__cards">
            {alerts.length === 0 ? (
              <EmptyState text="No active alerts" sub="No critical thresholds breached" />
            ) : (
              alerts.map((node) => <AlertCard key={node.node_id} node={node} onClick={selectNode} />)
            )}
          </div>
        )}
      </div>
    </aside>
  );
}

/* ── Sub-components ─────────────────────────────── */

function EmptyState({ text, sub }) {
  return (
    <div className="opsmon__empty">
      <div className="opsmon__empty-icon">✓</div>
      <p className="opsmon__empty-text">{text}</p>
      <p className="opsmon__empty-sub">{sub}</p>
    </div>
  );
}

function WarningCard({ node, onClick }) {
  const rts  = node.real_time_state;
  const risk = rts.total_combined_risk;
  return (
    <div
      className="ocard ocard--warn"
      style={{ borderLeftColor: getRiskColor(risk) }}
      onClick={() => onClick(node.node_id)}
    >
      <div className="ocard__head">
        <span className="ocard__id">{node.node_id}</span>
        <span className="ocard__risk" style={{ color: getRiskTextColor(risk) }}>
          {risk.toFixed(2)}
        </span>
      </div>
      <div className="ocard__name">{node.static_properties.name}</div>
      <div className="ocard__hazard">{node.static_properties.hazard_classification}</div>
      {rts.forecasted_breach_time != null && (
        <div className="ocard__forecast">
          <span>⏱</span> Breach predicted in <strong>{formatLeadTime(rts.forecasted_breach_time)}</strong>
        </div>
      )}
      <div className="ocard__interlocks">
        <span className="interlock interlock--soft">🔒 PERMITS LOCKED</span>
      </div>
    </div>
  );
}

function AlertCard({ node, onClick }) {
  const rts  = node.real_time_state;
  const risk = rts.total_combined_risk;
  return (
    <div
      className="ocard ocard--alert"
      style={{ borderLeftColor: getRiskColor(risk) }}
      onClick={() => onClick(node.node_id)}
    >
      <div className="ocard__head">
        <span className="ocard__id">{node.node_id}</span>
        <span className="ocard__risk ocard__risk--flash" style={{ color: getRiskTextColor(risk) }}>
          ⚠ {risk.toFixed(2)}
        </span>
      </div>
      <div className="ocard__name">{node.static_properties.name}</div>
      <div className="ocard__hazard">{node.static_properties.hazard_classification}</div>
      <div className="ocard__interlocks">
        {rts.active_permits.length > 0 && (
          <span className="interlock interlock--hard">⛔ PERMITS REVOKED</span>
        )}
        <span className="interlock interlock--hard">🚨 EVACUATION SIGNAL</span>
        <span className="interlock interlock--hard">🔴 EMERGENCY ISOLATION</span>
      </div>
    </div>
  );
}
