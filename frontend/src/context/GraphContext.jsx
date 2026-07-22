/**
 * AegisGraph — Graph Context Provider
 * Central state management for the factory knowledge graph.
 */

import React, { createContext, useContext, useReducer, useEffect, useCallback } from 'react';
import { useWebSocket } from '../hooks/useWebSocket';

const GraphContext = createContext(null);

const initialState = {
  graphData:      null,
  selectedNodeId: null,
  connected:      false,
  interlocks:     [],
};

function reducer(state, action) {
  switch (action.type) {
    case 'SET_GRAPH_DATA':
      return { ...state, graphData: action.payload };
    case 'SET_SELECTED_NODE':
      return { ...state, selectedNodeId: action.payload };
    case 'SET_CONNECTED':
      return { ...state, connected: action.payload };
    case 'SET_INTERLOCKS':
      return { ...state, interlocks: action.payload };
    default:
      return state;
  }
}

export function GraphProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const { state: wsState, interlocks, connected, sendMessage } = useWebSocket();

  useEffect(() => {
    if (wsState) dispatch({ type: 'SET_GRAPH_DATA', payload: wsState });
  }, [wsState]);

  useEffect(() => {
    dispatch({ type: 'SET_CONNECTED', payload: connected });
  }, [connected]);

  useEffect(() => {
    dispatch({ type: 'SET_INTERLOCKS', payload: interlocks });
  }, [interlocks]);

  const selectNode = useCallback((nodeId) => {
    dispatch({ type: 'SET_SELECTED_NODE', payload: nodeId });
  }, []);

  const updateTelemetry = useCallback((nodeId, value) => {
    sendMessage({ type: 'update_telemetry', node_id: nodeId, value });
  }, [sendMessage]);

  const updatePermit = useCallback((nodeId, permits) => {
    sendMessage({ type: 'update_permit', node_id: nodeId, permits });
  }, [sendMessage]);

  return (
    <GraphContext.Provider
      value={{
        ...state,
        selectNode,
        updateTelemetry,
        updatePermit,
      }}
    >
      {children}
    </GraphContext.Provider>
  );
}

export function useGraph() {
  const ctx = useContext(GraphContext);
  if (!ctx) throw new Error('useGraph must be used within a GraphProvider');
  return ctx;
}
