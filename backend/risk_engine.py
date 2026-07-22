"""
AegisGraph — 3-Stage Mathematical Risk Engine

Stage 1 : Temporal Prediction  (Linear Regression Velocity)
Stage 2 : Internal Risk Score  (Normalized Linear Deviation)
Stage 3 : Spatial Propagation  (1-Hop Directed Traversal with PTW Modifier)
"""

import time
from collections import deque


class RiskEngine:
    BUFFER_SIZE = 10            # Rolling window for slope calc
    PREDICTION_HORIZON = 900    # 15 minutes in seconds

    def __init__(self, graph_state):
        self.graph = graph_state
        self._buffers: dict[str, deque] = {}

    # ── Helpers ────────────────────────────────────────────

    @staticmethod
    def _is_inverse(envelope: dict) -> bool:
        """Inverse sensor: danger when value FALLS (acid level, fan speed)."""
        return envelope["critical_max"] < envelope["normal_max"]

    @staticmethod
    def _get_modifier(node: dict) -> float:
        """Return PTW operational modifier M for the target node."""
        permits = node["real_time_state"].get("active_permits", [])
        if not permits:
            return 0.5          # Idle — no ignition source, no personnel
        for p in permits:
            upper = p.upper()
            if any(kw in upper for kw in ("HOT", "WELD", "GRIND", "FLAME")):
                return 1.5      # Extreme hazard boost
            if any(kw in upper for kw in ("CONF", "CLR", "VESSEL")):
                return 1.5      # Confined-space human-life priority
        return 1.0              # Cold / baseline operational

    # ── Public API ─────────────────────────────────────────

    def record_observation(self, node_id: str, value: float):
        """Append a timestamped sensor reading to the rolling buffer."""
        if node_id not in self._buffers:
            self._buffers[node_id] = deque(maxlen=self.BUFFER_SIZE)
        self._buffers[node_id].append((time.time(), value))

    def run_pipeline(self):
        """Execute the full 3-stage pipeline across every node."""
        for node in self.graph.nodes.values():
            self._stage1_temporal(node)
            self._stage2_internal(node)
        self._stage3_propagation()
        self._assign_signals()

    # ── Stage 1: Temporal Forecast (Velocity Slope) ────────

    def _stage1_temporal(self, node: dict):
        nid = node["node_id"]
        rts = node["real_time_state"]
        env = node["static_properties"]["sensor_envelope"]

        buf = self._buffers.get(nid)
        if not buf or len(buf) < 3:
            rts["time_series_anomaly_score"] = 0.0
            rts["forecasted_breach_time"] = None
            return

        # Linear regression:  slope = Σ(Δt·Δv) / Σ(Δt²)
        n = len(buf)
        times  = [b[0] for b in buf]
        values = [b[1] for b in buf]
        t_mean = sum(times) / n
        v_mean = sum(values) / n

        numerator   = sum((t - t_mean) * (v - v_mean) for t, v in zip(times, values))
        denominator = sum((t - t_mean) ** 2 for t in times)

        if denominator == 0:
            rts["time_series_anomaly_score"] = 0.0
            rts["forecasted_breach_time"] = None
            return

        slope   = numerator / denominator
        current = rts["current_sensor_reading"]
        inverse = self._is_inverse(env)

        if inverse:
            # Danger when value drops → negative slope is bad
            if slope >= 0:
                rts["time_series_anomaly_score"] = 0.0
                rts["forecasted_breach_time"] = None
                return
            gap = current - env["critical_max"]
            t_lead = gap / abs(slope) if gap > 0 else 0.0
        else:
            # Danger when value rises → positive slope is bad
            if slope <= 0:
                rts["time_series_anomaly_score"] = 0.0
                rts["forecasted_breach_time"] = None
                return
            gap = env["critical_max"] - current
            t_lead = gap / slope if gap > 0 else 0.0

        if 0 <= t_lead < self.PREDICTION_HORIZON:
            # Score ∈ [0, 1] — higher when breach is imminent
            score = max(0.0, min(1.0, 1.0 - t_lead / self.PREDICTION_HORIZON))
            rts["time_series_anomaly_score"] = round(score, 4)
            rts["forecasted_breach_time"] = round(t_lead, 1)
        else:
            rts["time_series_anomaly_score"] = 0.0
            rts["forecasted_breach_time"] = None

    # ── Stage 2: Internal Risk (Normalized Deviation) ──────

    def _stage2_internal(self, node: dict):
        rts = node["real_time_state"]
        env = node["static_properties"]["sensor_envelope"]

        v     = rts["current_sensor_reading"]
        n_max = env["normal_max"]
        c_max = env["critical_max"]

        if self._is_inverse(env):
            # Risk rises as value DROPS below normal_max toward critical_max
            denom = n_max - c_max
            r = (n_max - v) / denom if denom != 0 else (1.0 if v <= c_max else 0.0)
        else:
            # Risk rises as value RISES above normal_max toward critical_max
            denom = c_max - n_max
            r = (v - n_max) / denom if denom != 0 else (1.0 if v >= c_max else 0.0)

        r = max(0.0, min(1.0, r))

        # Worst-case maximizer: R_internal = max(deviation, temporal anomaly)
        anomaly = rts.get("time_series_anomaly_score", 0.0)
        rts["internal_risk_score"] = round(max(r, anomaly), 4)

    # ── Stage 3: 1-Hop Spatial Propagation ─────────────────

    def _stage3_propagation(self):
        # Reset every node's propagated score
        for node in self.graph.nodes.values():
            node["real_time_state"]["propagated_risk_score"] = 0.0

        # Collect incoming propagated risks per target
        incoming: dict[str, list[float]] = {}

        for nid, node in self.graph.nodes.items():
            r_int = node["real_time_state"]["internal_risk_score"]
            if r_int <= 0:
                continue

            for edge in self.graph.get_outgoing_edges(nid):
                tid    = edge["target"]
                target = self.graph.get_node(tid)
                if not target:
                    continue

                m      = self._get_modifier(target)
                r_prop = min(r_int * edge["base_propagation_factor"] * m, 1.0)
                incoming.setdefault(tid, []).append(r_prop)

        # Cumulative aggregation: worst-case maximizer with fractional decay
        for tid, risks in incoming.items():
            target = self.graph.get_node(tid)
            if not target:
                continue

            risks_sorted = sorted(risks, reverse=True)
            r_max        = risks_sorted[0]
            others_sum   = sum(risks_sorted[1:])

            # R_cum = R_max + (1 − R_max) × 0.3 × Σ(others)
            cumulative = min(r_max + (1.0 - r_max) * 0.3 * others_sum, 1.0)
            target["real_time_state"]["propagated_risk_score"] = round(cumulative, 4)

        # Final combined risk = max(internal, propagated), capped at 1.0
        for node in self.graph.nodes.values():
            rts = node["real_time_state"]
            rts["total_combined_risk"] = round(
                min(max(rts["internal_risk_score"], rts["propagated_risk_score"]), 1.0),
                4,
            )

    # ── Signal classification ──────────────────────────────

    def _assign_signals(self):
        for node in self.graph.nodes.values():
            r = node["real_time_state"]["total_combined_risk"]
            if r >= 0.8:
                node["real_time_state"]["signal_status"] = "Alert"
            elif r >= 0.5:
                node["real_time_state"]["signal_status"] = "Warning"
            else:
                node["real_time_state"]["signal_status"] = "Normal"
