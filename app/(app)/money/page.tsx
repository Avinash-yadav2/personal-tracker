'use client';
import { useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useStore } from '@/lib/store';
import { money } from '@/lib/today';
import { dayOf, sumMeals } from '@/lib/health';
import { addDays, addMonths, diffDays, monthName, nice, parse, range, relDay } from '@/lib/date';
import { TopBar } from '@/components/Shell';
import { useEditor } from '@/components/Editor';
import { Bars, Empty, inr, Meter, Panel, Stat } from '@/components/ui';

export default function Money() {
  const { s, today, save } = useStore(), { edit } = useEditor(), p = s.profile, m = money(s, today), [month, setMonth] = useState(today.slice(0, 7) + '-01');
  const list = s.expenses.filter(e => e.date.startsWith(month.slice(0, 7))).sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id)), out = list.filter(e => e.type === 'expense'), inc = list.filter(e => e.type === 'income').reduce((a, e) => a + e.amount, 0), spent = out.reduce((a, e) => a + e.amount, 0);
  const cats = Object.entries(out.reduce<Record<string, number>>((a, e) => { a[e.category] = (a[e.category] ?? 0) + e.amount; return a; }, {})).sort((a, b) => b[1] - a[1]);
  const food = Math.round(sumMeals(dayOf(s.days, today).meals).cost), foodId = `food-${today}`, foodRow = s.expenses.find(e => e.id === foodId), days = range(month, diffDays(month, addMonths(month, 1)));
  const daily = days.filter(d => d <= today).map(d => ({ x: String(parse(d).getDate()), label: nice(d), v: out.filter(e => e.date === d && !e.fixed).reduce((a, e) => a + e.amount, 0) })), planned = inc || (month.slice(0, 7) === today.slice(0, 7) ? p.monthlyIncome : 0);
  return <><TopBar title="Money" sub="Spend on purpose, save first" />
    <div className="cols"><div className="stack">
      <Panel title={m.leftToday >= 0 ? `${inr(m.leftToday)} left today` : `${inr(-m.leftToday)} over today’s budget`} aside={<button className="btn sm" onClick={() => edit('expenses')}><Plus size={16} />Add</button>}>
        <Meter tone={m.leftToday < 0 ? 'train' : 'money'} label="Daily budget" value={m.daily} max={p.dailyBudget} text={`${inr(m.daily)} of ${inr(p.dailyBudget)}`} />
        <p className="sub mt">Monthly bills do not count here. Roti and rice are never added. <Link href="/profile" style={{ textDecoration: 'underline' }}>Change budget</Link></p>
        {food > 0 && foodRow?.amount !== food && <button className="btn soft sm mt" onClick={() => save('expenses', { id: foodId, date: today, amount: food, category: 'Groceries', note: 'Food eaten today, from your food log', type: 'expense', fixed: false }, `${inr(food)} added`)}>{foodRow ? 'Update' : 'Add'} today’s food cost, {inr(food)}</button>}
      </Panel>
      <Panel title={monthName(month)} aside={<div style={{ display: 'flex' }}><button className="icon sm" aria-label="Previous month" onClick={() => setMonth(addMonths(month, -1))}><ChevronLeft size={20} /></button><button className="icon sm" aria-label="Next month" onClick={() => setMonth(addMonths(month, 1))}><ChevronRight size={20} /></button></div>}>
        <div className="stats"><Stat label={inc ? 'received' : 'monthly income'}>{planned ? inr(planned) : '–'}</Stat><Stat label="spent">{inr(spent)}</Stat><Stat label={planned && planned < spent ? 'overspent' : 'left to save'}>{planned ? inr(Math.abs(planned - spent)) : '–'}</Stat></div>
        {!planned && <p className="sub mt">Add your salary as income, or set a monthly income in Profile, to see what you can save.</p>}
        {daily.some(d => d.v > 0) && <div className="mt2"><p className="sub">Daily spending, without monthly bills</p><Bars tone="money" unit="" label="Daily spending" fmt={inr} data={daily} aim={p.dailyBudget} /></div>}</Panel>
      <Panel title="Entries">{list.map(e => <button className="row" key={e.id} onClick={() => edit('expenses', e)}><div className="body"><b>{e.category}</b><p className="sub">{[relDay(e.date, today), e.fixed && 'monthly bill', e.note].filter(Boolean).join(', ')}</p></div><span className={`end ${e.type === 'income' ? 'tone money' : ''}`}>{e.type === 'income' ? '+' : ''}{inr(e.amount)}</span></button>)}{!list.length && <Empty action={<button className="btn" onClick={() => edit('expenses', { date: month.slice(0, 7) === today.slice(0, 7) ? today : month })}>Add entry</button>}>Nothing recorded for this month.</Empty>}</Panel>
    </div><div className="stack">
      {cats.length > 0 && <Panel title="Where it went">{cats.map(([c, v]) => <Meter key={c} tone="money" label={c} value={v} max={cats[0][1]} text={`${inr(v)}, ${Math.round(v / spent * 100)}%`} />)}</Panel>}
      <Panel title="Goals" aside={<Link className="link" href="/goals">Open goals</Link>}>{s.goals.filter(g => g.kind === 'money').map(g => <Meter key={g.id} tone="money" label={g.title} value={g.saved} max={g.target} text={`${inr(g.saved)} of ${inr(g.target)}`} />)}{!s.goals.some(g => g.kind === 'money') && <Empty>No money goal yet.</Empty>}</Panel>
      <Panel title="Simple money rules"><ul className="prose"><li>On salary day, move your savings before you spend anything.</li><li>First build one month of expenses as an emergency fund, then think about investing.</li><li>Record spending when it happens. It takes ten seconds.</li><li>Wait 48 hours before buying anything above {inr(Math.max(500, p.dailyBudget * 10))}.</li></ul></Panel></div></div></>;
}
