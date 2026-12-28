import type { AppState, Area, CalEvent, PlanKind } from './types.ts';
import { addDays, addMonths, clock, diffDays, mins, parse, toTime, weekday } from './date.ts';
import { currentWeight, dayOf, menuFor, sumMeals, targets, weights, workoutFor } from './health.ts';
import { examPlan, examSeason, studied, upcomingExams } from './study.ts';
import { DAY_NAMES } from './seed/training.ts';

export interface Entry { id: string; time: string; title: string; sub: string; area: Area | 'work' | 'event'; done: boolean; kind: PlanKind; ref?: string; remind: boolean; minutes: number; foods?: { id: string; qty: number }[] }

export function eventsOn(events: CalEvent[], date: string) {
  return events.filter(e => {
    if (e.date === date) return true;
    if (e.repeat === 'none' || date < e.date) return false;
    if (e.repeat === 'weekly') return weekday(e.date) === weekday(date);
    if (e.repeat === 'yearly') return e.date.slice(5) === date.slice(5);
    // Monthly on the 31st falls back to the last day of shorter months.
    const last = parse(addDays(addMonths(date, 1), -1)).getDate();
    return Math.min(parse(e.date).getDate(), last) === parse(date).getDate();
  }).sort((a, b) => (a.time || '00:00').localeCompare(b.time || '00:00'));
}
export function allEvents(s: AppState, date: string): CalEvent[] {
  const exams = s.subjects.filter(x => x.examDate === date).map((x): CalEvent => ({ id: 'exam-' + x.id, title: `${x.code} exam`, date, time: x.examTime, endTime: toTime(mins(x.examTime) + 180), type: 'exam', note: x.name, repeat: 'none' }));
  return [...exams, ...eventsOn(s.events, date)];
}
const planCache: { key?: unknown; today?: string; plan?: ReturnType<typeof examPlan>; p?: unknown } = {};
export function planOf(s: AppState, today: string) {
  if (planCache.key !== s.subjects || planCache.today !== today || planCache.p !== s.profile) Object.assign(planCache, { key: s.subjects, today, p: s.profile, plan: examPlan(s, today) });
  return planCache.plan!;
}

export function timeline(s: AppState, date: string, today: string): Entry[] {
  const p = s.profile, log = dayOf(s.days, date), out: Entry[] = [], exam = examSeason(s.subjects, date);
  const menu = menuFor(s, date, targets(p, s.days, date).kcal);
  for (const slot of menu?.slots ?? []) {
    if (!slot.items.length && !log.meals.some(m => m.slot === slot.id)) continue;
    out.push({ id: 'meal-' + slot.id, kind: 'meal', ref: slot.id, area: 'eat', time: p.mealTimes[slot.id], title: slot.label, sub: slot.items.map(i => `${i.qty === 1 ? '' : i.qty + ' '}${i.food.name.toLowerCase()}`).join(', '), done: log.meals.some(m => m.slot === slot.id), remind: true, minutes: 20, foods: slot.items.map(i => ({ id: i.food.id, qty: i.qty })) });
  }
  const events = allEvents(s, date), sitting = events.some(e => e.type === 'exam');
  const w = workoutFor(s, date, exam);
  if (w.day && w.list.length && !sitting) {
    const logged = w.list.filter(e => log.sets[e.id]?.length).length;
    out.push({ id: 'train', kind: 'train', area: 'train', time: p.trainTime, title: exam ? 'Short workout' : DAY_NAMES[w.day], sub: `${w.list.length} exercises, about ${w.minutes} minutes`, done: log.done.includes('train') || logged >= Math.ceil(w.list.length * 0.6), remind: true, minutes: w.minutes });
  } else if (!sitting) out.push({ id: 'walk', kind: 'habit', area: 'train', time: p.trainTime, title: 'Easy walk and stretch', sub: 'Recovery day. Muscle grows today.', done: log.done.includes('walk'), remind: false, minutes: 25 });
  const plan = date >= today ? planOf(s, today).days.find(d => d.date === date) : undefined;
  const mins0 = studied(s, date), goal = plan?.minutes || (exam ? p.weekdayStudy : Math.round(p.weekdayStudy * 0.5));
  out.push({ id: 'study', kind: 'study', area: 'study', time: sitting ? '15:00' : !p.workDays.includes(weekday(date)) ? '09:30' : p.studyTime, title: plan?.blocks.length ? `Study ${[...new Set(plan.blocks.map(b => b.code))].join(' and ')}` : 'Study', sub: plan?.blocks.length ? plan.blocks[0].title : 'Revise this week’s class notes', done: log.done.includes('study') || mins0 >= goal * 0.8, remind: true, minutes: goal });
  if (p.workDays.includes(weekday(date)) && !sitting && !events.some(e => e.type === 'holiday')) out.push({ id: 'work', kind: 'work', area: 'work', time: p.workStart, title: 'Work', sub: `Until ${clock(p.workEnd)}`, done: false, remind: false, minutes: mins(p.workEnd) - mins(p.workStart) });
  for (const h of s.habits) if (h.days.includes(weekday(date))) out.push({ id: h.id, kind: 'habit', area: h.area, time: h.time, title: h.title, sub: '', done: log.done.includes(h.id), remind: h.remind, minutes: h.minutes });
  for (const e of events) out.push({ id: 'ev-' + e.id, kind: 'event', ref: e.id, area: 'event', time: e.time, title: e.title, sub: e.note, done: log.done.includes('ev-' + e.id), remind: !!e.time, minutes: e.endTime && e.time ? Math.max(15, mins(e.endTime) - mins(e.time)) : 30 });
  const entries = log.plan === null ? out : log.plan.map(item => {
    const sub = item.kind === 'meal' ? (item.foods ?? []).flatMap(({ id, qty }) => {
      const food = s.foods.find(f => f.id === id);
      return food ? [`${qty === 1 ? '' : qty + ' '}${food.name.toLowerCase()}`] : [];
    }).join(', ') : item.sub;
    const done = item.kind === 'meal' ? log.meals.some(m => m.slot === item.ref)
      : item.kind === 'study' ? log.done.includes(item.id) || studied(s, date) >= item.minutes * 0.8
      : item.kind === 'train' ? log.done.includes(item.id) || w.list.filter(e => log.sets[e.id]?.length).length >= Math.ceil(w.list.length * 0.6)
      : log.done.includes(item.id);
    return { ...item, sub, done };
  });
  return entries.sort((a, b) => (a.time || '').localeCompare(b.time || ''));
}

export function scores(s: AppState, date: string, today: string) {
  const log = dayOf(s.days, date), t = targets(s.profile, s.days, date), eaten = sumMeals(log.meals), tl = timeline(s, date, today);
  const eat = Math.min(1, eaten.kcal / t.kcal) * 0.7 + Math.min(1, eaten.protein / t.protein) * 0.3;
  const one = (kind: string) => { const x = tl.find(e => e.kind === kind); return x ? +x.done : null; };
  const st = tl.find(e => e.kind === 'study');
  const study = !st || st.done ? 1 : Math.min(1, studied(s, date) / st.minutes);
  const train = one('train') ?? (tl.some(e => e.id === 'walk') ? (log.done.includes('walk') ? 1 : 0) : 1);
  const hs = tl.filter(e => e.kind === 'habit' && e.id !== 'walk');
  const habits = hs.length ? hs.filter(e => e.done).length / hs.length : 0;
  return { eat, train, study, habits, total: eat * 0.35 + train * 0.2 + study * 0.25 + habits * 0.2 };
}
export const hasData = (s: AppState, date: string) => { const d = s.days.find(x => x.date === date); return !!d && !!(d.meals.length || d.done.length || d.water || d.weight || Object.keys(d.sets ?? {}).length) || s.sessions.some(x => x.date === date); };
/** Days in a row with a score of 50% or more. Today only adds to the streak, it never breaks it. */
export function streak(s: AppState, today: string) {
  let n = 0, d = today;
  if (scores(s, d, today).total >= 0.5) n++;
  for (d = addDays(d, -1); n < 1000 && hasData(s, d) && scores(s, d, today).total >= 0.5; d = addDays(d, -1)) n++;
  return n;
}

export interface Advice { tone: 'act' | 'good' | 'warn'; title: string; text: string; href: string }
/** The coach: plain rules on your own numbers, most important first. */
export function coach(s: AppState, today: string, now: number): Advice[] {
  const p = s.profile, log = dayOf(s.days, today), t = targets(p, s.days, today), eaten = sumMeals(log.meals), out: Advice[] = [];
  const ws = weights(s.days, today), lastW = ws.at(-1), ex = upcomingExams(s.subjects, today)[0];
  if (ex) {
    const n = diffDays(today, ex.examDate);
    if (n <= 1) out.push({ tone: 'act', title: `${ex.code} is ${n ? 'tomorrow' : 'today'}, ${clock(ex.examTime)}`, text: 'Admit card, ID, two pens. Eat your normal breakfast and sleep at least 7 hours.', href: `/study/${ex.id}` });
    const { unplaced } = planOf(s, today);
    if (unplaced.length) out.push({ tone: 'warn', title: 'Your exam plan is too full', text: `${unplaced.length} unit${unplaced.length > 1 ? 's do' : ' does'} not fit before the paper. Add study time in Profile, or skip the lowest-value unit.`, href: '/study' });
  }
  const over = log.meals.length > 0 && eaten.cost > p.dailyBudget;
  if (now >= 1140 && eaten.kcal < t.kcal * 0.7) out.push({ tone: 'act', title: `${Math.round(t.kcal - eaten.kcal)} kcal still to eat`, text: 'Drink part of it: milk, banana, sattu and peanut butter in one glass is about 520 kcal.', href: '/body' });
  else if (now >= 840 && eaten.kcal < t.kcal * 0.3) out.push({ tone: 'act', title: 'You are behind on food', text: 'Log lunch if you had it. If not, eat now and keep the evening sattu.', href: '/body' });
  if (!lastW || diffDays(lastW.date, today) >= 3) out.push({ tone: 'act', title: lastW ? 'Time to weigh in' : 'Log your first weight', text: 'Morning, after the toilet, before food. Three times a week is enough.', href: '/body?tab=measure' });
  if (t.trend !== null && !t.reached) {
    if (t.adjust > 0) out.push({ tone: 'warn', title: `Gaining ${t.trend.toFixed(2)} kg a week, plan is ${p.pace}`, text: `Your target is now ${t.adjust} kcal higher. The extra comes from rotis, which cost nothing in your budget.`, href: '/body' });
    else if (t.adjust < 0) out.push({ tone: 'warn', title: 'Gaining faster than planned', text: 'Target lowered by 150 kcal so more of the gain is muscle.', href: '/body' });
    else out.push({ tone: 'good', title: `On pace: ${t.trend.toFixed(2)} kg a week`, text: 'Change nothing. Same food, one more rep.', href: '/progress' });
  }
  const nights = s.days.filter(d => d.sleep && d.date > addDays(today, -7));
  if (nights.length >= 3) { const avg = nights.reduce((a, d) => a + d.sleep!, 0) / nights.length; if (avg < 6.5) out.push({ tone: 'warn', title: `Sleeping ${avg.toFixed(1)} hours on average`, text: 'Muscle and memory both build in sleep. Stop studying 30 minutes earlier tonight.', href: '/body?tab=guide' }); }
  if (over) out.push({ tone: 'warn', title: 'Food cost is over budget today', text: `₹${Math.round(eaten.cost)} of ₹${p.dailyBudget}. Swap paneer or chicken for soya and sattu tomorrow.`, href: '/money' });
  if (t.reached) out.unshift({ tone: 'good', title: `You reached ${p.goalWeight} kg`, text: 'Calories are now set to hold it. Set a new goal in Profile when you are ready.', href: '/profile' });
  const goal = s.goals.find(g => g.kind === 'money' && g.saved < g.target), next = goal?.steps.find(x => !x.doneOn);
  if (goal && next && !examSeason(s.subjects, today)) out.push({ tone: 'act', title: next.title, text: `Next step for “${goal.title}”. ${next.how}`, href: '/goals' });
  const block = planOf(s, today).days.find(d => d.date === today)?.blocks[0];
  if (block && timeline(s, today, today).some(e => e.kind === 'study') && !studied(s, today)) out.push({ tone: 'act', title: `Tonight: ${block.code}`, text: `${block.title}, ${block.minutes} minutes. Phone in another room.`, href: `/study/${block.subjectId}` });
  if (!out.length) out.push({ tone: 'good', title: 'You are on track', text: 'Follow the list below in order.', href: '/' });
  return out;
}

export function money(s: AppState, today: string) {
  const month = today.slice(0, 7), list = s.expenses.filter(e => e.date.startsWith(month)), add = (f: (e: AppState['expenses'][number]) => boolean) => list.filter(f).reduce((a, e) => a + e.amount, 0);
  const income = add(e => e.type === 'income') || s.profile.monthlyIncome, spent = add(e => e.type === 'expense'), fixed = add(e => e.type === 'expense' && e.fixed);
  const daily = s.expenses.filter(e => e.date === today && e.type === 'expense' && !e.fixed).reduce((a, e) => a + e.amount, 0);
  return { income, spent, fixed, flexible: spent - fixed, daily, leftToday: s.profile.dailyBudget - daily, saved: income - spent, list };
}
export function goalMath(g: AppState['goals'][number], today: string) {
  const left = Math.max(0, g.target - g.saved), days = Math.max(1, diffDays(today, g.deadline || addDays(today, 180))), months = Math.max(1, days / 30.4);
  const perMonth = left / months, fromWork = Math.max(0, perMonth - g.monthlySave);
  // 30% of each payment is kept aside for tools and tax, so 70% counts towards the goal.
  return { left, days, months, perMonth, fromWork, clients: g.price ? fromWork / (g.price * 0.7) : 0 };
}
export { currentWeight };
