import { addDays, addMonths } from '../date.ts';
import type { CalEvent, Habit, Items, Profile } from '../types.ts';
import { FOODS, MENUS } from './food.ts';
import { EXERCISES } from './training.ts';
import { SUBJECTS } from './study.ts';
import { GOALS, TRACKS } from './grow.ts';

export const defaultProfile = (today: string): Profile => ({
  name: 'Avinash', photo: '', about: '', sex: 'male', age: 23, heightCm: 171, startWeight: 56, goalWeight: 61, startDate: today, pace: 0.3, activity: 1.5,
  vegDays: [2, 4, 6], waterGoal: 3000, sleepGoal: 7.5,
  mealTimes: { early: '06:30', breakfast: '08:00', desk: '11:00', lunch: '13:00', evening: '17:30', dinner: '20:00', night: '22:15' },
  place: 'home', trainTime: '18:15', dailyBudget: 100, monthlyIncome: 0,
  workDays: [1, 2, 3, 4, 5], workStart: '09:00', workEnd: '17:00',
  studyTime: '20:30', weekdayStudy: 135, weekendStudy: 360,
  course: 'MCA, AKTU', college: '', reminders: true, remindBefore: 0, theme: 'auto',
});
const ALL = [0, 1, 2, 3, 4, 5, 6];
const h = (id: string, title: string, area: Habit['area'], time: string, minutes: number, days = ALL, remind = true): Habit => ({ id, title, area, time, minutes, days, remind });
export const HABITS: Habit[] = [
  h('wake', 'Wake up, drink 2 glasses of water', 'eat', '06:15', 5),
  h('speak', 'Speak English aloud', 'grow', '19:15', 10),
  h('spend', 'Write down today’s spending', 'money', '21:45', 3, ALL, false),
  h('plan3', 'Write tomorrow’s three tasks', 'grow', '22:00', 5, ALL, false),
  h('sleep', 'Phone away, lights off', 'eat', '22:45', 5),
  h('review', 'Weekly review and measurements', 'grow', '11:00', 20, [0]),
];
const ev = (id: string, title: string, date: string, type: CalEvent['type'], repeat: CalEvent['repeat'] = 'none', note = ''): CalEvent => ({ id, title, date, time: '', endTime: '', type, note, repeat });
export const EVENTS: CalEvent[] = [
  ev('h-ny', 'New Year’s Day', '2027-01-01', 'holiday', 'yearly'), ev('h-rep', 'Republic Day', '2027-01-26', 'holiday', 'yearly'),
  ev('h-ind', 'Independence Day', '2027-08-15', 'holiday', 'yearly'), ev('h-gan', 'Gandhi Jayanti', '2026-10-02', 'holiday', 'yearly'), ev('h-xmas', 'Christmas', '2026-12-25', 'holiday', 'yearly'),
];
export const seedItems = (today: string): Items => {
  // New installs after the first exam season keep the subjects but start without stale exam dates.
  const subjects = SUBJECTS.map(s => ({ ...s, examDate: s.examDate && s.examDate >= today ? s.examDate : '' }));
  const leave = subjects.some(s => s.examDate) ? [ev('leave', 'Apply for exam leave at work', addDays(today, 1), 'work', 'none', 'Papers are 9:30 am to 12:30 pm, during office hours. Attach the date sheet.')] : [];
  return { foods: FOODS, menus: MENUS, habits: HABITS, events: [...EVENTS, ...leave], expenses: [], exercises: EXERCISES, subjects, tracks: TRACKS, goals: GOALS(today, addDays(addMonths(today, 7), -1)), sessions: [] };
};
