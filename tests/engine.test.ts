import test from 'node:test';
import assert from 'node:assert/strict';
import { defaultProfile, seedItems } from '../lib/seed/index.ts';
import { emptyDay, menuFor, targets, trend, workoutFor } from '../lib/health.ts';
import { examPlan, needInExam } from '../lib/study.ts';
import { addDays, addMonths, diffDays, range, weekday, weekStart } from '../lib/date.ts';
import { coach, eventsOn, goalMath, scores, streak, timeline } from '../lib/today.ts';
import type { AppState, PlanEntry } from '../lib/types.ts';
import { PLAN_ITEMS } from '../lib/clean.ts';

const T = '2026-12-28';
const state = (): AppState => ({ profile: defaultProfile(T), days: [], ...structuredClone(seedItems(T)) });

test('menus hit calories and protein, stay in budget, respect veg days', () => {
  const s = state(), t = targets(s.profile, [], T), seen = new Set<string>();
  assert.ok(t.kcal > 2500 && t.kcal < 2800, `kcal ${t.kcal}`);
  for (const d of range(T, 42)) {
    const m = menuFor(s, d, t.kcal)!; seen.add(m.menu.id);
    assert.equal(m.veg, [2, 4, 6].includes(weekday(d)));
    if (m.veg) assert.ok(m.slots.every(x => x.items.every(i => i.food.veg)));
    assert.ok(Math.abs(m.total.kcal - t.kcal) < 110, `${m.menu.id} ${m.total.kcal}`);
    assert.ok(m.total.protein >= t.protein, `${m.menu.id} protein ${m.total.protein}`);
    assert.ok(m.total.cost <= 100, `${m.menu.id} cost ${m.total.cost}`);
  }
  assert.equal(seen.size, 6);
});
test('exam plan places every unit before its paper within daily time', () => {
  const s = state(), plan = examPlan(s, T);
  assert.equal(plan.unplaced.length, 0);
  const exam = new Map(s.subjects.map(x => [x.id, x.examDate]));
  for (const d of plan.days) {
    for (const b of d.blocks) assert.ok(d.date < exam.get(b.subjectId)!, `${b.code} on ${d.date}`);
    assert.ok(d.minutes <= 375, `${d.date} ${d.minutes}`);
  }
  for (const sub of s.subjects.filter(x => x.examDate)) for (const u of sub.units) {
    const got = plan.days.flatMap(d => d.blocks).filter(b => b.unitId === u.id).reduce((a, b) => a + b.minutes, 0);
    assert.equal(got, u.minutes, u.id);
  }
});
test('exam plan reports what cannot fit', () => {
  const s = state(); s.profile.weekdayStudy = 30; s.profile.weekendStudy = 30;
  assert.ok(examPlan(s, T).unplaced.length > 0);
});
test('trend adjusts calories up when weight stalls', () => {
  const s = state(), end = addDays(T, 20);
  s.days = [0, 5, 10, 15, 20].map(n => ({ ...emptyDay(addDays(T, n)), weight: 56 }));
  assert.equal(Math.round(trend(s.days, end)! * 100), 0);
  assert.equal(targets(s.profile, s.days, end).adjust, 250);
  assert.equal(trend(s.days.slice(0, 2), end), null);
});
test('no surplus once goal is reached', () => {
  const s = state(); s.days = [{ ...emptyDay(T), weight: 61.2 }];
  const t = targets(s.profile, s.days, T); assert.equal(t.surplus, 0); assert.ok(t.reached);
});
test('training split: four days, three short days in exam season', () => {
  const s = state(), wk = range('2027-02-01', 7);
  assert.equal(wk.filter(d => workoutFor(s, d, false).day).length, 4);
  const short = wk.map(d => workoutFor(s, d, true)).filter(w => w.day);
  assert.equal(short.length, 3); assert.ok(short.every(w => w.list.length === 3));
});
test('repeating events, including month ends', () => {
  const e = { id: 'x', title: '', date: '2027-01-31', time: '', endTime: '', type: 'event' as const, note: '', repeat: 'monthly' as const };
  assert.equal(eventsOn([e], '2027-02-28').length, 1); assert.equal(eventsOn([e], '2027-03-31').length, 1); assert.equal(eventsOn([e], '2027-03-28').length, 0);
});
test('timeline, coach, scores and streak work on an empty and a full day', () => {
  const s = state();
  assert.ok(timeline(s, T, T).length > 10);
  assert.ok(!timeline(s, '2027-01-11', T).some(e => e.kind === 'work' || e.kind === 'train'), 'no work or training on exam day');
  assert.ok(coach(s, T, 1200).some(a => /kcal still/.test(a.title)));
  assert.equal(scores(s, T, T).total, 0); assert.equal(streak(s, T), 0);
  s.days = [{ ...emptyDay(T), done: timeline(s, T, T).map(e => e.id) }];
  assert.ok(scores(s, T, T).total > 0.6); assert.equal(streak(s, T), 1);
});
test('a saved daily plan replaces suggestions only for that date and uses its meal foods', () => {
  const s = state();
  const plan: PlanEntry[] = [
    { id: 'my-breakfast', kind: 'meal', ref: 'breakfast', area: 'eat', time: '09:00', title: 'My breakfast', sub: '', remind: true, minutes: 20, foods: [{ id: 'banana', qty: 2 }] },
    { id: 'my-task', kind: 'custom', area: 'grow', time: '10:00', title: 'My task', sub: 'Only this date', remind: false, minutes: 15 },
  ];
  s.days = [{ ...emptyDay(T), plan, done: ['my-task'] }];
  const custom = timeline(s, T, T);
  assert.deepEqual(custom.map(e => e.id), ['my-breakfast', 'my-task']);
  assert.equal(custom[0].sub, '2 banana');
  assert.equal(custom[1].done, true);
  assert.ok(timeline(s, addDays(T, 1), T).some(e => e.id === 'meal-early'));
  s.days[0].plan = [];
  assert.deepEqual(timeline(s, T, T), []);
  assert.doesNotThrow(() => scores(s, T, T));
});
test('daily plan input is shaped and duplicate item IDs are rejected', () => {
  const [item] = PLAN_ITEMS([{ id: 'my-task', kind: 'custom', area: 'grow', time: '09:00', title: '  Read  ', sub: '', minutes: 20, remind: true, extra: 'ignored' }]);
  assert.equal(item.title, 'Read');
  assert.ok(!Object.hasOwn(item, 'extra'));
  assert.throws(() => PLAN_ITEMS([
    { id: 'same', kind: 'custom', area: 'grow', title: 'One' },
    { id: 'same', kind: 'custom', area: 'grow', title: 'Two' },
  ]));
});
test('marks and money maths', () => {
  const s = state();
  assert.deepEqual(needInExam({ ...s.subjects[0], internal: 25 }, 70), { outOf: 70, need: 45, assumed: false });
  assert.equal(needInExam({ ...s.subjects[0], internal: 30 }, 40).need, 21);
  const g = goalMath({ ...s.goals[0], saved: 100000 }, T); assert.equal(g.left, 0); assert.equal(g.clients, 0);
});
test('dates', () => { assert.equal(diffDays('2026-12-28', '2027-01-11'), 14); assert.equal(weekStart('2027-01-03'), '2026-12-28'); assert.equal(addMonths('2027-01-31', 1), '2027-02-01'); });
