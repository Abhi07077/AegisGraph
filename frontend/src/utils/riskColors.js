/**
 * AegisGraph — HSL Dynamic Risk Color Engine
 *
 * Implements the spec's 3-zone color model:
 *   Safe    (R < 0.5)  : Green tones
 *   Warning (0.5 ≤ R < 0.8) : Yellow → Amber transition
 *   Alert   (R ≥ 0.8)  : Red → Deep Crimson
 */

export function getRiskColor(score) {
  const s = Math.max(0, Math.min(1, score));

  if (s < 0.5) {
    // Green — Hue 120, lightness 45→35
    const t = s / 0.5;
    const lightness = 45 - t * 10;
    return `hsl(120, 70%, ${lightness}%)`;
  }

  if (s < 0.8) {
    // Yellow→Amber — Hue 60→30, lightness 45→35
    const t = (s - 0.5) / 0.3;
    const hue = 60 - t * 30;
    const lightness = 45 - t * 10;
    return `hsl(${hue}, 85%, ${lightness}%)`;
  }

  // Red→Crimson — Hue 0, lightness 40→20
  const t = (s - 0.8) / 0.2;
  const lightness = 40 - t * 20;
  return `hsl(0, 90%, ${lightness}%)`;
}

export function getRiskGlow(score) {
  if (score < 0.8) return 'none';
  const t = (score - 0.8) / 0.2;
  const spread = 15 + t * 25;
  const alpha = 0.3 + t * 0.4;
  return `0 0 ${spread}px rgba(220, 38, 38, ${alpha.toFixed(2)})`;
}

export function getRiskLabel(score) {
  if (score >= 0.8) return 'Alert';
  if (score >= 0.5) return 'Warning';
  return 'Normal';
}

export function getRiskTextColor(score) {
  if (score >= 0.8) return '#fca5a5';
  if (score >= 0.5) return '#fbbf24';
  return '#86efac';
}

export function getRiskBgColor(score) {
  if (score >= 0.8) return 'rgba(239, 68, 68, 0.08)';
  if (score >= 0.5) return 'rgba(251, 191, 36, 0.06)';
  return 'rgba(34, 197, 94, 0.05)';
}
