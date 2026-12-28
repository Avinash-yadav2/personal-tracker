'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useStore } from '@/lib/store';
import { allEvents, hasData, planOf, scores, timeline } from '@/lib/today';
import { dayOf, sumMeals, workoutFor } from '@/lib/health';
import { examSeason, studied } from '@/lib/study';
import { DAY_NAMES } from '@/lib/seed/training';
import { addDays, addMonths, clock, diffDays, DOW, hours, mins, monthName, nice, niceFull, parse, range, weekday, weekStart } from '@/lib/date';
import type { CalEvent } from '@/lib/types';
import { TopBar } from '@/components/Shell';
import { useEditor } from '@/components/Editor';
import { Empty, inr, Panel, pct, Seg } from '@/components/ui';

const tone = (e: CalEvent) => ({ exam: 'study', college: 'study', work: 'work', health: 'eat', holiday: 'money', event: 'event' })[e.type];
export default function CalendarPage() {
  const { s, today } = useStore(), { edit } = useEditor(), [view, setView] = useState<'month' | 'week' | 'day'>('month'), [sel, setSel] = useState(today);
  const move = (n: number) => setSel(view === 'month' ? (() => { const m = addMonths(sel, n), last = parse(addDays(addMonths(m, 1), -1)).getDate(); return m.slice(0, 8) + String(Math.min(last, parse(sel).getDate())).padStart(2, '0'); })() : addDays(sel, view === 'week' ? n * 7 : n));
  const ws = weekStart(sel), title = view === 'month' ? monthName(sel) : view === 'week' ? `${nice(ws)} to ${nice(addDays(ws, 6))}` : niceFull(sel);
  return <><TopBar title="Calendar" sub="Your plan and what really happened" />
    <div className="actions" style={{ alignItems: 'center', marginBottom: 14, justifyContent: 'space-between' }}>
      <div style={{ display: 'flex', alignItems: 'center' }}><button className="icon" aria-label={`Previous ${view}`} onClick={() => move(-1)}><ChevronLeft /></button><h2 style={{ minWidth: 148, textAlign: 'center' }}>{title}</h2><button className="icon" aria-label={`Next ${view}`} onClick={() => move(1)}><ChevronRight /></button></div>
      <div className="actions"><button className="btn soft sm" style={{ background: 'var(--surface)' }} onClick={() => setSel(today)}>Today</button><Seg label="View" value={view} onChange={setView} items={[['month', 'Month'], ['week', 'Week'], ['day', 'Day']]} /><button className="btn sm" onClick={() => edit('events', { date: sel })}><Plus size={16} />Event</button></div></div>
    {view === 'month' ? <div className="cols calcols"><Month sel={sel} setSel={setSel} /><DayPanel date={sel} /></div> : <Hours days={view === 'week' ? range(ws, 7) : [sel]} open={d => { setSel(d); setView('day'); }} />}
  </>;
}
function Month({ sel, setSel }: { sel: string; setSel: (d: string) => void }) {
  const { s, today } = useStore(), first = sel.slice(0, 7) + '-01', start = weekStart(first), count = Math.ceil((diffDays(start, first) + diffDays(first, addMonths(first, 1))) / 7) * 7;
  return <div><div className="cal">{[1, 2, 3, 4, 5, 6, 0].map(d => <div key={d} className="dow">{DOW[d]}</div>)}{range(start, count).map(d => {
    const ev = allEvents(s, d), logged = d <= today && hasData(s, d), score = logged ? scores(s, d, today).total : 0, w = dayOf(s.days, d).weight, chips: [string, string, boolean][] = ev.map(e => [e.title, tone(e), e.type === 'exam']);
    if (w) chips.push([`${w.toFixed(1)} kg`, 'eat', false]);
    const plan = d >= today ? planOf(s, today).days.find(x => x.date === d) : null, codes = [...new Map(plan?.blocks.map(b => [b.code, b.color]))];
    if (codes.length) codes.forEach(([c, color]) => chips.push([c, `s${color}`, false]));
    else if (d >= today && !ev.some(e => e.type === 'exam')) { const wk = workoutFor(s, d, examSeason(s.subjects, d)); if (wk.day) chips.push([DAY_NAMES[wk.day].split(' ')[0], 'train', false]); }
    return <button key={d} className={`cell ${d.slice(0, 7) !== sel.slice(0, 7) ? 'out' : ''} ${d === today ? 'today' : ''} ${d === sel ? 'sel' : ''} ${weekday(d) === 0 ? 'sun' : ''}`} aria-pressed={d === sel} aria-label={`${niceFull(d)}${chips.length ? ': ' + chips.map(c => c[0]).join(', ') : ''}${logged ? `. Day score ${pct(score)}` : ''}`} onClick={() => setSel(d)}>
      <span className="n">{parse(d).getDate()}</span>{chips.slice(0, 2).map(([t, c, solid], i) => <span key={i} className={`ev ${c} ${solid ? 'solid' : ''}`}>{t}</span>)}{chips.length > 2 && <span className="sub" style={{ fontSize: 11 }}>+{chips.length - 2}</span>}{logged && <span className="score"><i style={{ width: pct(score) }} /></span>}</button>; })}</div>
    <p className="sub mt">The green line shows how much of the day’s plan you finished.</p></div>;
}
function DayPanel({ date }: { date: string }) {
  const { s, today } = useStore(), { edit } = useEditor(), router = useRouter(), ev = allEvents(s, date), log = dayOf(s.days, date), past = date <= today && hasData(s, date), ate = sumMeals(log.meals), plan = date >= today ? planOf(s, today).days.find(x => x.date === date) : null, w = workoutFor(s, date, examSeason(s.subjects, date)), spent = s.expenses.filter(e => e.date === date && e.type === 'expense').reduce((a, e) => a + e.amount, 0);
  const facts: [string, string][] = past ? [['Day score', pct(scores(s, date, today).total)], ['Calories', `${Math.round(ate.kcal)} kcal`], ['Protein', `${Math.round(ate.protein)} g`], ['Study', hours(studied(s, date))], ...(log.weight ? [['Weight', `${log.weight.toFixed(1)} kg`] as [string, string]] : []), ...(log.sleep ? [['Sleep', `${log.sleep} h`] as [string, string]] : []), ...(spent ? [['Spent', inr(spent)] as [string, string]] : [])] : [];
  return <Panel title={`${DOW[weekday(date)]}, ${niceFull(date)}`} aside={<button className="link" onClick={() => edit('events', { date })}><Plus size={16} />Add event</button>}>
    {ev.map(e => <button key={e.id} className={`row ${tone(e)}`} onClick={() => e.id.startsWith('exam-') ? router.push(`/study/${e.id.slice(5)}`) : edit('events', s.events.find(x => x.id === e.id))}><span className="dot" /><div className="body"><b>{e.title}</b><p className="sub">{[e.time ? `${clock(e.time)}${e.endTime ? ` to ${clock(e.endTime)}` : ''}` : 'All day', e.note].filter(Boolean).join('. ')}</p></div></button>)}
    {plan?.blocks.map((b, i) => <button key={i} className={`row s${b.color}`} onClick={() => router.push(`/study/${b.subjectId}`)}><span className="dot" /><div className="body"><b>{b.code}</b> {b.title}<p className="sub">{hours(b.minutes)}</p></div></button>)}
    {w.day && date >= today && !ev.some(e => e.type === 'exam') && <button className="row train" onClick={() => router.push('/body?tab=train')}><span className="dot" /><div className="body"><b>{DAY_NAMES[w.day]}</b><p className="sub">{w.minutes} minutes from {clock(s.profile.trainTime)}</p></div></button>}
    {facts.map(([a, b]) => <div className="row" key={a}><div className="body">{a}</div><span className="end">{b}</span></div>)}
    {log.note && <p className="mt">{log.note}</p>}{!ev.length && !facts.length && !plan?.blocks.length && !w.day && <Empty>Nothing on this day yet.</Empty>}</Panel>;
}
const H0 = 5, H1 = 24, PX = 52;
function Hours({ days, open }: { days: string[]; open: (d: string) => void }) {
  const { s, today, now } = useStore(), { edit } = useEditor(), router = useRouter(), box = useRef<HTMLDivElement>(null);
  useEffect(() => { if (box.current) box.current.scrollTop = Math.max(0, (now / 60 - H0 - 2) * PX); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const y = (m: number) => (Math.min(H1 * 60, Math.max(H0 * 60, m)) / 60 - H0) * PX;
  return <div className="week" ref={box}><div className={`wgrid ${days.length === 1 ? 'one' : ''}`} style={{ '--n': days.length } as React.CSSProperties}><div className="whead" style={{ left: 0, zIndex: 5 }} />
    {days.map(d => <div key={d} className={`whead ${d === today ? 'today' : ''}`}><button onClick={() => open(d)}>{DOW[weekday(d)]} {parse(d).getDate()}</button>{allEvents(s, d).filter(e => !e.time).map(e => <button key={e.id} style={{ width: '100%' }} className={`ev ${tone(e)}`} onClick={() => edit('events', s.events.find(x => x.id === e.id))}>{e.title}</button>)}</div>)}
    <div className="whour" style={{ height: (H1 - H0) * PX }}>{range('2026-01-01', H1 - H0 - 1).map((_, i) => <span key={i} style={{ top: (i + 1) * PX }}>{clock(`${String(H0 + i + 1).padStart(2, '0')}:00`)}</span>)}</div>
    {days.map(d => { const list = timeline(s, d, today).filter(e => e.time), work = list.find(e => e.kind === 'work');
      // Long blocks fill the day column. Short items sit on top of them, and side by side with each other.
      const items = list.filter(e => e !== work).map(e => { const top = y(mins(e.time)); return { e, top, h: Math.max(24, y(mins(e.time) + e.minutes) - top), lane: 0, of: 1, from: 0 }; });
      const long = items.filter(i => i.h >= 74), short = items.filter(i => i.h < 74); short.forEach(i => { if (long.some(l => l.top < i.top + i.h && l.top + l.h > i.top)) i.from = 42; });
      let group: typeof items = [], end = -1; const close = () => { const n = Math.max(1, ...group.map(g => g.lane + 1)); group.forEach(g => { g.of = n; }); group = []; };
      for (const list of [long, short]) { for (const it of list) { if (it.top >= end) { close(); end = -1; } const used = new Set(group.filter(g => g.top + g.h > it.top).map(g => g.lane)); while (used.has(it.lane)) it.lane++; group.push(it); end = Math.max(end, it.top + it.h); } close(); end = -1; }
      const go = (e: typeof list[number]) => e.kind === 'event' ? e.ref!.startsWith('exam-') ? router.push(`/study/${e.ref!.slice(5)}`) : edit('events', s.events.find(x => x.id === e.ref)) : e.kind === 'habit' && s.habits.some(h => h.id === e.id) ? edit('habits', s.habits.find(h => h.id === e.id)) : e.kind === 'custom' ? router.push(`/?date=${d}`) : router.push(e.kind === 'meal' ? '/body' : e.kind === 'study' ? '/study' : '/body?tab=train');
      return <div key={d} className="wcol" style={{ height: (H1 - H0) * PX }}>{work && <div className="wev back work" style={{ top: y(mins(work.time)), height: y(mins(work.time) + work.minutes) - y(mins(work.time)), left: 0, right: 0 }}>Work</div>}
        {[...long, ...short].map(({ e, top, h, lane, of, from }) => <button key={e.id} title={`${clock(e.time)} ${e.title}`} className={`wev ${e.area} ${h < 74 ? 'short' : ''}`} style={{ top, height: h - 1, left: `calc(${from + lane / of * (100 - from)}% + 3px)`, width: `calc(${(100 - from) / of}% - 5px)`, color: e.done ? 'var(--muted)' : undefined, zIndex: 1 }} onClick={() => go(e)}>{e.title}</button>)}
        {d === today && now >= H0 * 60 && <div className="nowline" style={{ top: y(now) }} />}</div>; })}</div></div>;
}
