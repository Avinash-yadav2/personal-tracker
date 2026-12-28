'use client';
import { useState } from 'react';
import { Mic, Pencil, Plus } from 'lucide-react';
import { uid, useStore } from '@/lib/store';
import { PROMPTS } from '@/lib/seed/grow';
import { studied } from '@/lib/study';
import { diffDays, hours, weekStart } from '@/lib/date';
import { TopBar } from '@/components/Shell';
import { useEditor } from '@/components/Editor';
import { Fold, StepList } from '@/components/parts';
import { Empty, Panel } from '@/components/ui';

export default function Grow() {
  const { s, today, save, day } = useStore(), { edit } = useEditor(), [skip, setSkip] = useState(0), list = [...s.tracks].sort((a, b) => a.order - b.order);
  const n = PROMPTS.length, prompt = PROMPTS[(((diffDays('2026-01-01', today) + skip) % n) + n) % n], wk = s.sessions.filter(x => x.area === 'grow' && x.date >= weekStart(today)).reduce((a, x) => a + x.minutes, 0);
  const log = (min: number, id: string, label: string) => save('sessions', { id: uid(), date: today, minutes: min, area: 'grow', refId: id, label }, `${min} minutes of ${label.toLowerCase()} saved`);
  return <><TopBar title="Growth" sub="Personality and skills, one step at a time" />
    <div className="cols"><Panel title="Skills" aside={<button className="link" onClick={() => edit('tracks')}><Plus size={16} />Add skill</button>}>
      {list.map((t, i) => { const d = t.steps.filter(x => x.doneOn).length, next = t.steps.find(x => !x.doneOn); return <Fold key={t.id} open={!i} title={t.name} sub={next ? `Next: ${next.title}` : t.steps.length ? 'All steps done' : 'No steps yet'} aside={<span className="tag grow">{d}/{t.steps.length}</span>}>
        {t.why && <p>{t.why}</p>}{t.daily && <p className="mt"><b>Every day.</b> {t.daily}</p>}
        <div className="actions mt"><button className="btn soft sm" onClick={() => log(15, t.id, t.name)}>I practised 15 min</button><button className="btn soft sm" onClick={() => log(30, t.id, t.name)}>30 min</button><button className="btn soft sm" onClick={() => edit('tracks', t)}><Pencil size={15} />Edit</button></div>
        <div className="mt"><StepList tone="grow" steps={t.steps} onChange={steps => save('tracks', { ...t, steps })} /></div></Fold>; })}
      {!list.length && <Empty>No skills yet. Add the first one.</Empty>}</Panel>
      <div className="stack"><section className="scale"><h2>{prompt}</h2><p>Speak for 2 minutes in English, out loud. Make your point, give a reason, add an example, then repeat the point.</p><div className="actions mt"><button className="btn gold" onClick={() => { log(10, 'speaking', 'Speaking'); day(today, { op: 'done', value: { id: 'speak', on: true } }); }}><Mic size={18} />Done speaking</button><button className="btn" style={{ background: 'var(--brand2)' }} onClick={() => setSkip(skip + 1)}>Another topic</button></div></section>
        <Panel title={`${hours(wk)} this week`} sub={`${hours(studied(s, today, 'grow'))} today`}><p className="sub">Two skills at a time is enough. Finish the open steps in Speaking and one earning skill before starting a third.</p></Panel></div></div></>;
}
