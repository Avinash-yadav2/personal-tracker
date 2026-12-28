import type { AppState, Day, Exercise, Food, Meal, Menu, Profile, Slot } from './types.ts';
import { addDays, diffDays, weekday, weekStart } from './date.ts';
import { SLOTS } from './seed/food.ts';

export const emptyDay = (date: string): Day => ({ date, meals: [], water: 0, sleep: null, weight: null, waist: null, chest: null, arm: null, thigh: null, mood: null, note: '', done: [], sets: {}, plan: null });
export const dayOf = (days: Day[], date: string): Day => ({ ...emptyDay(date), ...days.find(d => d.date === date) });
export const weights = (days: Day[], upTo = '9999') => days.filter(d => d.weight && d.date <= upTo).map(d => ({ date: d.date, kg: d.weight as number })).sort((a, b) => a.date.localeCompare(b.date));
export const currentWeight = (p: Profile, days: Day[], upTo?: string) => weights(days, upTo).at(-1)?.kg ?? p.startWeight;

/** kg per week from a straight-line fit of the last 21 days. Null until there is enough data to trust. */
export function trend(days: Day[], upTo: string): number | null {
  const from = addDays(upTo, -21);
  const pts = weights(days, upTo).filter(w => w.date >= from).map(w => [diffDays(from, w.date), w.kg]);
  if (pts.length < 4 || pts.at(-1)![0] - pts[0][0] < 10) return null;
  const mx = pts.reduce((a, p) => a + p[0], 0) / pts.length, my = pts.reduce((a, p) => a + p[1], 0) / pts.length;
  return pts.reduce((a, p) => a + (p[0] - mx) * (p[1] - my), 0) / pts.reduce((a, p) => a + (p[0] - mx) ** 2, 0) * 7;
}

export function targets(p: Profile, days: Day[], date: string) {
  const kg = currentWeight(p, days, date), h = p.heightCm / 100;
  const bmr = 10 * kg + 6.25 * p.heightCm - 5 * p.age + (p.sex === 'male' ? 5 : -161);
  const burn = bmr * p.activity;
  const reached = kg >= p.goalWeight;
  const surplus = reached ? 0 : p.pace * 7700 / 7;
  const t = trend(days, date);
  const adjust = t === null || reached ? 0 : t < p.pace * 0.25 ? 250 : t < p.pace * 0.6 ? 150 : t > p.pace * 1.9 ? -150 : 0;
  const kcal = Math.round((burn + surplus + adjust) / 10) * 10;
  const protein = Math.round(kg * 1.7), fat = Math.round(kcal * 0.25 / 9);
  const left = Math.max(0, p.goalWeight - kg);
  const speed = t !== null && t > 0.05 ? t : p.pace;
  return { kg, bmi: kg / h ** 2, bmr: Math.round(bmr), burn: Math.round(burn), surplus: Math.round(surplus), adjust, kcal, protein, fat, carbs: Math.round((kcal - protein * 4 - fat * 9) / 4), trend: t, left, reached, eta: left ? addDays(date, Math.ceil(left / speed * 7)) : date };
}
export const plannedWeight = (p: Profile, date: string) => Math.min(p.goalWeight, p.startWeight + Math.max(0, diffDays(p.startDate, date)) / 7 * p.pace);

export const isVegDay = (p: Profile, date: string) => p.vegDays.includes(weekday(date));
export const sum = (items: { food: Food; qty: number }[]) => items.reduce((a, { food: f, qty }) => ({
  kcal: a.kcal + f.kcal * qty, protein: a.protein + f.protein * qty, carbs: a.carbs + f.carbs * qty, fat: a.fat + f.fat * qty, cost: a.cost + (f.free ? 0 : f.cost) * qty,
}), { kcal: 0, protein: 0, carbs: 0, fat: 0, cost: 0 });
export const sumMeals = (m: Meal[]) => m.reduce((a, x) => ({ kcal: a.kcal + x.kcal, protein: a.protein + x.protein, carbs: a.carbs + x.carbs, fat: a.fat + x.fat, cost: a.cost + x.cost }), { kcal: 0, protein: 0, carbs: 0, fat: 0, cost: 0 });

/** Today's menu, sized to the calorie target by changing only rotis, because they cost nothing in the budget. */
export function menuFor(s: Pick<AppState, 'profile' | 'foods' | 'menus' | 'days'>, date: string, kcal: number) {
  const veg = isVegDay(s.profile, date);
  const byId = new Map(s.foods.map(f => [f.id, f]));
  // Judge a menu by the food in it, so an edited menu can never put eggs on a veg day.
  const isVeg = (m: Menu) => SLOTS.every(({ id }) => (m.slots[id] ?? []).every(([f]) => byId.get(f)?.veg ?? true));
  const pool = [...s.menus].filter(m => isVeg(m) === veg).sort((a, b) => a.order - b.order);
  const fallback = s.menus.filter(isVeg);
  const list = pool.length ? pool : fallback;
  if (!list.length) return null;
  const n = diffDays('2026-01-01', date);
  // Count only days of the same kind, so every menu in the pool gets its turn.
  const kindDays = Array.from({ length: 7 }, (_, i) => i).filter(d => s.profile.vegDays.includes(d) === veg).length || 1;
  const turn = Math.floor(n / 7) * kindDays + Array.from({ length: ((n % 7) + 7) % 7 }, (_, i) => addDays(date, -i - 1)).filter(d => isVegDay(s.profile, d) === veg).length;
  const menu = list[((turn % list.length) + list.length) % list.length];
  const slots = SLOTS.map(x => ({ ...x, items: (menu.slots[x.id] ?? []).flatMap(([id, qty]) => { const food = byId.get(id); return food ? [{ food, qty }] : []; }) }));
  const roti = byId.get('roti');
  if (roti) {
    let extra = Math.max(-4, Math.min(5, Math.round((kcal - sum(slots.flatMap(x => x.items)).kcal) / roti.kcal)));
    const bump = (slot: Slot, by: number) => {
      const row = slots.find(x => x.id === slot)!, item = row.items.find(i => i.food.id === 'roti');
      if (item) { if (item.qty + by < 0) return false; item.qty += by; if (!item.qty) row.items = row.items.filter(i => i !== item); return true; }
      if (by < 0) return false; row.items.unshift({ food: roti, qty: by }); return true;
    };
    const order: Slot[] = ['lunch', 'dinner', 'breakfast'];
    for (let i = 0; extra !== 0 && i < 24; i++) { const by = Math.sign(extra); if (bump(order[i % 3], by)) extra -= by; }
  }
  return { menu, veg, slots, total: sum(slots.flatMap(x => x.items)) };
}
export const toMeal = (food: Food, qty: number, slot: Slot, id: string): Meal => {
  const t = sum([{ food, qty }]); const r = (n: number) => Math.round(n * 10) / 10;
  return { id, slot, foodId: food.id, name: food.name, qty, kcal: Math.round(t.kcal), protein: r(t.protein), carbs: r(t.carbs), fat: r(t.fat), cost: r(t.cost) };
};

/* Training: four days normally (Mon, Tue, Thu, Fri), three shorter days in exam season (Mon, Wed, Sat). */
export function workoutFor(s: Pick<AppState, 'profile' | 'exercises'>, date: string, exam: boolean) {
  const d = weekday(date), week = Math.floor(diffDays('2026-01-05', weekStart(date)) / 7);
  let day: Exercise['day'] | null = null;
  if (exam) { const i = [1, 3, 6].indexOf(d); if (i >= 0) day = (['A', 'B', 'C', 'D'] as const)[(((week * 3 + i) % 4) + 4) % 4]; }
  else day = ({ 1: 'A', 2: 'B', 4: 'C', 5: 'D' } as Record<number, Exercise['day']>)[d] ?? null;
  if (!day) return { day: null, list: [] as Exercise[], minutes: 25 };
  const all = s.exercises.filter(e => e.place === s.profile.place && e.day === day).sort((a, b) => a.order - b.order);
  const list = exam ? all.slice(0, 3) : all;
  return { day, list, minutes: exam ? 25 : 45 };
}
export function lastSets(days: Day[], exId: string, before: string) {
  return days.filter(d => d.date < before && d.sets?.[exId]?.length).sort((a, b) => b.date.localeCompare(a.date))[0];
}
export function nextTarget(e: Exercise, last?: Day) {
  const u = e.unit === 'seconds' ? 's' : '';
  if (!last) return `Start with ${e.lo}${u} each set. Leave 2 good reps in the tank.`;
  const sets = last.sets[e.id];
  if (sets.length >= e.sets && sets.every(x => x.r >= e.hi)) return e.unit === 'seconds' ? `You hit ${e.hi}s everywhere. Hold 10s longer today.` : `All sets at ${e.hi}. Add 1 to 2 kg, or go slower.`;
  return `Last time ${sets.map(x => x.r + u + (x.w ? ` × ${x.w} kg` : '')).join(', ')}. Add one ${e.unit === 'seconds' ? 'or two seconds' : 'rep'} somewhere.`;
}
