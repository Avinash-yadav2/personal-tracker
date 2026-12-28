'use client';
import { createContext, useContext, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { Trash2 } from 'lucide-react';
import { uid, useStore } from '@/lib/store';
import type { Items, Kind } from '@/lib/types';
import { currentWeight, dayOf } from '@/lib/health';
import { CATEGORIES, INCOME_CATEGORIES } from '@/lib/seed/grow';
import { niceDay } from '@/lib/date';
import { DaysPicker, Field, NumStep, Sheet, Switch } from './ui';

type F = { k: string; label: string; type: 'text' | 'area' | 'num' | 'date' | 'time' | 'select' | 'days' | 'toggle'; options?: [string | number, string][]; hint?: string; wide?: boolean; min?: number; max?: number; step?: number; req?: boolean; list?: string[]; when?: (v: Rec) => boolean };
type Rec = Record<string, unknown>;
const T = (k: string, label: string, o: Partial<F> = {}): F => ({ k, label, type: 'text', wide: true, req: true, ...o });
const N = (k: string, label: string, o: Partial<F> = {}): F => ({ k, label, type: 'num', min: 0, step: 1, ...o });
const S = (k: string, label: string, options: F['options'], o: Partial<F> = {}): F => ({ k, label, type: 'select', options, ...o });
const X = (k: string, label: string, hint?: string): F => ({ k, label, type: 'toggle', wide: true, hint });
export const AREAS: [string, string][] = [['eat', 'Food and body'], ['train', 'Training'], ['study', 'Study'], ['money', 'Money'], ['grow', 'Growth']];
export const EVENT_TYPES: [string, string][] = [['event', 'Personal'], ['exam', 'Exam'], ['college', 'College'], ['work', 'Work'], ['health', 'Health'], ['holiday', 'Holiday']];

type Def = { name: string; fields: F[]; blank: (today: string) => Rec };
const DEFS: Partial<Record<Kind, Def>> = {
  foods: { name: 'food', fields: [T('name', 'Name'), T('unit', 'One serving is', { hint: 'For example: 1 glass (250 ml)' }), N('kcal', 'Calories'), N('protein', 'Protein (g)', { step: 0.1 }), N('carbs', 'Carbs (g)', { step: 0.1 }), N('fat', 'Fat (g)', { step: 0.1 }), N('cost', 'Price (₹)', { step: 0.5 }), X('free', 'Made at home, do not count the price', 'Like roti and rice'), X('veg', 'Vegetarian')], blank: () => ({ name: '', unit: '1 serving', kcal: 100, protein: 0, carbs: 0, fat: 0, cost: 0, veg: true, free: false }) },
  habits: { name: 'routine item', fields: [T('title', 'What'), S('area', 'Area', AREAS), { k: 'time', label: 'Time', type: 'time', req: true }, N('minutes', 'Minutes', { min: 1, max: 600 }), { k: 'days', label: 'Days', type: 'days', wide: true }, X('remind', 'Remind me')], blank: () => ({ title: '', area: 'grow', time: '08:00', days: [0, 1, 2, 3, 4, 5, 6], minutes: 10, remind: true }) },
  events: { name: 'event', fields: [T('title', 'Title'), { k: 'date', label: 'Date', type: 'date', req: true }, S('type', 'Type', EVENT_TYPES), { k: 'time', label: 'Starts', type: 'time', hint: 'Leave empty for all day' }, { k: 'endTime', label: 'Ends', type: 'time' }, S('repeat', 'Repeats', [['none', 'Does not repeat'], ['weekly', 'Every week'], ['monthly', 'Every month'], ['yearly', 'Every year']], { wide: true }), { k: 'note', label: 'Note', type: 'area', wide: true }], blank: d => ({ title: '', date: d, time: '', endTime: '', type: 'event', note: '', repeat: 'none' }) },
  expenses: { name: 'entry', fields: [S('type', 'Type', [['expense', 'I spent'], ['income', 'I received']], { wide: true }), N('amount', 'Amount (₹)', { min: 0.01, step: 0.01, req: true }), { k: 'date', label: 'Date', type: 'date', req: true }, T('category', 'Category', { list: [...CATEGORIES, ...INCOME_CATEGORIES] }), T('note', 'Note', { req: false }), { ...X('fixed', 'Monthly bill, not daily spending', 'Rent, fees and recharge do not touch your daily budget'), when: v => v.type === 'expense' }], blank: d => ({ type: 'expense', amount: '', date: d, category: 'Food outside', note: '', fixed: false }) },
  exercises: { name: 'exercise', fields: [T('name', 'Name'), S('day', 'Workout day', [['A', 'Upper body 1'], ['B', 'Lower body 1'], ['C', 'Upper body 2'], ['D', 'Lower body 2']]), S('place', 'Where', [['home', 'Home'], ['gym', 'Gym']]), N('sets', 'Sets', { min: 1, max: 10 }), S('unit', 'Counted in', [['reps', 'Reps'], ['seconds', 'Seconds']]), N('lo', 'From', { min: 1 }), N('hi', 'Up to', { min: 1 }), { k: 'cue', label: 'How to do it', type: 'area', wide: true }, N('order', 'Position in workout')], blank: () => ({ name: '', day: 'A', place: 'home', sets: 3, lo: 8, hi: 12, unit: 'reps', cue: '', order: 9 }) },
  subjects: { name: 'subject', fields: [T('code', 'Code', { wide: false }), N('sem', 'Semester', { min: 1, max: 10 }), T('name', 'Name'), { k: 'examDate', label: 'Exam date', type: 'date' }, { k: 'examTime', label: 'Exam time', type: 'time' }, N('credits', 'Credits'), S('weight', 'How hard is it for you?', [[1, '1, easy'], [2, '2'], [3, '3'], [4, '4'], [5, '5, very hard']]), S('color', 'Colour', [[0, 'Blue'], [1, 'Red'], [2, 'Teal'], [3, 'Purple'], [4, 'Green'], [5, 'Amber'], [6, 'Grey']]), X('lab', 'Lab subject'), { k: 'strategy', label: 'Strategy', type: 'area', wide: true }, { k: 'books', label: 'Books', type: 'area', wide: true }], blank: () => ({ code: '', name: '', sem: 2, credits: 3, examDate: '', examTime: '09:30', internal: null, target: 70, result: null, weight: 3, color: 0, units: [], questions: [], strategy: '', books: '', notes: '', lab: false }) },
  tracks: { name: 'skill', fields: [T('name', 'Name'), { k: 'why', label: 'Why it matters', type: 'area', wide: true }, { k: 'daily', label: 'Daily practice', type: 'area', wide: true }], blank: () => ({ name: '', why: '', daily: '', order: 50, steps: [] }) },
  goals: { name: 'goal', fields: [T('title', 'Goal'), S('kind', 'Type', [['money', 'Money'], ['study', 'Study'], ['weight', 'Body'], ['other', 'Something else']]), { k: 'deadline', label: 'Finish by', type: 'date', req: true }, { ...N('target', 'Target amount (₹)', { min: 1, req: true }), when: v => v.kind === 'money' }, { ...N('saved', 'Already saved (₹)'), when: v => v.kind === 'money' }, { ...N('monthlySave', 'Saved from salary each month (₹)'), when: v => v.kind === 'money' }, { ...N('price', 'Price of one freelance project (₹)'), when: v => v.kind === 'money' }, { k: 'why', label: 'Why it matters', type: 'area', wide: true }], blank: d => ({ title: '', kind: 'money', target: 50000, saved: 0, start: d, deadline: '', why: '', steps: [], price: 8000, monthlySave: 0, order: 50 }) },
};

function ItemForm({ kind, item, onClose }: { kind: Kind; item: Rec; onClose: (saved?: Rec) => void }) {
  const { save, remove } = useStore(), def = DEFS[kind]!, isNew = !item.id;
  const [v, setV] = useState<Rec>(item);
  const set = (k: string, x: unknown) => setV(o => { const n = { ...o, [k]: x }; if (kind === 'expenses' && k === 'type') n.category = x === 'income' ? 'Salary' : 'Food outside'; return n; });
  const [err, setErr] = useState('');
  const fields = def.fields.filter(f => !f.when || f.when(v));
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const out: Rec = { ...v, id: v.id ?? uid() };
    for (const f of def.fields) { if (f.type === 'num') out[f.k] = Number(out[f.k]) || 0; if (f.type === 'text') out[f.k] = String(out[f.k] ?? '').trim(); if (f.req && f.type === 'text' && !out[f.k] && (!f.when || f.when(v))) return setErr(`${f.label} is empty`); }
    if (kind === 'exercises' && (out.hi as number) < (out.lo as number)) return setErr('“Up to” must be at least “From”');
    if (kind === 'habits' && !(out.days as number[]).length) return setErr('Choose at least one day');
    if (kind === 'events' && out.endTime && (!out.time || (out.endTime as string) <= (out.time as string))) return setErr('The end time must be after the start time');
    if (kind === 'expenses' && out.type === 'income') out.fixed = false;
    save(kind, out as never, isNew ? 'Added' : 'Saved'); onClose(out);
  };
  return (
    <Sheet title={`${isNew ? 'Add' : 'Edit'} ${def.name}`} onClose={() => onClose()}>
      <form onSubmit={submit}>
        <div className="form">{fields.map(f => f.type === 'toggle' ? <div key={f.k} className="wide"><Switch label={f.label} hint={f.hint} checked={!!v[f.k]} onChange={x => set(f.k, x)} /></div>
          : f.type === 'days' ? <div key={f.k} className="field wide"><span>{f.label}</span><DaysPicker label={f.label} value={v[f.k] as number[]} onChange={x => set(f.k, x)} /></div>
          : <Field key={f.k} label={f.label} hint={f.hint} wide={f.wide}>{
            f.type === 'select' ? <select value={String(v[f.k])} onChange={e => set(f.k, f.options!.find(o => String(o[0]) === e.target.value)![0])}>{f.options!.map(([a, b]) => <option key={a} value={a}>{b}</option>)}</select>
            : f.type === 'area' ? <textarea value={String(v[f.k] ?? '')} onChange={e => set(f.k, e.target.value)} />
            : <input type={f.type === 'num' ? 'number' : f.type} inputMode={f.type === 'num' ? 'decimal' : undefined} min={f.min} max={f.max} step={f.step} required={f.req} list={f.list && `list-${f.k}`} value={String(v[f.k] ?? '')} onChange={e => set(f.k, e.target.value)} />}
            {f.list && <datalist id={`list-${f.k}`}>{(v.type === 'income' ? INCOME_CATEGORIES : CATEGORIES).map(x => <option key={x} value={x} />)}</datalist>}</Field>)}</div>
        {err && <p className="badtext mt" role="alert">{err}</p>}
        <footer>{!isNew && <button type="button" className="btn danger" onClick={() => { remove(kind, v.id as string); onClose(); }}><Trash2 size={17} /> Delete</button>}<button className="btn">{isNew ? `Add ${def.name}` : 'Save changes'}</button></footer>
      </form>
    </Sheet>
  );
}

function WeightForm({ onClose }: { onClose: () => void }) {
  const { s, today, day, say } = useStore();
  const [date, setDate] = useState(today), log = dayOf(s.days, date);
  const [kg, setKg] = useState(log.weight ?? currentWeight(s.profile, s.days, today));
  const pickDate = (d: string) => { if (!d) return; setDate(d); setKg(dayOf(s.days, d).weight ?? currentWeight(s.profile, s.days, d)); };
  return <Sheet title="Log weight" onClose={onClose}><form onSubmit={e => { e.preventDefault(); day(date, { op: 'field', value: { key: 'weight', val: Math.round(kg * 10) / 10 } }); say(`${kg.toFixed(1)} kg saved`); onClose(); }}>
    <NumStep label="Weight in kg" value={kg} step={0.1} min={30} max={250} onChange={setKg} />
    <p className="sub mt">Weigh in the morning, after the toilet and before food. Weight moves up to 1 kg a day with water and salt, so only the 3-week trend counts.</p>
    <div className="mt"><Field label="Date"><input type="date" max={today} value={date} onChange={e => pickDate(e.target.value)} /></Field></div>
    <footer>{log.weight && <button type="button" className="btn danger" onClick={() => { day(date, { op: 'field', value: { key: 'weight', val: null } }); say(`Weight for ${niceDay(date)} removed`); onClose(); }}>Remove</button>}<button className="btn">Save weight</button></footer>
  </form></Sheet>;
}

interface Ed { edit: <K extends Kind>(kind: K, item?: Partial<Items[K][number]>, onSaved?: (x: Items[K][number]) => void) => void; weigh: () => void }
const Ctx = createContext<Ed | null>(null);
export const useEditor = () => useContext(Ctx)!;
export function EditorProvider({ children }: { children: ReactNode }) {
  const { today } = useStore();
  const [open, setOpen] = useState<{ kind: Kind; item: Rec; done?: (x: never) => void } | null>(null), [scale, setScale] = useState(false);
  const api = useMemo<Ed>(() => ({ edit: (kind, item, done) => setOpen({ kind, item: { ...(item?.id ? {} : DEFS[kind]!.blank(today)), ...item }, done: done as never }), weigh: () => setScale(true) }), [today]);
  return <Ctx.Provider value={api}>{children}
    {open && <ItemForm kind={open.kind} item={open.item} onClose={x => { setOpen(null); if (x) open.done?.(x as never); }} />}
    {scale && <WeightForm onClose={() => setScale(false)} />}</Ctx.Provider>;
}
