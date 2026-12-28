import type { AppState, Profile, Subject } from './types.ts';
import { addDays, diffDays } from './date.ts';

export const upcomingExams = (subjects: Subject[], today: string) => subjects.filter(s => s.examDate && s.examDate >= today).sort((a, b) => (a.examDate + a.examTime).localeCompare(b.examDate + b.examTime));
/** Exam season runs from 21 days before the first paper until the last one. */
export function examSeason(subjects: Subject[], date: string) {
  const next = upcomingExams(subjects, date)[0];
  return !!next && diffDays(date, next.examDate) <= 21;
}
export const readiness = (s: Subject) => {
  const u = s.units.length ? s.units.reduce((a, x) => a + x.status / 2, 0) / s.units.length : 0;
  if (!s.questions.length) return u;
  return u * 0.7 + s.questions.filter(q => q.ready).length / s.questions.length * 0.3;
};
export interface Block { subjectId: string; code: string; title: string; minutes: number; kind: 'learn' | 'practice' | 'revise'; unitId?: string; color: number }
export interface PlanDay { date: string; exam: Subject[]; blocks: Block[]; minutes: number }

/** Working days follow the profile's study time. Exam days keep the afternoon for the next paper. */
export const capacity = (p: Profile, date: string, exam: boolean) => exam ? 150 : p.workDays.includes(new Date(date + 'T12:00').getDay()) ? p.weekdayStudy : p.weekendStudy;

/**
 * Plans every remaining unit before its own exam. The day before a paper is kept for revision and a past paper.
 * Hard subjects are mixed in early; if that would push any unit past its exam, it falls back to earliest exam first.
 */
export function examPlan(s: Pick<AppState, 'profile' | 'subjects'>, today: string): { days: PlanDay[]; unplaced: Block[] } {
  const exams = upcomingExams(s.subjects, today);
  if (!exams.length) return { days: [], unplaced: [] };
  const mixed = build(s.profile, exams, today, true);
  return mixed.unplaced.length ? build(s.profile, exams, today, false) : mixed;
}
function build(p: Profile, exams: Subject[], today: string, mix: boolean) {
  const last = exams.at(-1)!.examDate;
  const queue = new Map(exams.map(e => [e.id, e.units.filter(u => u.status === 0).map((u): Block => ({ subjectId: e.id, code: e.code, title: u.title, minutes: u.minutes, kind: 'learn', unitId: u.id, color: e.color }))]));
  const days: PlanDay[] = [];
  for (let date = today; date <= last; date = addDays(date, 1)) {
    const sitting = exams.filter(e => e.examDate === date), tomorrow = exams.filter(e => e.examDate === addDays(date, 1));
    let room = capacity(p, date, sitting.length > 0);
    const day: PlanDay = { date, exam: sitting, blocks: [], minutes: 0 };
    const put = (b: Block) => { day.blocks.push(b); day.minutes += b.minutes; room -= b.minutes; };
    const open0 = exams.some(e => e.examDate > date && queue.get(e.id)!.length);
    for (const e of tomorrow) {
      const m = Math.max(45, Math.min(150, Math.floor(room / tomorrow.length * (open0 ? 0.6 : 1) / 15) * 15));
      put({ subjectId: e.id, code: e.code, title: 'Revise every unit, then one past paper', minutes: m, kind: 'revise', color: e.color });
    }
    let used: string | null = null;
    while (room >= 30) {
      const open = exams.filter(e => e.examDate > date && queue.get(e.id)!.length);
      if (!open.length) break;
      let pick = open[0];
      if (mix && day.blocks.length % 2 === 0) pick = [...open].sort((a, b) => b.weight * queue.get(b.id)!.length - a.weight * queue.get(a.id)!.length)[0];
      if (mix && pick.id === used && open.length > 1) pick = open.find(e => e.id !== used)!;
      const q = queue.get(pick.id)!, b = q[0];
      if (b.minutes > room + 15) {
        // Split a long unit over two days rather than leave time unused.
        if (room < 40) break;
        put({ ...b, title: b.title.replace(/ \(part 2\)$/, '') + ' (part 1)', minutes: Math.floor(room / 5) * 5 });
        q[0] = { ...b, title: b.title.replace(/ \(part 2\)$/, '') + ' (part 2)', minutes: b.minutes - day.blocks.at(-1)!.minutes };
        break;
      }
      put(b); q.shift(); used = pick.id;
    }
    // Spare time goes to written practice for the nearest paper.
    const near = exams.find(e => e.examDate > date);
    if (room >= 40 && near && !tomorrow.length) put({ subjectId: near.id, code: near.code, title: 'Write answers to likely questions', minutes: Math.min(120, Math.floor(room / 15) * 15), kind: 'practice', color: near.color });
    days.push(day);
  }
  return { days, unplaced: [...queue.values()].flat() };
}
export const needInExam = (s: Subject, goal: number) => {
  const outOf = s.lab ? 50 : 70, inside = s.internal ?? (s.lab ? 35 : 22);
  const floor = s.lab ? 25 : 21;
  return { outOf, need: Math.max(floor, goal - inside), assumed: s.internal === null };
};
export const studied = (s: Pick<AppState, 'sessions'>, date: string, area: 'study' | 'grow' = 'study') => s.sessions.filter(x => x.date === date && x.area === area).reduce((a, x) => a + x.minutes, 0);
