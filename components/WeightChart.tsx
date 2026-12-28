'use client';
import { useState, type PointerEvent } from 'react';
import { useStore } from '@/lib/store';
import { plannedWeight, weights } from '@/lib/health';
import { addDays, diffDays, nice } from '@/lib/date';
export function WeightChart() {
  const { s, today } = useStore(), [hot, setHot] = useState<number | null>(null), p = s.profile, ws = weights(s.days, today);
  const from = ws[0] && ws[0].date < p.startDate ? ws[0].date : p.startDate, days = Math.max(56, diffDays(from, today) + 28), W = 560, H = 230, L = 34, R = 8, T = 10, B = 26;
  const vals = [...ws.map(w => w.kg), p.startWeight, plannedWeight(p, addDays(from, days))], lo = Math.floor(Math.min(...vals)) - 1, hi = Math.ceil(Math.max(...vals)) + 1;
  const x = (d: string) => L + diffDays(from, d) / days * (W - L - R), y = (v: number) => T + (hi - v) / (hi - lo) * (H - T - B), step = Math.ceil((hi - lo) / 6);
  const plan = Array.from({ length: 41 }, (_, i) => addDays(from, Math.round(days * i / 40))).map(d => `${x(d)},${y(plannedWeight(p, d))}`).join(' ');
  const move = (e: PointerEvent<SVGSVGElement>) => { if (!ws.length) return; const r = e.currentTarget.getBoundingClientRect(), at = (e.clientX - r.left) / r.width * W; setHot(ws.reduce((b, w, i) => Math.abs(x(w.date) - at) < Math.abs(x(ws[b].date) - at) ? i : b, 0)); };
  const h = hot !== null ? ws[hot] : null;
  return <><div className="legend"><span><i />Your weight</span><span><i className="dash" />Plan</span></div><div className="chart" onPointerLeave={() => setHot(null)}>
    {h && <div className="tip" style={{ left: `${Math.min(86, Math.max(14, x(h.date) / W * 100))}%` }}>{nice(h.date)}: {h.kg.toFixed(1)} kg</div>}
    <svg viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerDown={move} role="img" aria-label={ws.length ? `Weight from ${ws[0].kg} kg on ${nice(ws[0].date)} to ${ws.at(-1)!.kg} kg on ${nice(ws.at(-1)!.date)}` : 'No weigh-ins yet'}>
      {Array.from({ length: Math.floor((hi - lo) / step) + 1 }, (_, i) => lo + i * step).map(v => <g key={v}><line className="grid" x1={L} x2={W - R} y1={y(v)} y2={y(v)} /><text x={L - 7} y={y(v) + 4} textAnchor="end">{v}</text></g>)}
      {[0, .25, .5, .75, 1].map(f => { const d = addDays(from, Math.round(days * f)); return <text key={f} x={x(d)} y={H - 6} textAnchor={f === 0 ? 'start' : f === 1 ? 'end' : 'middle'}>{nice(d)}</text>; })}
      <polyline className="plan" points={plan} /><polyline className="real" points={ws.map(w => `${x(w.date)},${y(w.kg)}`).join(' ')} />
      {ws.filter((_, i) => ws.length < 40 || i === hot || i === ws.length - 1).map(w => <circle key={w.date} className="pt" cx={x(w.date)} cy={y(w.kg)} r={w === h ? 6 : 4.5} />)}
    </svg></div></>;
}
