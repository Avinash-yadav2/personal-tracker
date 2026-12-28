import type { Kind } from './types.ts';

/* Every write goes through these shapes: unknown fields are dropped, numbers are clamped, text is trimmed. */
type Rule = (v: unknown) => unknown;
export class BadInput extends Error {}
const bad = (m: string): never => { throw new BadInput(m); };
export const str = (max: number): Rule => v => typeof v === 'string' ? v.trim().slice(0, max) : '';
const need = (max: number, label: string): Rule => v => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : bad(`${label} is empty`));
export const num = (lo: number, hi: number, dflt: number | null = 0): Rule => v => { const n = v === null || v === '' || v === undefined ? NaN : Number(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : dflt; };
const bool: Rule = v => v === true;
const pick = (...o: (string | number)[]): Rule => v => (o as unknown[]).includes(v) ? v : o[0];
export const isDate = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(v) && new Date(v + 'T00:00:00Z').toISOString().slice(0, 10) === v;
const date: Rule = v => isDate(v) ? v : bad('Choose a valid date');
const dateOr: Rule = v => isDate(v) ? v : '';
const time: Rule = v => typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? v : '';
const timeOr = (d: string): Rule => v => time(v) || d;
const days: Rule = v => Array.isArray(v) ? [...new Set(v.filter(x => Number.isInteger(x) && x >= 0 && x <= 6))].sort() : [];
export const okId = (v: unknown): v is string => typeof v === 'string' && /^[\w-]{1,60}$/.test(v);
const id: Rule = v => okId(v) ? v : bad('Bad id');
const list = (shape: Record<string, Rule>, max: number): Rule => v => (Array.isArray(v) ? v : []).slice(0, max).map(x => shaped(shape, x));
const slots: Rule = v => Object.fromEntries(SLOT_IDS.map(k => [k, (Array.isArray((v as Record<string, unknown>)?.[k]) ? (v as Record<string, unknown[]>)[k] : []).slice(0, 12).filter((x): x is [string, number] => Array.isArray(x) && okId(x[0])).map(([f, q]) => [f, num(0.25, 20, 1)(q)])]));
export const SLOT_IDS = ['early', 'breakfast', 'desk', 'lunch', 'evening', 'dinner', 'night'];
const steps = list({ id, title: need(160, 'Step'), how: str(600), doneOn: dateOr }, 60);

export const shaped = (shape: Record<string, Rule>, v: unknown): Record<string, unknown> => {
  if (!v || typeof v !== 'object') return bad('Nothing to save');
  return Object.fromEntries(Object.entries(shape).map(([k, r]) => [k, r((v as Record<string, unknown>)[k])]));
};
export const SHAPES: Record<Kind, Record<string, Rule>> = {
  foods: { id, name: need(80, 'Name'), unit: str(40), kcal: num(0, 3000), protein: num(0, 300), carbs: num(0, 500), fat: num(0, 300), cost: num(0, 5000), veg: bool, free: bool },
  menus: { id, name: need(80, 'Name'), veg: bool, order: num(0, 999), slots },
  habits: { id, title: need(120, 'Name'), area: pick('grow', 'eat', 'train', 'study', 'money'), time: timeOr('08:00'), days, minutes: num(1, 600, 10), remind: bool },
  events: { id, title: need(120, 'Title'), date, time, endTime: time, type: pick('event', 'exam', 'college', 'work', 'health', 'holiday'), note: str(500), repeat: pick('none', 'weekly', 'monthly', 'yearly') },
  expenses: { id, date, amount: v => { const n = Number(v); return n > 0 && n < 1e9 ? Math.round(n * 100) / 100 : bad('Enter an amount above zero'); }, category: need(40, 'Category'), note: str(200), type: pick('expense', 'income'), fixed: bool },
  exercises: { id, name: need(80, 'Name'), day: pick('A', 'B', 'C', 'D'), place: pick('home', 'gym'), sets: num(1, 10, 3), lo: num(1, 600, 8), hi: num(1, 600, 12), unit: pick('reps', 'seconds'), cue: str(300), order: num(0, 999) },
  subjects: { id, code: need(20, 'Code'), name: need(120, 'Name'), sem: num(1, 10, 1), credits: num(0, 20), examDate: dateOr, examTime: timeOr('09:30'), internal: num(0, 50, null), target: num(0, 100, 70), result: num(0, 100, null), weight: num(1, 5, 3), color: num(0, 8), lab: bool,
    units: list({ id, title: need(160, 'Unit'), topics: str(800), status: pick(0, 1, 2), minutes: num(10, 600, 60) }, 40), questions: list({ id, text: need(300, 'Question'), ready: bool }, 200), strategy: str(1000), books: str(600), notes: str(20000) },
  tracks: { id, name: need(80, 'Name'), why: str(300), daily: str(300), order: num(0, 999), steps },
  goals: { id, title: need(120, 'Title'), kind: pick('other', 'money', 'weight', 'study'), target: num(0, 1e10), saved: num(0, 1e10), start: date, deadline: dateOr, why: str(400), steps, price: num(0, 1e8), monthlySave: num(0, 1e9), order: num(0, 999) },
  sessions: { id, date, minutes: num(1, 900, 25), area: pick('study', 'grow'), refId: str(60), label: str(120) },
};
export const PROFILE: Record<string, Rule> = {
  name: need(60, 'Name'), about: str(300), sex: pick('male', 'female'), age: num(16, 100, 23), heightCm: num(120, 230, 171), startWeight: num(30, 250, 56), goalWeight: num(30, 250, 61), startDate: date, pace: num(0.1, 0.5, 0.3), activity: num(1.2, 2, 1.5),
  photo: v => typeof v === 'string' && (v === '' || (/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v) && v.length < 400_000)) ? v : bad('That photo could not be used. Try a JPG or PNG.'),
  vegDays: days, waterGoal: num(1000, 6000, 3000), sleepGoal: num(5, 11, 7.5),
  mealTimes: v => Object.fromEntries(SLOT_IDS.map((k, i) => [k, timeOr(['06:30', '08:00', '11:00', '13:00', '17:30', '20:00', '22:15'][i])((v as Record<string, unknown>)?.[k])])),
  place: pick('home', 'gym'), trainTime: timeOr('18:15'), dailyBudget: num(0, 1e6, 100), monthlyIncome: num(0, 1e8), workDays: days, workStart: timeOr('09:00'), workEnd: timeOr('17:00'),
  studyTime: timeOr('20:30'), weekdayStudy: num(0, 720, 135), weekendStudy: num(0, 900, 360), course: str(80), college: str(120), reminders: bool, remindBefore: num(0, 120), theme: pick('auto', 'light', 'dark'),
};
const meal = { id, slot: pick(...SLOT_IDS), foodId: str(60), name: need(80, 'Food'), qty: num(0, 50, 1), kcal: num(0, 10000), protein: num(0, 1000), carbs: num(0, 2000), fat: num(0, 1000), cost: num(0, 10000) };
export const MEALS = list(meal, 40);
const planFood = { id, qty: num(0.25, 20, 1) };
const planEntry = {
  id, kind: pick('meal', 'train', 'study', 'habit', 'event', 'work', 'custom'), title: need(120, 'Plan item'),
  time, sub: str(300), area: pick('eat', 'train', 'study', 'money', 'grow', 'work', 'event'),
  ref: str(60), minutes: num(0, 900), remind: bool, foods: list(planFood, 40),
};
export const PLAN_ITEMS = (v: unknown) => {
  if (!Array.isArray(v) || v.length > 100) return bad('The daily plan must have 100 items or fewer');
  const items = v.map(x => shaped(planEntry, x));
  if (new Set(items.map(x => x.id)).size !== items.length) return bad('Daily plan items must have unique IDs');
  if (items.some(x => x.kind === 'meal' && !SLOT_IDS.includes(String(x.ref)))) return bad('Meal plan items need a valid meal slot');
  return items;
};
export const SETS = list({ r: num(0, 1000), w: num(0, 500) }, 12);
export const DAY_FIELDS: Record<string, Rule> = { sleep: num(0, 16, null), weight: num(30, 250, null), waist: num(40, 200, null), chest: num(50, 200, null), arm: num(15, 80, null), thigh: num(25, 120, null), mood: num(1, 5, null), note: str(4000) };
