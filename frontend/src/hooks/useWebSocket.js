/**
 * AegisGraph — WebSocket Hook
 * Auto-reconnect with exponential backoff + heartbeat monitoring.
 */

import { useState, useEffect, useRef, useCallback } from 'react';

const WS_URL = 'ws://localhost:8000/ws';
const HEARTBEAT_INTERVAL = 2000;   // Send heartbeat every 2s
const HEARTBEAT_TIMEOUT  = 5000;   // Connection lost after 5s silence
const RECONNECT_BASE     = 1000;
const RECONNECT_MAX      = 15000;

export function useWebSocket() {
  const [state, setState]           = useState(null);
  const [interlocks, setInterlocks] = useState([]);
  const [connected, setConnected]   = useState(false);

  const wsRef               = useRef(null);
  const heartbeatInterval   = useRef(null);
  const heartbeatTimeout    = useRef(null);
  const reconnectAttempt    = useRef(0);
  const reconnectTimer      = useRef(null);
  const unmountedRef        = useRef(false);

  const stopHeartbeat = useCallback(() => {
    clearInterval(heartbeatInterval.current);
    clearTimeout(heartbeatTimeout.current);
  }, []);

  const startHeartbeat = useCallback(() => {
    stopHeartbeat();
    heartbeatInterval.current = setInterval(() => {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: 'heartbeat' }));
        heartbeatTimeout.current = setTimeout(() => {
          // No ack received — force reconnect
          wsRef.current?.close();
        }, HEARTBEAT_TIMEOUT);
      }
    }, HEARTBEAT_INTERVAL);
  }, [stopHeartbeat]);

  const connect = useCallback(() => {
    if (unmountedRef.current) return;

    try {
      const ws = new WebSocket(WS_URL);
      wsRef.current = ws;

      ws.onopen = () => {
        if (unmountedRef.current) { ws.close(); return; }
        setConnected(true);
        reconnectAttempt.current = 0;
        startHeartbeat();
      };

      ws.onmessage = (event) => {
        const msg = JSON.parse(event.data);
        if (msg.type === 'state_update') {
          setState(msg.data);
          setInterlocks(msg.interlocks || []);
        } else if (msg.type === 'heartbeat_ack') {
          clearTimeout(heartbeatTimeout.current);
        }
      };

      ws.onclose = () => {
        setConnected(false);
        stopHeartbeat();
        if (!unmountedRef.current) scheduleReconnect();
      };

      ws.onerror = () => {
        ws.close();
      };
    } catch {
      if (!unmountedRef.current) scheduleReconnect();
    }
  }, [startHeartbeat, stopHeartbeat]);

  const scheduleReconnect = useCallback(() => {
    const delay = Math.min(
      RECONNECT_BASE * Math.pow(2, reconnectAttempt.current),
      RECONNECT_MAX,
    );
    reconnectAttempt.current++;
    reconnectTimer.current = setTimeout(connect, delay);
  }, [connect]);

  const sendMessage = useCallback((message) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(message));
    }
  }, []);

  useEffect(() => {
    unmountedRef.current = false;
    connect();
    return () => {
      unmountedRef.current = true;
      clearTimeout(reconnectTimer.current);
      stopHeartbeat();
      wsRef.current?.close();
    };
  }, [connect, stopHeartbeat]);

  return { state, interlocks, connected, sendMessage };
}
