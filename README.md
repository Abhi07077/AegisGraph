<div align="center">

# ◇ AegisGraph

### Spatial-Temporal Industrial Risk Network

_Real-time hazard forecasting and safety interlock orchestration for high-hazard facilities_

[![Python](https://img.shields.io/badge/Python-3.10+-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://python.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.111-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/React-18.2-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-5.4-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow?style=for-the-badge)](LICENSE)

</div>

---

## 🔍 Overview

**AegisGraph** is a full-stack, real-time industrial safety monitoring platform that models a high-hazard factory as a **directed knowledge graph**. Each node represents an industrial zone (e.g., blast furnace, gas mixing station, ventilation shaft), and each edge represents a physical or logical **contagion corridor** through which risk can propagate.

The system features a **3-stage mathematical risk engine**, real-time WebSocket communication, an interactive graph visualization, and an automated safety interlock system — all rendered in a dark, industrial-grade control center UI.

<br>

## ✨ Key Features

| Feature | Description |
|:---|:---|
| 🔴 **Real-time Telemetry** | Live sensor readings pushed via WebSocket with sub-second latency |
| 🧮 **3-Stage Risk Engine** | Temporal prediction → Internal risk scoring → Spatial propagation |
| 📋 **Permit-to-Work (PTW)** | Automatic classification of work permits with hazard modifiers |
| 🔒 **Safety Interlocks** | Soft interlocks (permits locked) and hard interlocks (evacuation, isolation) |
| 🗺️ **Interactive Graph** | React Flow–based canvas with dynamic color, glow, and animation |
| 🔄 **Connection Resilience** | Auto-reconnect with exponential backoff + heartbeat monitoring |

<br>

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                        AegisGraph System                            │
│                                                                     │
│  ┌─────────────┐    WebSocket     ┌──────────────────────────────┐  │
│  │  Frontend    │◄──────────────►│  Backend                      │  │
│  │  (React 18)  │  ws://8000/ws  │  (FastAPI + Python)           │  │
│  │             │                 │                                │  │
│  │  StatusBar   │                 │  main.py ─── WebSocket Hub    │  │
│  │  ControlPanel│                 │  graph_state.py ── 12 Nodes   │  │
│  │  NetworkMap  │                 │  risk_engine.py ── 3 Stages   │  │
│  │  OpsMonitor  │                 │  ptw_manager.py ── Interlocks │  │
│  └─────────────┘                 └──────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────┘
```

<br>

## 🧮 Risk Engine — Mathematical Model

AegisGraph implements a **3-stage pipeline** that runs on every telemetry update:

### Stage 1 — Temporal Prediction (Linear Regression Velocity)

Uses a rolling window of timestamped observations to compute a **linear regression slope**, then forecasts time-to-breach:

```
slope = Σ(tᵢ - t̄)(vᵢ - v̄) / Σ(tᵢ - t̄)²

anomaly_score = max(0, min(1, 1 - t_lead / 900))
```

### Stage 2 — Internal Risk (Normalized Deviation)

Computes how far the current sensor reading has deviated from normal toward critical:

```
R_internal = max((v - normal_max) / (critical_max - normal_max), anomaly_score)
```

Supports both **standard sensors** (danger when rising) and **inverse sensors** (danger when falling).

### Stage 3 — Spatial Propagation (1-Hop Directed Traversal)

Propagates risk across graph edges with PTW modifiers:

```
R_prop = R_internal(source) × propagation_factor × M(target)

R_cumulative = R_max + (1 - R_max) × 0.3 × Σ(others)
```

Where `M` is the Permit-to-Work modifier: `0.5` (idle), `1.0` (cold work), `1.5` (hot/confined).

### Signal Classification

| Combined Risk | Signal | Actions |
|:---|:---|:---|
| R ≥ 0.8 | 🔴 **Alert** | Permits revoked, evacuation, emergency isolation |
| 0.5 ≤ R < 0.8 | 🟡 **Warning** | New permits locked |
| R < 0.5 | 🟢 **Normal** | No interlocks |

<br>

## 🏭 Factory Topology

### 12 Industrial Zones (Nodes)

| Node ID | Name | Hazard | Sensor |
|:---|:---|:---|:---|
| `SMS-GAS-MIX-01` | Gas Mixing Station Alpha | Flammable & Toxic Gas | CO Detector (ppm) |
| `SMS-BLST-FRN-02` | Blast Furnace Core | Liquid Metal Explosion | Thermocouple (°C) |
| `UTL-BLR-STM-03` | High-Pressure Steam Boiler | Over-pressurization Rupture | Pressure Transducer (bar) |
| `RLO-ACD-STR-04` | Chemical Acid Storage | Corrosive Chemical Release | HCl Level Sensor (m) |
| `MNT-CEL-BETA-05` | Maintenance Cell Beta | Confined Space Flash Fire | LEL Monitor (% LEL) |
| `SMS-SLG-PIT-06` | Slag Runoff Pit | Steam Explosion | Moisture Radar (%) |
| `UTL-VNT-SHFT-07` | Main Ventilation Shaft | Toxic Gas Conduit | Anemometer (m/s) |
| `SYS-CTR-PLC-08` | Central Control Room PLC | Control Loop Blindness | Latency Monitor (ms) |
| `MECH-SRV-VALVE-09` | Safety Relief Valve A | Valve Actuator Jam | Position Feedback (% open) |
| `UTL-PWR-XFRM-10` | High-Tension Transformer | Arc Flash & Fire | Oil Temp Gauge (°C) |
| `UTL-COMP-BLK-11` | Air Compression Block | Vibration Overload | Vibration Meter (mm/s) |
| `LOG-WRH-BAY-12` | Warehouse & Loading Bay | Packaging Fire | Smoke Sensor (% obsc) |

### 8 Contagion Corridors (Edges)

| Source → Target | Type | Detail | Propagation |
|:---|:---|:---|:---|
| Gas Mixing → Ventilation | Physical | Shared Ventilation Duct | 0.85 |
| Ventilation → Maintenance Cell | Physical | Shared Ventilation Duct | 0.85 |
| Blast Furnace → Slag Pit | Physical | Direct Proximity Open | 0.70 |
| Control PLC → Relief Valve | Logical | Command Signal Loop | 0.90 |
| Control PLC → Steam Boiler | Logical | Command Signal Loop | 0.90 |
| Transformer → Control PLC | Logical | Common Electrical Bus | 0.50 |
| Acid Storage → Warehouse | Physical | Structural Firewall | 0.05 |
| Steam Boiler → Air Compression | Logical | Process Sequence Interlock | 0.40 |

<br>

## 🛠️ Tech Stack

### Backend

| Technology | Version | Purpose |
|:---|:---|:---|
| Python | 3.10+ | Runtime |
| FastAPI | 0.111.0 | ASGI web framework |
| Uvicorn | 0.30.1 | ASGI server |
| websockets | 12.0 | WebSocket protocol |

### Frontend

| Technology | Version | Purpose |
|:---|:---|:---|
| React | 18.2.0 | UI framework |
| React Flow | 11.11.4 | Graph visualization |
| Vite | 5.4.0 | Build tool & dev server |
| Inter + JetBrains Mono | — | Typography (Google Fonts) |

<br>

## 🚀 Getting Started

### Prerequisites

- **Python 3.10+** with `pip`
- **Node.js 18+** with `npm`

### 1. Clone the Repository

```bash
git clone https://github.com/Abhi07077/AegisGraph.git
cd AegisGraph
```

### 2. Start the Backend

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

The backend will be available at `http://localhost:8000`:
- **WebSocket:** `ws://localhost:8000/ws`
- **Health Check:** `GET http://localhost:8000/health`

### 3. Start the Frontend

```bash
cd frontend
npm install
npm run dev
```

The frontend dev server starts at `http://localhost:5173` and auto-opens in the browser.

> **Note:** Start the backend **before** the frontend. The UI will show a loading screen until the WebSocket connection to `ws://localhost:8000/ws` is established.

<br>

## 📁 Project Structure

```
AegisGraph/
├── backend/
│   ├── main.py              # FastAPI app, WebSocket endpoint, broadcast
│   ├── graph_state.py       # In-memory graph: 12 nodes, 8 edges
│   ├── risk_engine.py       # 3-stage risk pipeline
│   ├── ptw_manager.py       # Permit classification & interlock logic
│   └── requirements.txt     # Python dependencies
│
├── frontend/
│   ├── index.html            # HTML entry with SEO meta & fonts
│   ├── package.json          # NPM dependencies
│   ├── vite.config.js        # Vite dev server config
│   └── src/
│       ├── main.jsx          # React entry point
│       ├── App.jsx           # App shell (loading, layout, overlays)
│       ├── App.css           # Layout & overlay styles
│       ├── index.css         # Global reset, keyframes, scrollbars
│       ├── context/
│       │   └── GraphContext.jsx   # Central state (useReducer + Context)
│       ├── hooks/
│       │   └── useWebSocket.js    # WebSocket with auto-reconnect
│       ├── utils/
│       │   └── riskColors.js      # HSL risk color engine
│       └── components/
│           ├── StatusBar.jsx      # Header: logo, counts, clock
│           ├── StatusBar.css
│           ├── ControlPanel.jsx   # Left sidebar: telemetry, permits
│           ├── ControlPanel.css
│           ├── NetworkMap.jsx     # React Flow graph canvas
│           ├── NetworkMap.css
│           ├── CustomNode.jsx     # Zone node card component
│           ├── CustomNode.css
│           ├── CustomEdge.jsx     # Animated edge component
│           ├── OperationsMonitor.jsx  # Right sidebar: warnings/alerts
│           └── OperationsMonitor.css
│
├── LICENSE
└── README.md
```

<br>

## 🔌 WebSocket Protocol

### Client → Server

```json
// Update sensor telemetry
{ "type": "update_telemetry", "node_id": "SMS-GAS-MIX-01", "value": 45.0 }

// Update work permit
{ "type": "update_permit", "node_id": "SMS-GAS-MIX-01", "permits": ["PTW-HOT-WELD-902"] }

// Heartbeat
{ "type": "heartbeat" }
```

### Server → Client

```json
// Full state broadcast (on every change)
{ "type": "state_update", "data": { "nodes": [...], "edges": [...] }, "interlocks": [...], "timestamp": 1721600000.123 }

// Heartbeat acknowledgement
{ "type": "heartbeat_ack" }
```

<br>

## 🎨 Design System

- **Dark industrial aesthetic** — `#030712` background with glassmorphism panels
- **Dynamic risk colors** — HSL-based 3-zone model (Green → Amber → Crimson)
- **15+ micro-animations** — Breathing logos, pulsing alerts, flowing edges, card transitions
- **Monospace data displays** — JetBrains Mono for sensor readings and IDs
- **Custom UI controls** — Gradient slider, animated badges, tabbed panels

<br>

## 📄 License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.

<br>

<div align="center">

**Built with ◇ by [Abhi07077](https://github.com/Abhi07077)**

</div>
