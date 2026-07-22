import { useState, useEffect } from 'react';
import { useGraph } from '../context/GraphContext';
import './StatusBar.css';

export function StatusBar() {
  const { graphData, connected } = useGraph();
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const id = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const counts = { normal: 0, warning: 0, alert: 0 };
  if (graphData?.nodes) {
    graphData.nodes.forEach((n) => {
      const s = n.real_time_state.signal_status;
      if (s === 'Alert') counts.alert++;
      else if (s === 'Warning') counts.warning++;
      else counts.normal++;
    });
  }

  return (
    <header className="status-bar" id="status-bar">
      <div className="sb__left">
        <div className="sb__logo">
          <span className="sb__logo-diamond">◇</span>
          <h1 className="sb__title">AEGISGRAPH</h1>
          <span className="sb__subtitle">SECURITY CONTROL CENTER</span>
        </div>
      </div>

      <div className="sb__center">
        <div className="sb__counts">
          <span className="sb__count sb__count--normal">
            <span className="sb__dot sb__dot--normal" />
            <span className="sb__count-num">{counts.normal}</span> Normal
          </span>
          <span className="sb__count sb__count--warning">
            <span className="sb__dot sb__dot--warning" />
            <span className="sb__count-num">{counts.warning}</span> Warning
          </span>
          <span className="sb__count sb__count--alert">
            <span className="sb__dot sb__dot--alert" />
            <span className="sb__count-num">{counts.alert}</span> Alert
          </span>
        </div>
      </div>

      <div className="sb__right">
        <div className={`sb__conn ${connected ? 'sb__conn--live' : 'sb__conn--off'}`}>
          <span className="sb__conn-dot" />
          <span>{connected ? 'LIVE' : 'OFFLINE'}</span>
        </div>
        <div className="sb__clock">
          <span className="sb__clock-label">UTC</span>
          <span className="sb__clock-time">{time.toISOString().slice(11, 19)}</span>
        </div>
      </div>
    </header>
  );
}
