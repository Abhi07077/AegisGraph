import { useState, useEffect } from 'react';
import { GraphProvider, useGraph } from './context/GraphContext';
import { StatusBar }          from './components/StatusBar';
import { ControlPanel }       from './components/ControlPanel';
import { NetworkMap }          from './components/NetworkMap';
import { OperationsMonitor }   from './components/OperationsMonitor';
import './App.css';

function AppContent() {
  const { connected, graphData } = useGraph();
  const [hasConnected, setHasConnected] = useState(false);

  useEffect(() => {
    if (connected && graphData) setHasConnected(true);
  }, [connected, graphData]);

  /* ── Loading screen (before first connection) ── */
  if (!hasConnected) {
    return (
      <div className="app app--loading">
        <div className="load-screen">
          <div className="load-screen__diamond">◇</div>
          <h2 className="load-screen__title">AEGISGRAPH</h2>
          <p className="load-screen__text">Initializing Spatial-Temporal Risk Engine…</p>
          <div className="load-screen__bar-wrap">
            <div className="load-screen__bar" />
          </div>
          <p className="load-screen__sub">Connecting to ws://localhost:8000</p>
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      <StatusBar />
      <div className="app__body">
        <ControlPanel />
        <NetworkMap />
        <OperationsMonitor />
      </div>

      {/* Connection-lost overlay */}
      {!connected && (
        <div className="conn-lost">
          <div className="conn-lost__box">
            <div className="conn-lost__icon">⚠</div>
            <h2 className="conn-lost__title">CONNECTION LOST</h2>
            <p className="conn-lost__msg">FREEZING LAST KNOWN STATE</p>
            <div className="conn-lost__loader">
              <div className="conn-lost__loader-bar" />
            </div>
            <p className="conn-lost__sub">Attempting to reconnect…</p>
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <GraphProvider>
      <AppContent />
    </GraphProvider>
  );
}
