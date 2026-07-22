"""
AegisGraph — In-Memory Graph State Manager
Holds the complete factory topology (12 nodes, 8 edges) in RAM.
Loaded on boot for microsecond-class access times.
"""

from copy import deepcopy
from collections import defaultdict

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
#  Complete Node Dataset (12 Industrial Zones)
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
INITIAL_NODES = [
    {
        "node_id": "SMS-GAS-MIX-01",
        "static_properties": {
            "name": "Gas Mixing Station Alpha",
            "zone_type": "Heavy Process Zone",
            "hazard_classification": "Flammable & Toxic Gas Accumulation",
            "location_coordinates": {"x": 150, "y": 200},
            "sensor_envelope": {
                "sensor_type": "Carbon Monoxide (CO) Detector",
                "unit": "ppm",
                "min_value": 0.0,
                "normal_max": 20.0,
                "critical_max": 100.0,
            },
        },
        "real_time_state": {
            "current_sensor_reading": 20.0,
            "time_series_anomaly_score": 0.0,
            "forecasted_breach_time": None,
            "active_permits": [],
            "personnel_count": 3,
            "internal_risk_score": 0.0,
            "propagated_risk_score": 0.0,
            "total_combined_risk": 0.0,
            "signal_status": "Normal",
        },
    },
    {
        "node_id": "SMS-BLST-FRN-02",
        "static_properties": {
            "name": "Blast Furnace Core",
            "zone_type": "Pyrometallurgical Reactor",
            "hazard_classification": "Liquid Metal Thermal Explosion",
            "location_coordinates": {"x": 400, "y": 150},
            "sensor_envelope": {
                "sensor_type": "Refractory Thermocouple",
                "unit": "°C",
                "min_value": 0.0,
                "normal_max": 1200.0,
                "critical_max": 1450.0,
            },
        },
        "real_time_state": {
            "current_sensor_reading": 1150.0,
            "time_series_anomaly_score": 0.0,
            "forecasted_breach_time": None,
            "active_permits": [],
            "personnel_count": 5,
            "internal_risk_score": 0.0,
            "propagated_risk_score": 0.0,
            "total_combined_risk": 0.0,
            "signal_status": "Normal",
        },
    },
    {
        "node_id": "UTL-BLR-STM-03",
        "static_properties": {
            "name": "High-Pressure Steam Boiler 01",
            "zone_type": "Utility Infrastructure",
            "hazard_classification": "Over-pressurization Boiler Rupture",
            "location_coordinates": {"x": 650, "y": 200},
            "sensor_envelope": {
                "sensor_type": "Steam Pressure Transducer",
                "unit": "bar",
                "min_value": 0.0,
                "normal_max": 25.0,
                "critical_max": 40.0,
            },
        },
        "real_time_state": {
            "current_sensor_reading": 22.1,
            "time_series_anomaly_score": 0.0,
            "forecasted_breach_time": None,
            "active_permits": [],
            "personnel_count": 1,
            "internal_risk_score": 0.0,
            "propagated_risk_score": 0.0,
            "total_combined_risk": 0.0,
            "signal_status": "Normal",
        },
    },
    {
        "node_id": "RLO-ACD-STR-04",
        "static_properties": {
            "name": "Chemical Acid Storage Unit",
            "zone_type": "Storage Asset",
            "hazard_classification": "Corrosive Chemical Release",
            "location_coordinates": {"x": 150, "y": 550},
            "sensor_envelope": {
                "sensor_type": "Hydrochloric Acid (HCl) Level Sensor",
                "unit": "meters",
                "min_value": 0.0,
                "normal_max": 8.0,
                "critical_max": 1.5,
            },
        },
        "real_time_state": {
            "current_sensor_reading": 6.8,
            "time_series_anomaly_score": 0.0,
            "forecasted_breach_time": None,
            "active_permits": [],
            "personnel_count": 0,
            "internal_risk_score": 0.0,
            "propagated_risk_score": 0.0,
            "total_combined_risk": 0.0,
            "signal_status": "Normal",
        },
    },
    {
        "node_id": "MNT-CEL-BETA-05",
        "static_properties": {
            "name": "Maintenance Cell Beta",
            "zone_type": "Operational Workspace",
            "hazard_classification": "Human Injury & Confined Space Flash Fire",
            "location_coordinates": {"x": 150, "y": 380},
            "sensor_envelope": {
                "sensor_type": "Ambient Hydrocarbon LEL Monitor",
                "unit": "% LEL",
                "min_value": 0.0,
                "normal_max": 0.0,
                "critical_max": 10.0,
            },
        },
        "real_time_state": {
            "current_sensor_reading": 0.0,
            "time_series_anomaly_score": 0.0,
            "forecasted_breach_time": None,
            "active_permits": ["PTW-HOT-WELD-902"],
            "personnel_count": 2,
            "internal_risk_score": 0.0,
            "propagated_risk_score": 0.0,
            "total_combined_risk": 0.0,
            "signal_status": "Normal",
        },
    },
    {
        "node_id": "SMS-SLG-PIT-06",
        "static_properties": {
            "name": "Slag Runoff Pit",
            "zone_type": "Waste Handling Area",
            "hazard_classification": "Liquid Runoff Splash & Steam Explosion",
            "location_coordinates": {"x": 400, "y": 380},
            "sensor_envelope": {
                "sensor_type": "Pit Moisture Content Radar",
                "unit": "%",
                "min_value": 0.0,
                "normal_max": 5.0,
                "critical_max": 20.0,
            },
        },
        "real_time_state": {
            "current_sensor_reading": 3.4,
            "time_series_anomaly_score": 0.0,
            "forecasted_breach_time": None,
            "active_permits": ["PTW-CONF-CLR-411"],
            "personnel_count": 3,
            "internal_risk_score": 0.0,
            "propagated_risk_score": 0.0,
            "total_combined_risk": 0.0,
            "signal_status": "Normal",
        },
    },
    {
        "node_id": "UTL-VNT-SHFT-07",
        "static_properties": {
            "name": "Main Ventilation Shaft 1",
            "zone_type": "Atmospheric Infrastructure",
            "hazard_classification": "Toxic Gas Conduit Pathway",
            "location_coordinates": {"x": 150, "y": 290},
            "sensor_envelope": {
                "sensor_type": "Air Flow Velocity Anemometer",
                "unit": "m/s",
                "min_value": 0.0,
                "normal_max": 18.0,
                "critical_max": 3.0,
            },
        },
        "real_time_state": {
            "current_sensor_reading": 14.5,
            "time_series_anomaly_score": 0.0,
            "forecasted_breach_time": None,
            "active_permits": [],
            "personnel_count": 0,
            "internal_risk_score": 0.0,
            "propagated_risk_score": 0.0,
            "total_combined_risk": 0.0,
            "signal_status": "Normal",
        },
    },
    {
        "node_id": "SYS-CTR-PLC-08",
        "static_properties": {
            "name": "Central Control Room PLC",
            "zone_type": "Automation Core",
            "hazard_classification": "Control Loop Blindness & Telemetry Lags",
            "location_coordinates": {"x": 650, "y": 550},
            "sensor_envelope": {
                "sensor_type": "Network Processing Latency Monitor",
                "unit": "ms",
                "min_value": 0.0,
                "normal_max": 50.0,
                "critical_max": 500.0,
            },
        },
        "real_time_state": {
            "current_sensor_reading": 12.0,
            "time_series_anomaly_score": 0.0,
            "forecasted_breach_time": None,
            "active_permits": [],
            "personnel_count": 2,
            "internal_risk_score": 0.0,
            "propagated_risk_score": 0.0,
            "total_combined_risk": 0.0,
            "signal_status": "Normal",
        },
    },
    {
        "node_id": "MECH-SRV-VALVE-09",
        "static_properties": {
            "name": "Automated Safety Relief Valve A",
            "zone_type": "Safety Interlock Asset",
            "hazard_classification": "Mechanical Valve Actuator Jam",
            "location_coordinates": {"x": 650, "y": 380},
            "sensor_envelope": {
                "sensor_type": "Actuator Feedback Loop Position",
                "unit": "% open",
                "min_value": 0.0,
                "normal_max": 0.0,
                "critical_max": 100.0,
            },
        },
        "real_time_state": {
            "current_sensor_reading": 0.0,
            "time_series_anomaly_score": 0.0,
            "forecasted_breach_time": None,
            "active_permits": [],
            "personnel_count": 0,
            "internal_risk_score": 0.0,
            "propagated_risk_score": 0.0,
            "total_combined_risk": 0.0,
            "signal_status": "Normal",
        },
    },
    {
        "node_id": "UTL-PWR-XFRM-10",
        "static_properties": {
            "name": "High-Tension Transformer Grid",
            "zone_type": "Power Distribution",
            "hazard_classification": "High-Voltage Arc Flash & Substation Fire",
            "location_coordinates": {"x": 900, "y": 550},
            "sensor_envelope": {
                "sensor_type": "Dielectric Insulation Oil Temp Gauge",
                "unit": "°C",
                "min_value": 0.0,
                "normal_max": 65.0,
                "critical_max": 95.0,
            },
        },
        "real_time_state": {
            "current_sensor_reading": 48.2,
            "time_series_anomaly_score": 0.0,
            "forecasted_breach_time": None,
            "active_permits": [],
            "personnel_count": 0,
            "internal_risk_score": 0.0,
            "propagated_risk_score": 0.0,
            "total_combined_risk": 0.0,
            "signal_status": "Normal",
        },
    },
    {
        "node_id": "UTL-COMP-BLK-11",
        "static_properties": {
            "name": "Air Compression Block",
            "zone_type": "Pneumatic Utility",
            "hazard_classification": "Rotary Mechanical Failure & Vibration Overload",
            "location_coordinates": {"x": 900, "y": 380},
            "sensor_envelope": {
                "sensor_type": "Rotary Assembly Shaft Vibration Meter",
                "unit": "mm/s",
                "min_value": 0.0,
                "normal_max": 2.8,
                "critical_max": 7.1,
            },
        },
        "real_time_state": {
            "current_sensor_reading": 1.4,
            "time_series_anomaly_score": 0.0,
            "forecasted_breach_time": None,
            "active_permits": [],
            "personnel_count": 0,
            "internal_risk_score": 0.0,
            "propagated_risk_score": 0.0,
            "total_combined_risk": 0.0,
            "signal_status": "Normal",
        },
    },
    {
        "node_id": "LOG-WRH-BAY-12",
        "static_properties": {
            "name": "Warehouse & Loading Bay",
            "zone_type": "Logistics Storage",
            "hazard_classification": "Solid Combustibles Packaging Fire",
            "location_coordinates": {"x": 400, "y": 550},
            "sensor_envelope": {
                "sensor_type": "Ambient Optical Smoke Obscuration Sensor",
                "unit": "% obsc",
                "min_value": 0.0,
                "normal_max": 0.5,
                "critical_max": 2.5,
            },
        },
        "real_time_state": {
            "current_sensor_reading": 0.1,
            "time_series_anomaly_score": 0.0,
            "forecasted_breach_time": None,
            "active_permits": [],
            "personnel_count": 4,
            "internal_risk_score": 0.0,
            "propagated_risk_score": 0.0,
            "total_combined_risk": 0.0,
            "signal_status": "Normal",
        },
    },
]

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
#  Edge Topology (8 Contagion Corridors)
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
INITIAL_EDGES = [
    {
        "edge_id": "EDGE-01-TO-07",
        "source": "SMS-GAS-MIX-01",
        "target": "UTL-VNT-SHFT-07",
        "connection_type": "Physical",
        "connection_detail": "Shared_Ventilation_Duct",
        "base_propagation_factor": 0.85,
    },
    {
        "edge_id": "EDGE-07-TO-05",
        "source": "UTL-VNT-SHFT-07",
        "target": "MNT-CEL-BETA-05",
        "connection_type": "Physical",
        "connection_detail": "Shared_Ventilation_Duct",
        "base_propagation_factor": 0.85,
    },
    {
        "edge_id": "EDGE-02-TO-06",
        "source": "SMS-BLST-FRN-02",
        "target": "SMS-SLG-PIT-06",
        "connection_type": "Physical",
        "connection_detail": "Direct_Proximity_Open",
        "base_propagation_factor": 0.70,
    },
    {
        "edge_id": "EDGE-08-TO-09",
        "source": "SYS-CTR-PLC-08",
        "target": "MECH-SRV-VALVE-09",
        "connection_type": "Logical",
        "connection_detail": "Command_Signal_Loop",
        "base_propagation_factor": 0.90,
    },
    {
        "edge_id": "EDGE-08-TO-03",
        "source": "SYS-CTR-PLC-08",
        "target": "UTL-BLR-STM-03",
        "connection_type": "Logical",
        "connection_detail": "Command_Signal_Loop",
        "base_propagation_factor": 0.90,
    },
    {
        "edge_id": "EDGE-10-TO-08",
        "source": "UTL-PWR-XFRM-10",
        "target": "SYS-CTR-PLC-08",
        "connection_type": "Logical",
        "connection_detail": "Common_Electrical_Bus",
        "base_propagation_factor": 0.50,
    },
    {
        "edge_id": "EDGE-04-TO-12",
        "source": "RLO-ACD-STR-04",
        "target": "LOG-WRH-BAY-12",
        "connection_type": "Physical",
        "connection_detail": "Structural_Firewall",
        "base_propagation_factor": 0.05,
    },
    {
        "edge_id": "EDGE-03-TO-11",
        "source": "UTL-BLR-STM-03",
        "target": "UTL-COMP-BLK-11",
        "connection_type": "Logical",
        "connection_detail": "Process_Sequence_Interlock",
        "base_propagation_factor": 0.40,
    },
]


class GraphState:
    """In-memory active list of the factory knowledge graph."""

    def __init__(self):
        self.nodes: dict[str, dict] = {
            n["node_id"]: deepcopy(n) for n in INITIAL_NODES
        }
        self.edges: list[dict] = deepcopy(INITIAL_EDGES)

        # Pre-compute adjacency for O(1) edge lookups
        self._outgoing: dict[str, list[dict]] = defaultdict(list)
        self._incoming: dict[str, list[dict]] = defaultdict(list)
        for edge in self.edges:
            self._outgoing[edge["source"]].append(edge)
            self._incoming[edge["target"]].append(edge)

    def get_node(self, node_id: str) -> dict | None:
        return self.nodes.get(node_id)

    def get_outgoing_edges(self, node_id: str) -> list[dict]:
        return self._outgoing.get(node_id, [])

    def get_incoming_edges(self, node_id: str) -> list[dict]:
        return self._incoming.get(node_id, [])

    def update_sensor_reading(self, node_id: str, value: float):
        if node_id in self.nodes:
            self.nodes[node_id]["real_time_state"]["current_sensor_reading"] = value

    def update_permits(self, node_id: str, permits: list[str]):
        if node_id in self.nodes:
            self.nodes[node_id]["real_time_state"]["active_permits"] = permits

    def serialize(self) -> dict:
        """Return the full graph state as a JSON-serialisable dict."""
        return {
            "nodes": list(self.nodes.values()),
            "edges": self.edges,
        }
