'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ExternalLink, Pause, Play, Plus, Square, X } from 'lucide-react';
import { uid, useStore } from '@/lib/store';
import { needInExam, readiness, studied, upcomingExams } from '@/lib/study';
import { planOf } from '@/lib/today';
import { addDays, clock, diffDays, hours, inDays, niceDay, relDay, weekStart, weekday } from '@/lib/date';
import { LINKS, PAPER } from '@/lib/seed/study';
import type { Subject } from '@/lib/types';
import { TopBar } from '@/components/Shell';
import { useEditor } from '@/components/Editor';
import { Empty, Panel, pct, Tabs, useTab } from '@/components/ui';

export default function Study() {
  const { s, today } = useStore(), tab = useTab('plan');
  return <><TopBar title="Study" sub={`${s.profile.course}${s.profile.college ? `, ${s.profile.college}` : ''}`} />
    <Tabs value={tab} items={[['plan', 'Exam plan'], ['subjects', 'Subjects'], ['marks', 'Marks'], ['method', 'Paper strategy'], ['links', 'Official links']]} />
    {tab === 'subjects' ? <Subjects /> : tab === 'marks' ? <Marks /> : tab === 'method' ? <Method /> : tab === 'links' ? <Links /> : <Plan key={today} />}</>;
}
const ExamCard = ({ x }: { x: Subject }) => { const { today } = useStore(), r = readiness(x); return <Link href={`/study/${x.id}`} className={`exam s${x.color}`}><h3>{x.code}</h3><p className="sub">{x.name}</p>{x.examDate && <><p className="big mt">{diffDays(today, x.examDate) >= 0 ? inDays(diffDays(today, x.examDate)).replace('in ', '') : 'Done'}</p><p className="sub">{niceDay(x.examDate)}<br />{clock(x.examTime)}</p></>}<div className="bar"><i style={{ width: pct(r) }} /></div><p className="sub">{pct(r)} ready</p></Link>; };

function Plan() {
  const { s, today, save } = useStore(), { edit } = useEditor(), exams = upcomingExams(s.subjects, today), { days, unplaced } = planOf(s, today), [all, setAll] = useState(false);
  const leave = exams.filter(x => s.profile.workDays.includes(weekday(x.examDate)) && x.examTime < s.profile.workEnd);
  return <div className="stack">
    {exams.length ? <div className="exams">{exams.map(x => <ExamCard key={x.id} x={x} />)}</div> : <Panel title="No exams scheduled"><Empty action={<button className="btn" onClick={() => edit('subjects')}>Add subject</button>}>Add exam dates to your subjects and Heft builds the day-by-day plan.</Empty></Panel>}
    <div className="cols">
      <div className="stack">{exams.length > 0 && <Panel title="Day by day" sub={unplaced.length ? undefined : 'Every remaining unit fits before its paper'}>
        {unplaced.length > 0 && <p className="badtext" role="alert">These do not fit in your study time: {unplaced.map(b => `${b.code} ${b.title}`).join(', ')}. Raise your study time in Profile, or accept skipping one.</p>}
        {(all ? days : days.slice(0, 5)).map(d => <div key={d.date} className="row" style={{ display: 'block' }}><div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}><h3>{relDay(d.date, today)}</h3><span className="sub">{d.minutes ? hours(d.minutes) : ''}</span></div>
          {d.exam.map(x => <p key={x.id} className={`s${x.color}`} style={{ marginTop: 6 }}><span className="tag">{x.code} exam at {clock(x.examTime)}</span></p>)}
          {d.blocks.map((b, i) => { const sub = s.subjects.find(x => x.id === b.subjectId)!, unit = sub.units.find(u => u.id === b.unitId); return <div key={i} className={`row s${b.color}`} style={{ borderTop: 0, padding: '6px 0' }}><span className="dot" /><Link className="body" href={`/study/${b.subjectId}`}><b>{b.code}</b> {b.title}<p className="sub">{hours(b.minutes)}</p></Link>{d.date === today && unit && <button className="btn soft sm" onClick={() => save('subjects', { ...sub, units: sub.units.map(u => u.id === unit.id ? { ...u, status: 1 } : u) }, 'Marked as studied. Plan updated.')}>Studied</button>}</div>; })}</div>)}
        {days.length > 5 && <button className="link" onClick={() => setAll(!all)}>{all ? 'Show less' : `Show all ${days.length} days`}</button>}
      </Panel>}</div>
      <div className="stack"><Timer />
        {leave.length > 0 && <Panel title="Get leave for these days"><p className="sub">These papers clash with your 9 to 5. Show your manager the AKTU date sheet this week.</p>{leave.map(x => <div className="row" key={x.id}><div className="body"><b>{niceDay(x.examDate)}</b></div><span className="sub">{x.code}, {clock(x.examTime)}</span></div>)}</Panel>}
        {exams.length > 0 && <Panel title="Check the dates"><p className="sub">These dates come from AKTU’s revised tentative schedule of 24 December 2026. AKTU can still change them, so check the final date sheet and your admit card. Edit any date by opening its subject.</p><a className="link" href={LINKS[3].url} target="_blank" rel="noreferrer">Open the date sheet <ExternalLink size={14} /></a></Panel>}
        <WeekStudy /></div>
    </div></div>;
}
function WeekStudy() {
  const { s, today, remove } = useStore(), from = weekStart(today), wk = s.sessions.filter(x => x.area === 'study' && x.date >= from).sort((a, b) => b.date.localeCompare(a.date));
  return <Panel title={`${hours(wk.reduce((a, x) => a + x.minutes, 0))} studied this week`}>{wk.slice(0, 6).map(x => <div className="row" key={x.id}><div className="body"><b>{x.label}</b><p className="sub">{relDay(x.date, today)}</p></div><span className="end">{hours(x.minutes)}</span><button className="icon sm" aria-label={`Delete ${x.label} session`} onClick={() => remove('sessions', x.id, 'Session deleted')}><X size={16} /></button></div>)}{!wk.length && <Empty>Start the timer and your sessions collect here.</Empty>}</Panel>;
}
type Run = { start: number; past: number; on: boolean; ref: string; len: number };
/** Keeps running if you leave the page: only the start time is stored, on this device. */
function Timer() {
  const { s, today, save, say } = useStore(), subs = s.subjects.filter(x => !x.lab || x.examDate), first = planOf(s, today).days[0]?.blocks[0]?.subjectId ?? subs[0]?.id ?? '';
  const [run, setRun] = useState<Run>({ start: 0, past: 0, on: false, ref: first, len: 25 }), [, tick] = useState(0), [manual, setManual] = useState('');
  const keep = (r: Run) => { setRun(r); try { localStorage.setItem('heft-timer', JSON.stringify(r)); } catch { /* timer still works on this page */ } };
  useEffect(() => { try { const r = JSON.parse(localStorage.getItem('heft-timer') ?? 'null'); if (r && typeof r.start === 'number' && typeof r.past === 'number') setRun(r); } catch { /* start fresh */ } }, []);
  useEffect(() => { if (!run.on) return; const i = setInterval(() => tick(n => n + 1), 1000); return () => clearInterval(i); }, [run.on]);
  const sec = Math.floor((run.past + (run.on ? Date.now() - run.start : 0)) / 1000), over = sec >= run.len * 60, label = s.subjects.find(x => x.id === run.ref)?.code ?? 'Study';
  const [rang, setRang] = useState(false);
  useEffect(() => { if (over && run.on && !rang) { setRang(true); say(`${run.len} minutes done. Take a 5-minute break.`); } if (!over && rang) setRang(false); }, [over, run.on, run.len, rang, say]);
  const add = (m: number) => { if (m < 1) return say('Study at least 1 minute to save it'); save('sessions', { id: uid(), date: today, minutes: Math.min(900, Math.round(m)), area: 'study', refId: run.ref, label }, `${hours(m)} saved for ${label}`); };
  return <Panel title="Focus timer" aside={<span className="sub">{hours(studied(s, today))} today</span>}>
    <div className="form"><label className="field"><span>Subject</span><select value={run.ref} onChange={e => keep({ ...run, ref: e.target.value })}>{s.subjects.map(x => <option key={x.id} value={x.id}>{x.code} {x.name}</option>)}</select></label><label className="field"><span>Length</span><select value={run.len} onChange={e => keep({ ...run, len: +e.target.value })}>{[25, 45, 60, 90].map(n => <option key={n} value={n}>{n} minutes</option>)}</select></label></div>
    <p className="timer" role="timer">{String(Math.floor(sec / 60)).padStart(2, '0')}:{String(sec % 60).padStart(2, '0')}</p>
    <div className="actions" style={{ justifyContent: 'center' }}>{run.on ? <button className="btn soft" onClick={() => keep({ ...run, on: false, past: sec * 1000 })}><Pause size={18} />Pause</button> : <button className="btn" onClick={() => keep({ ...run, on: true, start: Date.now() })}><Play size={18} />{sec ? 'Continue' : 'Start'}</button>}{sec > 0 && <button className="btn soft" onClick={() => { add(sec / 60); keep({ ...run, on: false, past: 0, start: 0 }); }}><Square size={16} />Finish and save</button>}</div>
    <form className="mt" style={{ display: 'flex', gap: 8 }} onSubmit={e => { e.preventDefault(); add(Number(manual) || 0); setManual(''); }}><input className="inp" type="number" min={1} max={900} inputMode="numeric" placeholder="Or add minutes by hand" aria-label="Minutes studied" value={manual} onChange={e => setManual(e.target.value)} /><button className="btn soft" disabled={!manual}>Add</button></form></Panel>;
}
function Subjects() {
  const { s } = useStore(), { edit } = useEditor(), sems = [...new Set(s.subjects.map(x => x.sem))].sort((a, b) => b - a);
  return <div className="stack">{sems.map((n, i) => <section key={n}><div className="top"><div><h2>Semester {n}</h2></div>{!i && <button className="btn soft sm" onClick={() => edit('subjects', { sem: n })}><Plus size={16} />Add subject</button>}</div><div className="exams">{s.subjects.filter(x => x.sem === n).sort((a, b) => +a.lab - +b.lab || a.code.localeCompare(b.code)).map(x => <ExamCard key={x.id} x={x} />)}</div></section>)}{!sems.length && <Panel><Empty action={<button className="btn" onClick={() => edit('subjects')}>Add subject</button>}>No subjects yet.</Empty></Panel>}</div>;
}
function Marks() {
  const { s, save } = useStore(), list = [...s.subjects].sort((a, b) => a.code.localeCompare(b.code)), set = (x: Subject, k: 'internal' | 'target' | 'result', v: string) => { const n = v === '' ? null : Math.max(0, Math.min(k === 'internal' ? (x.lab ? 50 : 30) : 100, Number(v))); if (n !== x[k]) save('subjects', { ...x, [k]: k === 'target' ? n ?? 70 : n } as Subject, 'Saved'); };
  const got = list.filter(x => x.result !== null && x.credits > 0), cr = got.reduce((a, x) => a + x.credits, 0);
  return <div className="cols"><Panel title="What you need in each paper" sub="Fill in your sessional marks and the total you want">{list.map(x => { const { outOf, need, assumed } = needInExam(x, x.target); return <div className={`row s${x.color}`} key={x.id} style={{ display: 'block' }}><div style={{ display: 'flex', gap: 10, alignItems: 'center' }}><span className="dot" /><div className="body" style={{ flex: 1 }}><b>{x.code}</b> <span className="sub">{x.name}</span></div><span className={`end ${need > outOf ? 'badtext' : ''}`}>{need > outOf ? 'Out of reach' : `${need} of ${outOf}`}</span></div>
    <div className="form mt" style={{ gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>{([['internal', `Sessional, of ${x.lab ? 50 : 30}`], ['target', 'Target total'], ['result', 'Final result']] as const).map(([k, l]) => <label className="field" key={k + x[k]}><span>{l}</span><input type="number" min={0} max={100} inputMode="numeric" defaultValue={x[k] ?? ''} placeholder={k === 'internal' ? (x.lab ? '35' : '22') : ''} onBlur={e => set(x, k, e.target.value)} /></label>)}</div>{assumed && <p className="sub">Uses {x.lab ? 35 : 22} as a guess until you enter your sessional marks.</p>}</div>; })}</Panel>
    <div className="stack">{cr > 0 && <Panel title="Weighted average"><p className="big">{(got.reduce((a, x) => a + x.result! * x.credits, 0) / cr).toFixed(1)}%</p><p className="sub">Across {cr} credits with results entered</p></Panel>}<Panel title="Passing"><p className="sub">Heft uses at least 21 of 70 in the written paper and 40 of 100 overall for theory, and at least 25 of 50 in lab exams. These are the usual AKTU limits. Confirm them for your MCA batch with your college.</p></Panel></div></div>;
}
function Method() {
  return <div className="cols"><Panel title="A 70-mark paper in 180 minutes" sub="Based on the pattern of the 2025-26 MCA papers">{PAPER.map(x => <div className="row" key={x.name}><div className="body"><b>{x.name}</b>{x.marks > 0 && <span className="sub"> {x.marks} marks</span>}<p className="sub">{x.rule}</p></div><span className="end">{x.time} min</span></div>)}</Panel>
    <div className="stack"><Panel title="How to study each unit"><ul className="prose"><li>First pass, 40 minutes: read, then close the book and write the headings from memory.</li><li>Second pass, 20 minutes: draw the diagram or solve two numericals.</li><li>Last 15 minutes: write one full 7-mark answer against the clock.</li><li>Next evening: 10 minutes of recall before starting a new unit.</li></ul></Panel><Panel title="Exam week"><ul className="prose"><li>Section C has one question per unit, with a choice inside each unit. Skipping a unit costs 7 marks, so cover the easy half of every unit first.</li><li>Start with your strongest section to settle down.</li><li>Eat your normal breakfast. Carry a banana and water.</li><li>After a paper, do not discuss answers. Rest an hour, then open the next subject.</li></ul></Panel></div></div>;
}
function Links() { return <Panel title="Links to keep">{LINKS.map(l => <a className="row" key={l.url} href={l.url} target="_blank" rel="noreferrer"><div className="body"><b>{l.title}</b><p className="sub">{l.note}</p></div><ExternalLink size={17} /></a>)}<p className="sub mt">Syllabus content follows AKTU’s MCA first-year scheme with BMC codes (2024-25 onwards). If your college gave you a newer version, edit the units inside each subject.</p></Panel>; }
