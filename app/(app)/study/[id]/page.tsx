'use client';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { ArrowLeft, Pencil, Plus, Trash2 } from 'lucide-react';
import { uid, useStore } from '@/lib/store';
import { needInExam, readiness } from '@/lib/study';
import { clock, diffDays, hours, inDays, niceDay } from '@/lib/date';
import type { Subject, Unit } from '@/lib/types';
import { TopBar } from '@/components/Shell';
import { useEditor } from '@/components/Editor';
import { Chk, Empty, Field, Meter, Panel, pct, Sheet, Stat } from '@/components/ui';

const LABEL = ['To do', 'Studied', 'Revised'];
export default function SubjectPage() {
  const { id } = useParams<{ id: string }>(), { s, today, save } = useStore(), { edit } = useEditor(), router = useRouter();
  const [unit, setUnit] = useState<Unit | null>(null), [q, setQ] = useState(''), x = s.subjects.find(y => y.id === id);
  if (!x) return <><TopBar title="Subject" /><Panel><Empty action={<button className="btn" onClick={() => router.push('/study?tab=subjects')}>See all subjects</button>}>This subject was deleted.</Empty></Panel></>;
  const put = (p: Partial<Subject>, m?: string) => save('subjects', { ...x, ...p }, m), need = needInExam(x, x.target), time = s.sessions.filter(y => y.refId === x.id).reduce((a, y) => a + y.minutes, 0);
  return <><Link className="link" href="/study"><ArrowLeft size={16} />Study</Link><TopBar title={`${x.code} ${x.name}`} sub={x.examDate ? `${niceDay(x.examDate)}, ${clock(x.examTime)}, ${inDays(diffDays(today, x.examDate))}` : 'No exam date yet'} />
    <div className="cols"><div className="stack">
      <Panel title="Units" sub="Tap the status: to do, studied, revised" aside={<button className="link" onClick={() => edit('subjects', x)}><Pencil size={15} />Edit subject</button>}>
        {x.units.map((u, i) => <div className="row" key={u.id}><div className="body"><b>{i + 1}. {u.title}</b><p className="sub">{u.topics}</p></div><button className={`st v${u.status}`} aria-label={`${u.title}: ${LABEL[u.status]}. Tap to change`} onClick={() => put({ units: x.units.map(y => y.id === u.id ? { ...y, status: ((y.status + 1) % 3) as 0 | 1 | 2 } : y) })}>{LABEL[u.status]}</button><button className="icon sm" aria-label={`Edit ${u.title}`} onClick={() => setUnit(u)}><Pencil size={16} /></button></div>)}
        <button className="link" onClick={() => setUnit({ id: uid(), title: '', topics: '', status: 0, minutes: 60 })}><Plus size={16} />Add unit</button></Panel>
      <Panel title="Questions to be ready for" sub="Tick one only when you can write it without notes" aside={<span className="tag">{x.questions.filter(y => y.ready).length} of {x.questions.length}</span>}>
        {x.questions.map(y => <div className={`row ${y.ready ? 'done' : ''}`} key={y.id}><Chk on={y.ready} label={y.text} tone="money" onClick={() => put({ questions: x.questions.map(z => z.id === y.id ? { ...z, ready: !z.ready } : z) })} /><div className="body"><b style={{ fontWeight: 500 }}>{y.text}</b></div><button className="icon sm" aria-label={`Delete question: ${y.text}`} onClick={() => put({ questions: x.questions.filter(z => z.id !== y.id) }, 'Question deleted')}><Trash2 size={15} /></button></div>)}
        <form className="mt" style={{ display: 'flex', gap: 8 }} onSubmit={e => { e.preventDefault(); if (q.trim()) { put({ questions: [...x.questions, { id: uid(), text: q.trim(), ready: false }] }); setQ(''); } }}><input className="inp" aria-label="New question" placeholder="Add a question from a past paper" value={q} onChange={e => setQ(e.target.value)} /><button className="btn soft" disabled={!q.trim()}>Add</button></form></Panel>
    </div><div className="stack">
      <Panel title="Readiness"><div className="stats"><Stat label="ready">{pct(readiness(x))}</Stat><Stat label="studied">{hours(time)}</Stat><Stat label="credits">{x.credits}</Stat></div><div className={`mt s${x.color}`}><Meter label="Units and questions" value={readiness(x)} max={1} text={pct(readiness(x))} /></div><p className="sub mt">For {x.target}% you need {need.need} of {need.outOf} in the exam{need.assumed ? ', with a guess for your sessional marks' : ''}. <Link href="/study?tab=marks" style={{ textDecoration: 'underline' }}>Change marks</Link></p></Panel>
      {x.strategy && <Panel title="Strategy"><p>{x.strategy}</p>{x.books && <p className="sub mt">Books: {x.books}</p>}</Panel>}
      <Panel title="Notes"><textarea key={x.id} className="inp" style={{ minHeight: 180 }} aria-label="Notes" defaultValue={x.notes} placeholder="Formulas, page numbers, doubts to ask" onBlur={e => { if (e.target.value.trim() !== x.notes) put({ notes: e.target.value.trim() }, 'Notes saved'); }} /></Panel></div></div>
    {unit && <Sheet title={unit.title ? 'Edit unit' : 'Add unit'} onClose={() => setUnit(null)}><form onSubmit={e => { e.preventDefault(); const n = { ...unit, title: unit.title.trim(), minutes: Math.max(10, unit.minutes || 60) }; if (!n.title) return; put({ units: x.units.some(y => y.id === n.id) ? x.units.map(y => y.id === n.id ? n : y) : [...x.units, n] }, 'Unit saved'); setUnit(null); }}><div className="form"><Field label="Unit" wide><input required value={unit.title} onChange={e => setUnit({ ...unit, title: e.target.value })} /></Field><Field label="Topics" wide><textarea value={unit.topics} onChange={e => setUnit({ ...unit, topics: e.target.value })} /></Field><Field label="Minutes to study it"><input type="number" min={10} max={600} value={unit.minutes || ''} onChange={e => setUnit({ ...unit, minutes: +e.target.value })} /></Field></div>
      <footer>{x.units.some(y => y.id === unit.id) && <button type="button" className="btn danger" onClick={() => { put({ units: x.units.filter(y => y.id !== unit.id) }, 'Unit deleted'); setUnit(null); }}><Trash2 size={17} />Delete</button>}<button className="btn">Save unit</button></footer></form></Sheet>}</>;
}
