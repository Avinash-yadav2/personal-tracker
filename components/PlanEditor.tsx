'use client';
import { Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { Entry } from '@/lib/today';
import type { PlanEntry } from '@/lib/types';
import { uid, useStore } from '@/lib/store';
import { dayOf } from '@/lib/health';
import { niceDay } from '@/lib/date';
import { Field, Sheet, Switch } from './ui';

export function PlanEditor({ date, entries, onClose }: { date: string; entries: Entry[]; onClose: () => void }) {
  const { s, day, say } = useStore(), savedPlan = dayOf(s.days, date).plan;
  const [items, setItems] = useState<PlanEntry[]>(() => entries.map(({ done, ...item }) => ({ ...item, foods: item.foods?.map(food => ({ ...food })) })));
  const [error, setError] = useState('');
  const update = (id: string, patch: Partial<PlanEntry>) => setItems(current => current.map(item => item.id === id ? { ...item, ...patch } : item));

  const add = () => {
    if (items.length >= 100) return setError('A daily plan can have up to 100 items');
    setError('');
    setItems(current => [...current, { id: uid(), kind: 'custom', area: 'grow', title: '', time: '09:00', sub: '', minutes: 10, remind: false }]);
  };
  const save = () => {
    if (items.some(item => !item.title.trim())) return setError('Every plan item needs a title');
    day(date, { op: 'plan', value: items });
    say('Daily plan saved');
    onClose();
  };
  const restore = () => {
    if (savedPlan === null) return;
    day(date, { op: 'plan', value: null });
    say('Suggested plan restored', () => day(date, { op: 'plan', value: savedPlan }));
    onClose();
  };

  return <Sheet title="Edit this day’s plan" onClose={onClose}>
    <p className="sub">Editing {niceDay(date)}. Changes apply only to this date. Meal edits also update the foods used when you log that meal.</p>
    {!items.length && <p className="sub mt">No items in this day’s plan.</p>}
    {items.map(item => <section className="panel mt" key={item.id}>
      <div className="form">
        <Field label="What"><input maxLength={120} required value={item.title} onChange={e => update(item.id, { title: e.target.value })} /></Field>
        <Field label="Time"><input type="time" value={item.time} onChange={e => update(item.id, { time: e.target.value })} /></Field>
        <Field label="Duration (minutes)"><input type="number" min={0} max={900} value={item.minutes} onChange={e => update(item.id, { minutes: Math.min(900, Math.max(0, Number(e.target.value) || 0)) })} /></Field>
        {item.kind === 'custom' && <Field label="Area"><select value={item.area} onChange={e => update(item.id, { area: e.target.value as PlanEntry['area'] })}>
          <option value="eat">Food and body</option><option value="train">Training</option><option value="study">Study</option><option value="money">Money</option><option value="grow">Growth</option>
        </select></Field>}
        {item.kind !== 'meal' && <Field label="Details" wide><input maxLength={300} value={item.sub} onChange={e => update(item.id, { sub: e.target.value })} /></Field>}
        {item.kind === 'meal' && <div className="field wide"><span>Foods</span>
          {(item.foods ?? []).map(food => <div className="row" key={food.id}>
            <div className="body"><select aria-label="Food" value={food.id} onChange={e => update(item.id, { foods: item.foods?.map(x => x.id === food.id ? { ...x, id: e.target.value } : x) })}>
              {!s.foods.some(option => option.id === food.id) && <option value={food.id}>Unavailable food</option>}
              {s.foods.filter(option => option.id === food.id || !(item.foods ?? []).some(x => x.id === option.id)).map(option => <option key={option.id} value={option.id}>{option.name}</option>)}
            </select></div>
            <input className="inp" style={{ width: 84 }} aria-label="Amount" type="number" min={0.25} max={20} step={0.25} value={food.qty} onChange={e => update(item.id, { foods: item.foods?.map(x => x.id === food.id ? { ...x, qty: Math.min(20, Math.max(0.25, Number(e.target.value) || 0.25)) } : x) })} />
            <button type="button" className="icon sm" aria-label="Remove food" onClick={() => update(item.id, { foods: item.foods?.filter(x => x.id !== food.id) })}><Trash2 size={16} /></button>
          </div>)}
          <select className="inp mt" aria-label={`Add food to ${item.title}`} value="" onChange={e => {
            const foodId = e.target.value;
            if (foodId && !(item.foods ?? []).some(food => food.id === foodId)) update(item.id, { foods: [...(item.foods ?? []), { id: foodId, qty: 1 }] });
          }}><option value="">Add a food</option>{s.foods.filter(food => !(item.foods ?? []).some(x => x.id === food.id)).map(food => <option key={food.id} value={food.id}>{food.name}</option>)}</select>
        </div>}
        <div className="wide"><Switch label="Remind me" checked={item.remind} onChange={remind => update(item.id, { remind })} /></div>
      </div>
      <div className="actions mt"><button type="button" className="btn danger" onClick={() => setItems(current => current.filter(x => x.id !== item.id))}><Trash2 size={16} />Delete item</button></div>
    </section>)}
    {error && <p className="badtext mt" role="alert">{error}</p>}
    <div className="actions mt"><button type="button" className="btn soft" onClick={add}><Plus size={16} />Add plan item</button></div>
    <footer>{savedPlan !== null && <button type="button" className="btn soft" onClick={restore}>Restore suggested plan</button>}<button type="button" className="btn" onClick={save}>Save plan</button></footer>
  </Sheet>;
}
