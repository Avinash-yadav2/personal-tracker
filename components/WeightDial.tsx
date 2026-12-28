'use client';
import { currentWeight, plannedWeight, targets, weights } from '@/lib/health';
import { nice, niceFull } from '@/lib/date';
import { useStore } from '@/lib/store';
import { useEditor } from './Editor';

/** The app's centrepiece: the window of a shop scale. Needle = you, gold tick = goal, dotted mark = where the plan expects you today. */
export function WeightDial() {
  const { s, today } = useStore(), { weigh } = useEditor(), p = s.profile;
  const kg = currentWeight(p, s.days, today), t = targets(p, s.days, today), last = weights(s.days, today).at(-1), plan = plannedWeight(p, today);
  const lo = Math.floor(Math.min(p.startWeight, kg)) - 1, hi = Math.ceil(Math.max(p.goalWeight, kg)) + 1, span = hi - lo;
  const C = { x: 180, y: 372, r: 318 }, ang = (v: number) => (Math.min(hi, Math.max(lo, v)) - lo) / span * 54 - 27;
  const at = (v: number, r: number) => { const a = ang(v) * Math.PI / 180; return [C.x + r * Math.sin(a), C.y - r * Math.cos(a)].map(n => Math.round(n * 100) / 100); };
  const tick = (v: number, a: number, b: number) => { const [x1, y1] = at(v, a), [x2, y2] = at(v, b); return { x1, y1, x2, y2 }; };
  const small = span > 14 ? 2 : 5, label = span > 26 ? 5 : span > 12 ? 2 : 1, gain = kg - p.startWeight, [gx, gy] = at(p.goalWeight, C.r + 13);
  return (
    <section className="scale" aria-label="Weight">
      <div className="window">
        <svg viewBox="30 22 300 122" role="img" aria-label={`${kg.toFixed(1)} kg now. Goal ${p.goalWeight} kg. The plan expects ${plan.toFixed(1)} kg today.`}>
          {Array.from({ length: span * small + 1 }, (_, i) => { const v = lo + i / small, whole = i % small === 0; return <line key={i} className="tick" strokeWidth={whole ? 2 : 1} opacity={whole ? 1 : .55} {...tick(v, C.r, C.r - (whole ? 18 : 9))} />; })}
          {Array.from({ length: span + 1 }, (_, i) => lo + i).filter(v => (v - lo) % label === 0 && v !== lo && v !== hi && Math.abs(v - p.goalWeight) >= label * .8).map(v => { const [x, y] = at(v, C.r + 13); return <text key={v} x={x} y={y + 4}>{v}</text>; })}
          <text className="goal" x={gx} y={gy + 4}>{p.goalWeight}</text><line stroke="var(--gold)" strokeWidth={5} {...tick(p.goalWeight, C.r, C.r - 20)} />
          <line stroke="var(--on)" strokeWidth={3} strokeDasharray="3 3" {...tick(plan, C.r - 4, C.r - 34)} />
          <g className="arm" style={{ transform: `rotate(${ang(kg)}deg)`, transformOrigin: `${C.x}px ${C.y}px` }}><line className="needle" x1={C.x} x2={C.x} y1={C.y - C.r + 4} y2={C.y - 215} /></g>
        </svg>
      </div>
      <div className="foot"><div className="kg">{kg.toFixed(1)} <small>kg</small></div><button className="btn gold" onClick={() => weigh()}>Log weight</button></div>
      <p>{t.reached ? `Goal of ${p.goalWeight} kg reached. Food is now set to hold it.` : `${t.left.toFixed(1)} kg to go. ${t.trend !== null ? 'At your real pace' : `At ${p.pace} kg a week`} you reach ${p.goalWeight} kg around ${niceFull(t.eta)}.`} {last ? `Last weighed ${last.date === today ? 'today' : nice(last.date)}${Math.abs(gain) >= .05 ? `, ${gain > 0 ? 'up' : 'down'} ${Math.abs(gain).toFixed(1)} kg since the start` : ''}.` : 'This is your starting weight.'}</p>
    </section>
  );
}
