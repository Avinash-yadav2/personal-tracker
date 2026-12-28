'use client';
import { useState } from 'react';
import { Pencil, Plus } from 'lucide-react';
import { uid, useStore } from '@/lib/store';
import { goalMath } from '@/lib/today';
import { examSeason, readiness, upcomingExams } from '@/lib/study';
import { currentWeight, targets } from '@/lib/health';
import { niceFull } from '@/lib/date';
import { moneySteps } from '@/lib/seed/grow';
import type { Goal } from '@/lib/types';
import { TopBar } from '@/components/Shell';
import { useEditor } from '@/components/Editor';
import { StepList } from '@/components/parts';
import { Empty, inr, Meter, Panel, pct, Stat } from '@/components/ui';

export default function Goals() {
  const { s, today } = useStore(), { edit } = useEditor(), p = s.profile, kg = currentWeight(p, s.days, today), t = targets(p, s.days, today), ex = upcomingExams(s.subjects, today), ready = ex.length ? ex.reduce((a, x) => a + readiness(x), 0) / ex.length : 0;
  const span = p.goalWeight - p.startWeight;
  return <><TopBar title="Goals" sub="A number, a date and the next step" />
    <div className="cols"><div className="stack">{[...s.goals].sort((a, b) => a.order - b.order).map(g => <GoalPanel key={g.id} g={g} />)}{!s.goals.length && <Panel><Empty>No goals yet. Add one with a number and a date.</Empty></Panel>}<button className="btn" onClick={() => edit('goals')}><Plus size={18} />Add goal</button></div>
      <div className="stack"><Panel title="Built into Heft" sub="These update from your logs"><Meter tone="eat" label={`Reach ${p.goalWeight} kg`} value={Math.max(0, kg - p.startWeight)} max={span > 0 ? span : 1} text={t.reached ? 'Reached' : `${kg.toFixed(1)} kg now`} />{ex.length > 0 && <Meter tone="study" label="Ready for semester exams" value={ready} max={1} text={pct(ready)} />}</Panel>
        <Panel title="Which goal comes first"><ul className="prose">{examSeason(s.subjects, today) ? <><li>Until your last paper: exams first, food and sleep always, 3 short workouts a week.</li><li>Money work: 20 minutes a day at most. Choose your offer and collect samples.</li><li>After the last paper: 60 to 90 minutes a day of client work in your old study slot.</li></> : <><li>Food and sleep every day. They power everything else.</li><li>Client work 60 to 90 minutes on weekday evenings, 3 hours on Saturday.</li><li>Study 45 to 60 minutes a day, so the next exams need no rescue plan.</li></>}</ul></Panel></div></div></>;
}
function GoalPanel({ g }: { g: Goal }) {
  const { s, today, save, say } = useStore(), { edit } = useEditor(), m = goalMath(g, today), [amt, setAmt] = useState(''), done = g.steps.filter(x => x.doneOn).length, late = !!g.deadline && g.deadline < today, won = g.kind === 'money' && g.saved >= g.target;
  const add = (n: number) => { const v = Number(amt); if (!(v > 0)) return; const saved = Math.max(0, g.saved + v * n); save('goals', { ...g, saved }); setAmt(''); say(n > 0 ? `${inr(v)} added` : `${inr(v)} taken out`, () => save('goals', { ...g })); };
  return <Panel title={g.title} sub={[g.deadline && `By ${niceFull(g.deadline)}`, g.why].filter(Boolean).join('. ')} aside={<button className="icon" aria-label={`Edit ${g.title}`} onClick={() => edit('goals', g)}><Pencil size={18} /></button>}>
    {g.kind === 'money' ? <><Meter tone="money" label="Saved" value={g.saved} max={g.target} text={`${inr(g.saved)} of ${inr(g.target)}`} />
      <form className="mt" style={{ display: 'flex', gap: 8 }} onSubmit={e => { e.preventDefault(); add(1); }}><input className="inp" type="number" min={1} step="any" inputMode="decimal" aria-label="Amount" placeholder="Amount in ₹" value={amt} onChange={e => setAmt(e.target.value)} /><button className="btn" disabled={!amt}>Add</button><button type="button" className="btn soft" disabled={!amt} onClick={() => add(-1)}>Take out</button></form>
      {won ? <p className="mt"><b>You did it.</b> Set the next one.</p> : late ? <p className="mt badtext">The date has passed with {inr(m.left)} left. Edit the goal and pick a new date.</p> : <div className="mt2"><div className="stats"><Stat label="needed each month">{inr(m.perMonth)}</Stat><Stat label="from salary">{inr(Math.min(g.monthlySave, m.perMonth))}</Stat><Stat label={`projects a month at ${inr(g.price)}`}>{g.price ? Math.ceil(m.clients * 10) / 10 : '–'}</Stat></div><p className="sub mt">{m.fromWork > 0 ? g.price ? `Salary savings leave ${inr(m.fromWork)} a month to earn. Counting 70% of each project after tools and tax, that is about ${Math.max(1, Math.ceil(m.clients * m.months))} projects before the deadline. If 1 in 25 messages becomes a client, plan for about ${Math.max(1, Math.ceil(m.clients * m.months)) * 25} good messages. That rate is only a starting guess, so replace it with your own.` : `Salary savings leave ${inr(m.fromWork)} a month to earn. Set a project price to see how many you need.` : 'Your salary savings alone reach this on time.'}</p></div>}</>
      : <Meter tone="grow" label="Steps" value={done} max={g.steps.length || 1} text={`${done} of ${g.steps.length}`} />}
    <h3 className="mt2">Work plan{g.steps.length > 0 && <span className="sub"> {done} of {g.steps.length} done</span>}</h3>
    {g.kind === 'money' && !g.steps.length && <button className="btn soft sm mt" onClick={() => save('goals', { ...g, steps: moneySteps(uid()) }, 'Plan added')}>Use the freelance plan</button>}
    <StepList tone={g.kind === 'money' ? 'money' : 'grow'} steps={g.steps} onChange={steps => save('goals', { ...g, steps })} /></Panel>;
}
