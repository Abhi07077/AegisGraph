"""
AegisGraph — FastAPI WebSocket Backend
Real-time risk engine with bidirectional WebSocket communication.
"""

import json
import time

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware

from graph_state import GraphState
from risk_engine import RiskEngine
from ptw_manager import PTWManager

# ── Application ────────────────────────────────────────────
app = FastAPI(title="AegisGraph Risk Engine", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Global State (In-Memory) ──────────────────────────────
graph  = GraphState()
engine = RiskEngine(graph)
connected_clients: set[WebSocket] = set()


# ── Broadcast Utility ─────────────────────────────────────
async def broadcast_state():
    """Run interlock logic and push full state to every connected client."""
    state      = graph.serialize()
    interlocks = PTWManager.compute_interlocks(state["nodes"])

    payload = json.dumps({
        "type":       "state_update",
        "data":       state,
        "interlocks": interlocks,
        "timestamp":  time.time(),
    })

    stale: set[WebSocket] = set()
    for ws in connected_clients:
        try:
            await ws.send_text(payload)
        except Exception:
            stale.add(ws)
    connected_clients -= stale


# ── WebSocket Endpoint ────────────────────────────────────
@app.websocket("/ws")
async def ws_endpoint(ws: WebSocket):
    await ws.accept()
    connected_clients.add(ws)

    # Initial state snapshot
    engine.run_pipeline()
    initial = json.dumps({
        "type":       "state_update",
        "data":       graph.serialize(),
        "interlocks": [],
        "timestamp":  time.time(),
    })
    await ws.send_text(initial)

    try:
        while True:
            raw = await ws.receive_text()
            msg = json.loads(raw)

            if msg["type"] == "update_telemetry":
                node_id = msg["node_id"]
                value   = float(msg["value"])
                graph.update_sensor_reading(node_id, value)
                engine.record_observation(node_id, value)
                engine.run_pipeline()
                await broadcast_state()

            elif msg["type"] == "update_permit":
                node_id = msg["node_id"]
                permits = msg.get("permits", [])
                graph.update_permits(node_id, permits)
                engine.run_pipeline()
                await broadcast_state()

            elif msg["type"] == "heartbeat":
                await ws.send_text(json.dumps({"type": "heartbeat_ack"}))

    except WebSocketDisconnect:
        connected_clients.discard(ws)
    except Exception as e:
        print(f"[AegisGraph WS Error] {e}")
        connected_clients.discard(ws)


# ── Health Check ──────────────────────────────────────────
@app.get("/health")
async def health():
    return {
        "status":  "operational",
        "nodes":   len(graph.nodes),
        "edges":   len(graph.edges),
        "clients": len(connected_clients),
    }
