'use client';
import { useState } from 'react';
import { ExternalLink, Pencil, Plus } from 'lucide-react';
import { useStore, uid } from '@/lib/store';
import { dayOf, lastSets, menuFor, nextTarget, sumMeals, targets, toMeal, weights, workoutFor } from '@/lib/health';
import { examSeason } from '@/lib/study';
import { DAY_NAMES } from '@/lib/seed/training';
import { SLOTS } from '@/lib/seed/food';
import { clock, nice, niceDay } from '@/lib/date';
import type { Day, Exercise, SetLog, Slot } from '@/lib/types';
import { TopBar } from '@/components/Shell';
import { DayNav, Fold, MealSheet } from '@/components/parts';
import { WeightDial } from '@/components/WeightDial';
import { WeightChart } from '@/components/WeightChart';
import { useEditor } from '@/components/Editor';
import { Chk, Empty, inr, Meter, Panel, Stat, Tabs, useTab } from '@/components/ui';

export default function Body() {
  const { today } = useStore(), tab = useTab('food'), [date, setDate] = useState(today);
  return <><TopBar title="Body" sub="Eat, train, measure, repeat" />
    <Tabs value={tab} items={[['food', 'Food'], ['train', 'Training'], ['measure', 'Weight and size'], ['guide', 'Health guide']]} />
    {tab === 'train' ? <Train date={date} setDate={setDate} /> : tab === 'measure' ? <Measure /> : tab === 'guide' ? <Guide /> : <Food date={date} setDate={setDate} />}</>;
}
type D = { date: string; setDate: (d: string) => void };

function Food({ date, setDate }: D) {
  const { s, day, say } = useStore(), p = s.profile, [open, setOpen] = useState<Slot | null>(null);
  const t = targets(p, s.days, date), plan = menuFor(s, date, t.kcal), log = dayOf(s.days, date), ate = sumMeals(log.meals);
  return <div className="cols">
    <Panel title={log.plan !== null ? 'Your meals' : plan ? plan.menu.name : 'Meals'} sub={log.plan !== null ? 'Customized for this date.' : plan ? `${plan.veg ? 'Veg' : 'Non-veg'} day. Full plan: ${Math.round(plan.total.kcal)} kcal, ${Math.round(plan.total.protein)} g protein, ${inr(plan.total.cost)}` : 'Your menu list is empty. Add one in Profile.'} aside={<DayNav date={date} onChange={setDate} />}>
      {SLOTS.map(x => { const logged = log.meals.filter(m => m.slot === x.id), custom = log.plan?.find(item => item.kind === 'meal' && item.ref === x.id);
        const items = log.plan === null ? plan?.slots.find(y => y.id === x.id)?.items ?? [] : (custom?.foods ?? []).flatMap(({ id, qty }) => { const food = s.foods.find(f => f.id === id); return food ? [{ food, qty }] : []; });
        const show = logged.length ? logged.map(m => `${m.qty === 1 ? '' : m.qty + ' '}${m.name}`) : items.map(i => `${i.qty === 1 ? '' : i.qty + ' '}${i.food.name}`), kcal = logged.length ? sumMeals(logged).kcal : items.reduce((a, i) => a + i.food.kcal * i.qty, 0);
        const quick = () => { if (logged.length) { day(date, { op: 'removeMeals', value: logged.map(m => m.id) }); return say('Meal removed', () => day(date, { op: 'addMeals', value: logged })); } if (!items.length) return setOpen(x.id); const add = items.map(i => toMeal(i.food, i.qty, x.id, uid())); day(date, { op: 'addMeals', value: add }); say(`${x.label} logged`, () => day(date, { op: 'removeMeals', value: add.map(m => m.id) })); };
        return <div className="row eat" key={x.id}><Chk on={logged.length > 0} label={`Log ${x.label}`} onClick={quick} /><button className="body" onClick={() => setOpen(x.id)}><b>{custom?.title ?? x.label}</b> <span className="sub">{clock(custom?.time ?? p.mealTimes[x.id])}</span><p className="sub">{show.join(', ') || 'Nothing planned. Tap to add.'}</p></button><span className="end">{Math.round(kcal) || ''}</span><button className="icon sm" aria-label={`Change ${custom?.title ?? x.label}`} onClick={() => setOpen(x.id)}><Pencil size={16} /></button></div>; })}
      <p className="sub mt">Tick a meal if you ate it as planned. Tap it to change amounts or add something else.</p>
    </Panel>
    <div className="stack">
      <Panel title="Eaten"><Meter tone="eat" label="Calories" value={ate.kcal} max={t.kcal} text={`${Math.round(ate.kcal)} of ${t.kcal}`} /><Meter tone="eat" label="Protein" value={ate.protein} max={t.protein} text={`${Math.round(ate.protein)} of ${t.protein} g`} /><Meter tone="eat" label="Carbs" value={ate.carbs} max={t.carbs} text={`${Math.round(ate.carbs)} of ${t.carbs} g`} /><Meter tone="eat" label="Fat" value={ate.fat} max={t.fat} text={`${Math.round(ate.fat)} of ${t.fat} g`} /><Meter tone="money" label="Food cost" value={ate.cost} max={p.dailyBudget} text={`${inr(ate.cost)} of ${inr(p.dailyBudget)}`} /><p className="sub mt">Roti and rice are not counted in the cost. You can mark any other home food the same way in Profile, Food.</p></Panel>
      <Panel title="Why this target"><div className="prose sub"><p>At {t.kg} kg your body burns about {t.burn} kcal a day with a desk job and training. {t.surplus ? `Adding ${t.surplus} kcal a day is what it takes to gain about ${p.pace} kg a week.` : 'You reached your goal, so there is no extra.'}{t.adjust ? ` Your last 3 weeks changed the target by ${t.adjust > 0 ? '+' : ''}${t.adjust} kcal.` : ''}</p><p>Protein is 1.7 g per kg of body weight. After 3 weeks of weigh-ins, the target corrects itself from your real results.</p></div></Panel>
      <Shopping />
    </div>
    {open && <MealSheet key={date + open} date={date} slot={open} onClose={() => setOpen(null)} />}
  </div>;
}
function Shopping() {
  const { s, today } = useStore(), [days, setDays] = useState(7), need = new Map<string, { name: string; unit: string; qty: number; cost: number }>();
  const addFood = (id: string, qty: number) => { const f = s.foods.find(x => x.id === id); if (!f || f.free) return; const o = need.get(f.id) ?? { name: f.name, unit: f.unit, qty: 0, cost: 0 }; o.qty += qty; o.cost += qty * f.cost; need.set(f.id, o); };
  for (let i = 0; i < days; i++) { const d = new Date(today + 'T12:00'); d.setDate(d.getDate() + i); const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, custom = dayOf(s.days, k).plan;
    if (custom !== null) { for (const item of custom) if (item.kind === 'meal') for (const food of item.foods ?? []) addFood(food.id, food.qty); }
    else for (const x of menuFor(s, k, targets(s.profile, s.days, today).kcal)?.slots ?? []) for (const { food, qty } of x.items) addFood(food.id, qty);
  }
  const list = [...need.values()].sort((a, b) => b.cost - a.cost);
  return <Panel title="Shopping list" sub={`${inr(list.reduce((a, x) => a + x.cost, 0))} for ${days} days`} aside={<select className="inp" style={{ width: 110 }} aria-label="Days" value={days} onChange={e => setDays(+e.target.value)}><option value={3}>3 days</option><option value={7}>7 days</option><option value={14}>14 days</option></select>}>
    {list.map(x => <div className="row" key={x.name}><div className="body"><b>{x.name}</b><p className="sub">{Math.round(x.qty * 10) / 10} × {x.unit}</p></div><span className="end">{inr(x.cost)}</span></div>)}</Panel>;
}

function Train({ date, setDate }: D) {
  const { s, day } = useStore(), { edit } = useEditor(), season = examSeason(s.subjects, date), w = workoutFor(s, date, season), log = dayOf(s.days, date), exam = s.subjects.some(x => x.examDate === date);
  return <div className="cols">
    <Panel title={exam ? 'No training on exam day' : w.day ? DAY_NAMES[w.day] : 'Recovery day'} sub={exam ? 'A 15-minute walk after the paper is enough.' : w.day ? `About ${w.minutes} minutes. Rest 90 seconds between sets.` : 'Walk 25 minutes, stretch 10 minutes, sleep on time.'} aside={<DayNav date={date} onChange={setDate} />}>
      {season && !exam && w.day && <p className="tag study" style={{ whiteSpace: 'normal', marginBottom: 6 }}>Exam season: only the first 3 exercises, to keep your muscle and save your time.</p>}
      {w.day && !exam ? <>{w.list.map(e => <ExerciseRow key={e.id + date} e={e} date={date} log={log} />)}{!w.list.length && <Empty>No exercises for this day.</Empty>}
        <div className="actions mt"><button className={log.done.includes('train') ? 'btn soft' : 'btn'} onClick={() => day(date, { op: 'done', value: { id: 'train', on: !log.done.includes('train') } })}>{log.done.includes('train') ? 'Finished. Undo' : 'Finish workout'}</button><button className="btn soft" onClick={() => edit('exercises', { day: w.day!, place: s.profile.place })}><Plus size={17} />Add exercise</button></div></>
        : <button className={log.done.includes('walk') ? 'btn soft' : 'btn'} onClick={() => day(date, { op: 'done', value: { id: 'walk', on: !log.done.includes('walk') } })}>{log.done.includes('walk') ? 'Walk done. Undo' : 'I did my walk'}</button>}
    </Panel>
    <div className="stack">
      <Panel title="Before you start"><ul className="prose">{['5 minutes: arm circles, hip circles, 10 slow squats, 10 wall push-ups.', 'Stop each set with 1 or 2 good reps left. Shaky form does not count.', 'When every set reaches the top number, add weight.', 'Sharp or joint pain means stop that exercise. Muscle burn is fine.'].map(x => <li key={x}>{x}</li>)}</ul></Panel>
      <Panel title="The week">{(['A', 'B', 'C', 'D'] as const).map((d, i) => <Fold key={d} title={DAY_NAMES[d]} sub={['Monday', 'Tuesday', 'Thursday', 'Friday'][i]}>{s.exercises.filter(e => e.day === d && e.place === s.profile.place).sort((a, b) => a.order - b.order).map(e => <button key={e.id} className="row" onClick={() => edit('exercises', e)}><div className="body"><b>{e.name}</b></div><span className="sub">{e.sets} × {e.lo}–{e.hi}{e.unit === 'seconds' ? ' s' : ''}</span><Pencil size={15} /></button>)}</Fold>)}<p className="sub mt">Exam season uses Monday, Wednesday and Saturday instead. You train at {s.profile.place === 'home' ? 'home' : 'the gym'}. Change that in Profile.</p></Panel>
    </div></div>;
}
function ExerciseRow({ e, date, log }: { e: Exercise; date: string; log: Day }) {
  const { s, day } = useStore(), { edit } = useEditor(), sets = log.sets[e.id] ?? [], last = lastSets(s.days, e.id, date);
  const put = (i: number, k: 'r' | 'w', v: string) => {
    const n = Math.max(0, parseFloat(v) || 0), next: SetLog[] = Array.from({ length: Math.max(e.sets, sets.length) }, (_, j) => ({ ...(sets[j] ?? { r: 0, w: last?.sets[e.id]?.[j]?.w ?? 0 }) }));
    if (next[i][k] === n && sets[i]) return; next[i][k] = n; while (next.length && !next.at(-1)!.r) next.pop();
    day(date, { op: 'sets', value: { id: e.id, sets: next } });
  };
  return <div className="row" style={{ display: 'block', paddingBlock: 15 }}>
    <div style={{ display: 'flex', gap: 8, alignItems: 'start' }}><div style={{ flex: 1 }}><h3>{e.name}</h3><p className="sub">{e.sets} sets of {e.lo} to {e.hi} {e.unit}. {e.cue}</p></div>
      <a className="icon sm" target="_blank" rel="noreferrer" href={`https://www.youtube.com/results?search_query=${encodeURIComponent(e.name + ' proper form')}`} aria-label={`Watch ${e.name} form`}><ExternalLink size={17} /></a><button className="icon sm" aria-label={`Edit ${e.name}`} onClick={() => edit('exercises', e)}><Pencil size={16} /></button></div>
    <p style={{ fontWeight: 600, marginTop: 6 }} >{nextTarget(e, last)}</p>
    <div className="sets">{Array.from({ length: Math.max(e.sets, sets.length) }, (_, i) => { const x = sets[i]; return <div key={`${i}-${x?.r ?? ''}-${x?.w ?? ''}`} className={`set ${x?.r ? 'on' : ''}`}><input inputMode="numeric" aria-label={`Set ${i + 1} ${e.unit}`} placeholder={String(last?.sets[e.id]?.[i]?.r ?? e.lo)} defaultValue={x?.r || ''} onBlur={ev => { if (ev.target.value || x?.r) put(i, 'r', ev.target.value); }} /><input inputMode="decimal" aria-label={`Set ${i + 1} weight in kg`} placeholder={String(last?.sets[e.id]?.[i]?.w || '0')} defaultValue={x?.w || ''} disabled={!x?.r} onBlur={ev => put(i, 'w', ev.target.value)} /><small>{e.unit === 'seconds' ? 'sec' : 'reps'} and kg</small></div>; })}</div></div>;
}

function Measure() {
  const { s, today, day, say } = useStore(), { weigh } = useEditor(), t = targets(s.profile, s.days, today), log = dayOf(s.days, today), ws = weights(s.days).reverse();
  const FIELDS = [['chest', 'Chest', 50, 200], ['arm', 'Upper arm', 15, 80], ['waist', 'Waist', 40, 200], ['thigh', 'Thigh', 25, 120]] as const;
  const change = (k: typeof FIELDS[number][0]) => { const v = s.days.filter(d => d[k]).map(d => d[k] as number); return v.length > 1 ? v.at(-1)! - v[0] : null; };
  return <div className="cols"><div className="stack"><WeightDial /><Panel title="Weight over time"><WeightChart /></Panel></div>
    <div className="stack"><Panel title="Your numbers"><div className="stats"><Stat label={t.bmi < 18.5 ? 'BMI, underweight' : t.bmi < 25 ? 'BMI, healthy range' : 'BMI, above range'}>{t.bmi.toFixed(1)}</Stat><Stat label="kg a week, last 3 weeks">{t.trend === null ? '–' : `${t.trend >= 0 ? '+' : ''}${t.trend.toFixed(2)}`}</Stat><Stat label="BMR, kcal at rest">{t.bmr}</Stat></div>{t.trend === null && <p className="sub mt">Weekly pace appears after 4 weigh-ins over at least 10 days.</p>}</Panel>
      <Panel title="Body size" sub="Once every 2 weeks, in cm, same time of day"><form key={today} onSubmit={e => { e.preventDefault(); const f = new FormData(e.currentTarget); for (const [k] of FIELDS) { const v = f.get(k) === '' ? null : Number(f.get(k)); if (v !== log[k]) day(today, { op: 'field', value: { key: k, val: v } }); } say('Measurements saved'); }}><div className="form">{FIELDS.map(([k, l, lo, hi]) => { const c = change(k); return <label key={k} className="field"><span>{l}</span><input name={k} type="number" inputMode="decimal" min={lo} max={hi} step={0.1} defaultValue={log[k] ?? ''} placeholder={String(s.days.filter(d => d[k]).at(-1)?.[k] ?? '')} /><small>{c === null ? 'No change to show yet' : `${c >= 0 ? '+' : ''}${c.toFixed(1)} cm since the first`}</small></label>; })}</div><button className="btn mt">Save measurements</button></form><p className="sub mt">Arm and chest going up with a steady waist means the gain is mostly muscle.</p></Panel>
      <Panel title="Weigh-ins" aside={<button className="link" onClick={weigh}><Plus size={16} />Add</button>}>{ws.slice(0, 12).map((w, i) => <div className="row" key={w.date}><div className="body">{niceDay(w.date)}</div><span className="end">{w.kg.toFixed(1)} kg</span><button className="icon sm" aria-label={`Delete weight for ${nice(w.date)}`} onClick={() => { day(w.date, { op: 'field', value: { key: 'weight', val: null } }); say('Weight deleted', () => day(w.date, { op: 'field', value: { key: 'weight', val: w.kg } })); }}>×</button></div>)}{!ws.length && <Empty action={<button className="btn" onClick={weigh}>Log weight</button>}>No weigh-ins yet.</Empty>}</Panel></div></div>;
}

const TOPICS: [string, string, string[]][] = [
  ['You feel full too early', 'Eat more often and drink some of the calories', ['Seven small meals beat three big ones when appetite is low.', 'Drink water between meals, not just before them.', 'One glass: 250 ml milk, 1 banana, 40 g sattu and 1 spoon peanut butter is about 520 kcal.', 'Add 1 teaspoon ghee to dal or rice. It is 45 kcal you will not notice.']],
  ['Gas or heaviness', 'Raise food slowly', ['Soak rajma, chole and soya well and cook them fully. Rinse and squeeze soya chunks.', 'Add about 200 kcal every 4 to 5 days instead of all at once.', 'If milk upsets you, try curd for two weeks, then small amounts of milk.', 'Walk 10 minutes after lunch and dinner.']],
  ['A 9 to 5 desk day', 'Pack it the night before', ['Keep roasted chana and peanuts in your office drawer.', 'Carry 4 rotis, dal or soya and sabzi. Do not depend on the canteen.', 'Set a 1-litre bottle to finish before lunch and another before 5 pm.', 'Stand and walk 2 minutes every 45 minutes.']],
  ['Sleep and recovery', 'Seven to eight hours', ['Growth after training happens during rest.', 'No tea or coffee after 4 pm.', 'Phone out of reach 30 minutes before bed.', 'In exam weeks, cut a study block before you cut sleep below 6.5 hours.']],
  ['When you are ill', 'Pause, then come back at half', ['Fever or stomach infection: no training. Fluids, ORS if you are losing water, easy food.', 'Return with half the sets for 2 to 3 days.', 'A few days of lost weight comes back quickly.']],
  ['Supplements', 'Food first', ['You can reach your protein with food, so whey is only for convenience.', 'Creatine monohydrate, 3 to 5 g a day, is well studied in healthy adults. Skip it and ask a doctor if you have kidney disease.', 'Avoid “mass gainers” that hide the sugar, and anything sold as a steroid or a quick bulk course.']],
];
function Guide() {
  const { s, today } = useStore(), t = targets(s.profile, s.days, today);
  return <div className="cols"><Panel title="What to do when">{TOPICS.map(([a, b, c], i) => <Fold key={a} title={a} sub={b} open={!i}><ul className="prose">{c.map(x => <li key={x}>{x}</li>)}</ul></Fold>)}</Panel>
    <div className="stack"><Panel title="The four rules"><ul className="prose"><li>Eat {t.kcal} kcal and {t.protein} g protein on most days. One bad day changes nothing.</li><li>Lift 4 days a week and try to beat last week by one rep.</li><li>Sleep {s.profile.sleepGoal} hours.</li><li>Weigh in 3 mornings a week and trust the 3-week pace, not one day.</li></ul></Panel>
      <Panel title="See a doctor if"><ul className="prose"><li>You lose weight without trying, or gain nothing for 6 weeks while truly hitting your calories.</li><li>You have fever for more than 3 days, blood in stool, constant thirst, a racing heart or long-lasting loose motions.</li><li>You feel chest pain, faint, or get very breathless during training. Stop at once and get help the same day.</li></ul><p className="mt"><b>Ask whether you need these tests</b></p><p className="sub">Blood count, thyroid (TSH), fasting sugar, vitamin D, vitamin B12, and a stool test. Low B12 is common on mostly vegetarian diets. The doctor decides which ones fit you.</p></Panel>
      <Panel title="Where the numbers come from"><p className="sub">Resting burn uses the Mifflin-St Jeor equation. Weekly gain and protein follow a 2019 review for natural lifters (Iraki and others, Sports), which suggests gaining 0.25 to 0.5% of body weight a week with 1.6 to 2.2 g protein per kg. Heft gives general fitness guidance. It cannot diagnose you and does not replace a doctor.</p><a className="link" href="https://pubmed.ncbi.nlm.nih.gov/31247944/" target="_blank" rel="noreferrer">Read the review <ExternalLink size={14} /></a></Panel></div></div>;
}
