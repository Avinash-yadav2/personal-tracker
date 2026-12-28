'use client';
import { useMemo, useState, type ReactNode } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import type { Food, Slot, Step } from '@/lib/types';
import { uid, useStore } from '@/lib/store';
import { dayOf, menuFor, sum, targets, toMeal } from '@/lib/health';
import { addDays, nice, relDay } from '@/lib/date';
import { SLOTS } from '@/lib/seed/food';
import { Chk, Field, inr, Sheet } from './ui';
import { useEditor } from './Editor';

export function DayNav({ date, onChange, maxToday }: { date: string; onChange: (d: string) => void; maxToday?: boolean }) {
  const { today } = useStore();
  return <div style={{ display: 'flex', alignItems: 'center' }}><button className="icon sm" aria-label="Previous day" onClick={() => onChange(addDays(date, -1))}><ChevronLeft size={20} /></button>
    <button className="link" style={{ color: 'inherit', minWidth: 96, justifyContent: 'center' }} onClick={() => onChange(today)} title="Go to today">{relDay(date, today)}</button>
    <button className="icon sm" aria-label="Next day" disabled={maxToday && date >= today} onClick={() => onChange(addDays(date, 1))}><ChevronRight size={20} /></button></div>;
}

/** Log one meal: starts from the plan, change amounts or add any food. */
export function MealSheet({ date, slot, onClose }: { date: string; slot: Slot; onClose: () => void }) {
  const { s, day, say } = useStore(), { edit } = useEditor(), log = dayOf(s.days, date);
  const logged = log.meals.filter(m => m.slot === slot), planned = useMemo(() => {
    if (log.plan !== null) {
      const custom = log.plan.find(item => item.kind === 'meal' && item.ref === slot);
      return (custom?.foods ?? []).flatMap(({ id, qty }) => { const food = s.foods.find(x => x.id === id); return food ? [{ food, qty }] : []; });
    }
    return menuFor(s, date, targets(s.profile, s.days, date).kcal)?.slots.find(x => x.id === slot)?.items ?? [];
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [items, setItems] = useState<{ food: Food; qty: number }[]>(logged.length ? logged.map(m => {
    // Keep logged numbers even if the food was edited or deleted later.
    const known = s.foods.find(f => f.id === m.foodId), q = m.qty || 1;
    return { food: { id: m.foodId, name: m.name, unit: known?.unit ?? 'serving', kcal: m.kcal / q, protein: m.protein / q, carbs: m.carbs / q, fat: m.fat / q, cost: m.cost / q, veg: known?.veg ?? true, free: known?.free ?? false }, qty: m.qty };
  }) : planned);
  const [q, setQ] = useState(''), t = sum(items);
  const add = (food: Food) => { setItems(o => o.some(i => i.food.id === food.id) ? o.map(i => i.food.id === food.id ? { ...i, qty: i.qty + 1 } : i) : [...o, { food, qty: 1 }]); setQ(''); };
  const change = (id: string, by: number) => setItems(o => o.map(i => i.food.id === id ? { ...i, qty: Math.round((i.qty + by) * 4) / 4 } : i).filter(i => i.qty > 0));
  const found = q.trim() ? s.foods.filter(f => f.name.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 8) : [];
  return <Sheet title={SLOTS.find(x => x.id === slot)!.label} onClose={onClose}>
    <p className="sub">{Math.round(t.kcal)} kcal, {Math.round(t.protein)} g protein, {inr(t.cost)}</p>
    <div className="mt">{items.map(({ food, qty }) => <div className="row" key={food.id}><div className="body"><b>{food.name}</b><p className="sub">{food.unit}, {Math.round(food.kcal * qty)} kcal</p></div>
      <div className="stepper"><button type="button" aria-label={`Less ${food.name}`} onClick={() => change(food.id, qty > 1 ? -0.5 : -0.25 * Math.ceil(qty / 0.25 / 2))}>−</button><b style={{ minWidth: 30, textAlign: 'center' }}>{qty}</b><button type="button" aria-label={`More ${food.name}`} onClick={() => change(food.id, qty >= 1 ? 1 : 0.5)}>+</button></div></div>)}
      {!items.length && <p className="empty">Nothing here yet. Search a food below.</p>}</div>
    <div className="mt" style={{ position: 'relative' }}><Search size={18} style={{ position: 'absolute', left: 13, top: 13 }} /><input className="inp" style={{ paddingLeft: 40 }} placeholder="Add another food" aria-label="Search foods" value={q} onChange={e => setQ(e.target.value)} /></div>
    {found.map(f => <button className="row" key={f.id} onClick={() => add(f)}><div className="body"><b>{f.name}</b><p className="sub">{f.unit}, {f.kcal} kcal, {f.protein} g protein</p></div><Plus size={19} /></button>)}
    {q.trim() && <button className="link" onClick={() => edit('foods', { name: q.trim() }, f => add(f))}><Plus size={16} />Create “{q.trim()}”</button>}
    <footer>{logged.length > 0 && <button className="btn danger" onClick={() => { day(date, { op: 'removeMeals', value: logged.map(m => m.id) }); onClose(); say('Meal removed', () => day(date, { op: 'addMeals', value: logged })); }}>Remove</button>}
      <button className="btn" disabled={!items.length} onClick={() => { if (logged.length) day(date, { op: 'removeMeals', value: logged.map(m => m.id) }); day(date, { op: 'addMeals', value: items.map(i => toMeal(i.food, i.qty, slot, uid())) }); say('Meal saved'); onClose(); }}>{logged.length ? 'Save meal' : 'I ate this'}</button></footer>
  </Sheet>;
}

export function StepList({ steps, onChange, tone }: { steps: Step[]; onChange: (s: Step[]) => void; tone: string }) {
  const { today, say } = useStore(), [edit, setEdit] = useState<Step | null>(null);
  const put = (x: Step) => onChange(steps.some(y => y.id === x.id) ? steps.map(y => y.id === x.id ? x : y) : [...steps, x]);
  return <div className={tone}>{steps.map(x => <div key={x.id} className={`row ${x.doneOn ? 'done' : ''}`}><Chk on={!!x.doneOn} label={x.title} onClick={() => put({ ...x, doneOn: x.doneOn ? '' : today })} />
    <div className="body"><b>{x.title}</b><p className="sub">{x.doneOn ? `Done ${nice(x.doneOn)}` : x.how}</p></div><button className="icon sm" aria-label={`Edit ${x.title}`} onClick={() => setEdit(x)}><Pencil size={16} /></button></div>)}
    <button className="link" onClick={() => setEdit({ id: uid(), title: '', how: '', doneOn: '' })}><Plus size={16} />Add step</button>
    {edit && <Sheet title={edit.title ? 'Edit step' : 'Add step'} onClose={() => setEdit(null)}><StepForm step={edit} onSave={x => { put(x); setEdit(null); }} onDelete={steps.some(y => y.id === edit.id) ? () => { const old = steps; onChange(steps.filter(y => y.id !== edit.id)); setEdit(null); say('Step deleted', () => onChange(old)); } : undefined} /></Sheet>}</div>;
}
function StepForm({ step, onSave, onDelete }: { step: Step; onSave: (s: Step) => void; onDelete?: () => void }) {
  const [v, setV] = useState(step);
  return <form onSubmit={e => { e.preventDefault(); if (v.title.trim()) onSave({ ...v, title: v.title.trim() }); }}><div className="form"><Field label="Step" wide><input required value={v.title} onChange={e => setV({ ...v, title: e.target.value })} /></Field><Field label="How" wide><textarea value={v.how} onChange={e => setV({ ...v, how: e.target.value })} /></Field></div>
    <footer>{onDelete && <button type="button" className="btn danger" onClick={onDelete}><Trash2 size={17} />Delete</button>}<button className="btn">Save step</button></footer></form>;
}
export function Fold({ title, sub, aside, open, children }: { title: ReactNode; sub?: ReactNode; aside?: ReactNode; open?: boolean; children: ReactNode }) {
  return <details className="row" style={{ display: 'block' }} open={open}><summary style={{ display: 'flex', alignItems: 'center', gap: 12 }}><div style={{ flex: 1, minWidth: 0 }}><h3>{title}</h3>{sub && <p className="sub">{sub}</p>}</div>{aside}<ChevronDown size={19} className="chev" /></summary><div className="mt">{children}</div></details>;
}
