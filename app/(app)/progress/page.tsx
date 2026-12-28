'use client';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import { hasData, scores, streak } from '@/lib/today';
import { currentWeight, dayOf, sumMeals, targets, trend } from '@/lib/health';
import { studied } from '@/lib/study';
import { addDays, DOW, hours, nice, parse, range, weekday } from '@/lib/date';
import { TopBar } from '@/components/Shell';
import { WeightChart } from '@/components/WeightChart';
import { Bars, Empty, inr, Panel, pct, Seg, Stat } from '@/components/ui';

export default function Progress() {
  const { s, today } = useStore(), [span, setSpan] = useState<'7' | '30' | '90'>('7'), n = +span, days = range(addDays(today, 1 - n), n), p = s.profile, t = targets(p, s.days, today);
  const group = n === 90 ? 7 : 1, buckets = range(days[0], Math.ceil(n / group)).map((_, i) => days.slice(i * group, i * group + group)).filter(b => b.length);
  const live = (d: string) => hasData(s, d), avg = (a: number[]) => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
  const series = (f: (d: string) => number) => buckets.map(b => ({ x: n === 7 ? DOW[weekday(b[0])] : nice(b[0]), label: b.length > 1 ? `Week of ${nice(b[0])}` : nice(b[0]), v: avg(b.map(f).filter(v => v > 0)) }));
  const active = days.filter(live), sc = active.map(d => scores(s, d, today)), kcal = (d: string) => sumMeals(dayOf(s.days, d).meals).kcal, fed = active.filter(d => kcal(d) > 0), g = trend(s.days, today), sleep = active.map(d => dayOf(s.days, d).sleep ?? 0).filter(Boolean);
  const parts: [string, number, string][] = sc.length ? [['Food', avg(sc.map(x => x.eat)), 'Log every meal for 3 days and look for the one you skip most.'], ['Training', avg(days.filter(d => d <= today && live(d)).map(d => scores(s, d, today).train)), 'Put your workout clothes out in the morning and start with one exercise.'], ['Study', avg(sc.map(x => x.study)), 'Start with a 25-minute timer at the same time each evening.'], ['Routine', avg(sc.map(x => x.habits)), 'Cut the list to the three habits that matter most this month.']] : [];
  const weak = [...parts].sort((a, b) => a[1] - b[1])[0], best = [...parts].sort((a, b) => b[1] - a[1])[0];
  return <><TopBar title="Progress" sub="Proof that it is working" /><div className="actions" style={{ marginBottom: 16 }}><Seg label="Period" value={span} onChange={setSpan} items={[['7', '7 days'], ['30', '30 days'], ['90', '90 days']]} /></div>
    <div className="cols"><div className="stack"><Panel title="Weight"><WeightChart /></Panel><Panel title="Calories" sub={fed.length ? `${Math.round(avg(fed.map(kcal)))} a day on average` : undefined}>{fed.length ? <Bars tone="eat" unit="kcal" label="Calories" data={series(kcal)} aim={t.kcal} /> : <Empty>Tick your first meal on the Today screen.</Empty>}</Panel><Panel title="Study time" sub={hours(days.reduce((a, d) => a + studied(s, d), 0))}>{days.some(d => studied(s, d) > 0) ? <Bars tone="study" unit="min" label="Study minutes" data={series(d => studied(s, d))} aim={n === 7 ? p.weekdayStudy : undefined} /> : <Empty>Use the focus timer in Study to see this fill up.</Empty>}</Panel></div>
      <div className="stack"><Panel title="Summary"><div className="stats"><Stat label="kg now">{currentWeight(p, s.days, today).toFixed(1)}</Stat><Stat label="kg a week">{g === null ? '–' : `${g > 0 ? '+' : ''}${g.toFixed(2)}`}</Stat><Stat label="day streak">{streak(s, today)}</Stat><Stat label="average day">{pct(avg(sc.map(x => x.total)))}</Stat><Stat label="hours of sleep">{sleep.length ? avg(sleep).toFixed(1) : '–'}</Stat><Stat label="spent">{inr(s.expenses.filter(e => e.type === 'expense' && e.date >= days[0] && e.date <= today).reduce((a, e) => a + e.amount, 0))}</Stat></div></Panel>
        <Panel title="What to fix next">{active.length >= 3 && weak ? <div className="prose"><p><b>{weak[0]} is your weakest area at {pct(weak[1])}.</b> {weak[2]}</p><p className="sub">{best[0]} is your strongest at {pct(best[1])}. Keep it as it is.</p></div> : <p className="sub">Log 3 days and Heft will show your weakest area and one fix for it.</p>}</Panel>
        <Heat /></div></div></>;
}
function Heat() {
  const { s, today } = useStore(), start = addDays(today, -((weekday(today) + 6) % 7) - 77), cells = range(start, 84);
  return <Panel title="Last 12 weeks" sub="Darker means more of the plan done"><div style={{ display: 'grid', gridTemplateRows: 'repeat(7, 1fr)', gridAutoFlow: 'column', gap: 4 }}>{cells.map(d => { const v = d <= today && hasData(s, d) ? scores(s, d, today).total : 0; return <span key={d} title={`${nice(d)}: ${d > today ? 'to come' : pct(v)}`} style={{ aspectRatio: '1', borderRadius: 5, opacity: d > today ? .35 : 1, background: v ? `color-mix(in srgb, var(--money) ${Math.round(18 + v * 82)}%, var(--surface))` : 'var(--sunk)', outline: d === today ? '2px solid var(--gold)' : undefined }} />; })}</div><div className="sub mt" style={{ display: 'flex', justifyContent: 'space-between' }}><span>{nice(cells[0])}</span><span>{parse(today).getDate() ? 'This week' : ''}</span></div></Panel>;
}
