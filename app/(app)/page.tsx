'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { BriefcaseBusiness, CircleAlert, CircleCheck, Flame, Pencil, Plus, Zap } from 'lucide-react';
import { useStore, uid } from '@/lib/store';
import { coach, scores, streak, timeline, type Entry } from '@/lib/today';
import { dayOf, menuFor, sumMeals, targets, toMeal } from '@/lib/health';
import { examSeason, studied, upcomingExams } from '@/lib/study';
import { clock, diffDays, hours, inDays, mins, niceFull, DOW, weekday } from '@/lib/date';
import { isDate } from '@/lib/clean';
import type { Slot } from '@/lib/types';
import { TopBar } from '@/components/Shell';
import { WeightDial } from '@/components/WeightDial';
import { DayNav, MealSheet } from '@/components/parts';
import { useEditor } from '@/components/Editor';
import { PlanEditor } from '@/components/PlanEditor';
import { Chk, Meter, Panel, pct } from '@/components/ui';

export default function Today() {
  const { s, today, now, day, say } = useStore(), { edit } = useEditor(), router = useRouter();
  const [date, setDate] = useState(() => {
    const requested = typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get('date');
    return isDate(requested) ? requested : today;
  }), [meal, setMeal] = useState<Slot | null>(null), [editingPlan, setEditingPlan] = useState(false);
  const p = s.profile, log = dayOf(s.days, date), t = targets(p, s.days, date), ate = sumMeals(log.meals), sc = scores(s, date, today), run = streak(s, today);
  const list = timeline(s, date, today), isToday = date === today, season = examSeason(s.subjects, today), exam = upcomingExams(s.subjects, today)[0];
  const next = isToday ? list.find(e => !e.done && e.kind !== 'work' && e.time && mins(e.time) + e.minutes >= now) ?? null : null;
  const study = list.find(e => e.kind === 'study');
  const toggle = (e: Entry) => {
    if (e.kind !== 'meal') return day(date, { op: 'done', value: { id: e.id, on: !log.done.includes(e.id) } });
    const slot = e.ref as Slot, logged = log.meals.filter(m => m.slot === slot);
    if (logged.length) { day(date, { op: 'removeMeals', value: logged.map(m => m.id) }); return say('Meal removed', () => day(date, { op: 'addMeals', value: logged })); }
    const items = e.foods ? e.foods.flatMap(({ id, qty }) => { const food = s.foods.find(x => x.id === id); return food ? [{ food, qty }] : []; }) : menuFor(s, date, t.kcal)?.slots.find(x => x.id === slot)?.items ?? [];
    if (!items.length) return say('Add a food to this meal before logging it', undefined, true);
    const add = items.map(i => toMeal(i.food, i.qty, slot, uid()));
    day(date, { op: 'addMeals', value: add }); say(`${e.title} logged, ${Math.round(sumMeals(add).kcal)} kcal`, () => day(date, { op: 'removeMeals', value: add.map(m => m.id) }));
  };
  const open = (e: Entry) => e.kind === 'custom' ? setEditingPlan(true) : e.kind === 'meal' ? setMeal(e.ref as Slot) : e.kind === 'train' ? router.push('/body?tab=train') : e.kind === 'study' ? router.push('/study') : e.kind === 'habit' ? (s.habits.some(h => h.id === e.id) ? edit('habits', s.habits.find(h => h.id === e.id)) : router.push('/body?tab=train')) : e.kind === 'event' ? (e.ref!.startsWith('exam-') ? router.push(`/study/${e.ref!.slice(5)}`) : edit('events', s.events.find(x => x.id === e.ref))) : router.push('/profile?tab=routine');
  const hi = now < 720 ? 'Good morning' : now < 1020 ? 'Good afternoon' : 'Good evening';
  return <>
    <TopBar title={`${hi}, ${p.name.split(' ')[0]}`} sub={`${DOW[weekday(today)]}, ${niceFull(today)}${season && exam ? `. Exam season, ${exam.code} ${inDays(diffDays(today, exam.examDate))}` : ''}`} />
    <div className="cols home">
      <div className="stack">
        <WeightDial />
        <Panel className="o2" title="Your plan" aside={<div className="actions"><button type="button" className="icon" aria-label="Edit this day’s plan" title="Edit this day’s plan" onClick={() => setEditingPlan(true)}><Pencil size={17} /></button><DayNav date={date} onChange={setDate} /></div>}>
          <ul className="line">{list.map(e => <li key={e.id} className={`${e.area} ${e.done ? 'done' : ''} ${e.id === next?.id ? 'next' : ''}`}>
            <time>{clock(e.time) || 'All day'}</time>
            {e.kind === 'work' ? <span className="worklogo"><BriefcaseBusiness size={17} /></span> : <Chk on={e.done} label={e.title} onClick={() => toggle(e)} />}
            <button onClick={() => open(e)}><b>{e.title}</b>{e.sub && <p className="sub">{e.sub}</p>}</button>
            {e.id === next?.id && (e.kind === 'train' || e.kind === 'study') ? <button className="btn sm" onClick={() => open(e)}>Start</button> : <span />}
          </li>)}</ul>
          <div className="actions mt"><button className="link" onClick={() => edit('events', { date })}><Plus size={16} />Add event</button><button className="link" onClick={() => edit('habits')}><Plus size={16} />Add routine item</button></div>
        </Panel>
      </div>
      <div className="stack">
        {isToday && <Panel className="o1" title="Coach">{coach(s, today, now).slice(0, 3).map(a => <Link key={a.title} href={a.href} className={`advice ${a.tone}`}>{a.tone === 'good' ? <CircleCheck size={20} /> : a.tone === 'warn' ? <CircleAlert size={20} /> : <Zap size={20} />}<div><b>{a.title}</b><p className="sub">{a.text}</p></div></Link>)}</Panel>}
        <Panel className="o2" title={`${isToday ? 'Today' : 'This day'} so far: ${pct(sc.total)}`} aside={run > 0 ? <span className="tag eat"><Flame size={13} style={{ verticalAlign: -2 }} /> {run} day{run > 1 ? 's' : ''}</span> : undefined}>
          <Meter tone="eat" label="Calories" value={ate.kcal} max={t.kcal} text={`${Math.round(ate.kcal)} of ${t.kcal}`} />
          <Meter tone="eat" label="Protein" value={ate.protein} max={t.protein} text={`${Math.round(ate.protein)} of ${t.protein} g`} />
          <Meter tone="event" label="Water" value={log.water} max={p.waterGoal} text={`${log.water / 1000} of ${p.waterGoal / 1000} L`} />
          <div className="actions mt"><button className="btn soft sm" onClick={() => day(date, { op: 'water', value: 250 })}>+ 250 ml</button><button className="btn soft sm" onClick={() => day(date, { op: 'water', value: 500 })}>+ 500 ml</button><button className="btn soft sm" disabled={!log.water} onClick={() => day(date, { op: 'water', value: -250 })} aria-label="Remove 250 ml of water">− 250</button></div>
          <div className="mt">{study && <Meter tone="study" label="Study" value={study.done ? 1 : studied(s, date)} max={study.done ? 1 : study.minutes} text={`${hours(studied(s, date))} of ${hours(study.minutes)}`} />}
            <Meter tone="grow" label="Routine" value={sc.habits} max={1} text={pct(sc.habits)} /></div>
        </Panel>
        <Panel className="o3" title="How was the day?">
          <div className="form"><label className="field"><span>Sleep last night (hours)</span><input key={`s${date}`} type="number" inputMode="decimal" min={0} max={16} step={0.25} defaultValue={log.sleep ?? ''} onBlur={e => { const v = e.target.value === '' ? null : Number(e.target.value); if (v !== log.sleep && e.target.validity.valid) day(date, { op: 'field', value: { key: 'sleep', val: v } }); }} /></label>
            <div className="field"><span>Energy</span><div className="days" style={{ gridTemplateColumns: 'repeat(5, 1fr)' }}>{[1, 2, 3, 4, 5].map(n => <button key={n} aria-pressed={log.mood === n} aria-label={`Energy ${n} of 5`} onClick={() => day(date, { op: 'field', value: { key: 'mood', val: log.mood === n ? null : n } })}>{n}</button>)}</div></div>
            <label className="field wide"><span>Note</span><textarea key={`n${date}`} defaultValue={log.note} placeholder="One win, one thing to fix" onBlur={e => { if (e.target.value.trim() !== log.note) day(date, { op: 'field', value: { key: 'note', val: e.target.value.trim() } }); }} /></label></div>
        </Panel>
      </div>
    </div>
    {meal && <MealSheet date={date} slot={meal} onClose={() => setMeal(null)} />}
    {editingPlan && <PlanEditor date={date} entries={list} onClose={() => setEditingPlan(false)} />}
  </>;
}
