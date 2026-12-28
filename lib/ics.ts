import type { AppState } from './types.ts';
import { addDays, clock, mins, toTime, weekday } from './date.ts';
import { SLOTS } from './seed/food.ts';
const esc = (s: string) => s.replace(/[\\;,]/g, m => '\\' + m).replace(/\n/g, '\\n');
const D = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
/** A calendar file with alarms, so the phone's own calendar rings even when this app is closed. */
export function buildIcs(s: AppState, today: string) {
  const p = s.profile, out = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Heft//EN', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Heft reminders'];
  const at = (d: string, t: string) => d.replaceAll('-', '') + 'T' + t.replace(':', '') + '00';
  const add = (id: string, title: string, date: string, time: string, minutes: number, rule: string, alarms: number[], note = '') => {
    const end = mins(time) + minutes;
    out.push('BEGIN:VEVENT', `UID:${id}@heft`, `DTSTAMP:${at(today, '00:00')}Z`, `DTSTART:${at(date, time)}`, `DTEND:${at(end >= 1440 ? addDays(date, 1) : date, toTime(end))}`, `SUMMARY:${esc(title)}`, ...(note ? [`DESCRIPTION:${esc(note)}`] : []), ...(rule ? [`RRULE:${rule}`] : []),
      ...alarms.flatMap(a => ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(title)}`, `TRIGGER:-PT${a}M`, 'END:VALARM']), 'END:VEVENT');
  };
  const weekly = (id: string, title: string, time: string, minutes: number, days: number[]) => {
    if (!days.length || !time) return;
    let d = today; while (!days.includes(weekday(d))) d = addDays(d, 1);
    add(id, title, d, time, minutes, days.length === 7 ? 'FREQ=DAILY' : `FREQ=WEEKLY;BYDAY=${days.map(x => D[x]).join(',')}`, [p.remindBefore]);
  };
  const all = [0, 1, 2, 3, 4, 5, 6];
  SLOTS.forEach(x => weekly('meal-' + x.id, `Eat: ${x.label.toLowerCase()}`, p.mealTimes[x.id], 20, all));
  weekly('train', 'Workout or walk', p.trainTime, 45, all);
  weekly('study', 'Study', p.studyTime, 60, p.workDays);
  s.habits.filter(h => h.remind).forEach(h => weekly('habit-' + h.id, h.title, h.time, h.minutes, h.days));
  s.subjects.filter(x => x.examDate >= today && x.examDate).forEach(x => add('exam-' + x.id, `${x.code} exam`, x.examDate, x.examTime, 180, '', [1440, 120], `${x.name}. Starts ${clock(x.examTime)}. Reach 30 minutes early.`));
  s.events.filter(e => e.time && (e.repeat !== 'none' || e.date >= today)).forEach(e => add('ev-' + e.id, e.title, e.date, e.time, e.endTime ? Math.max(15, mins(e.endTime) - mins(e.time)) : 30, e.repeat === 'none' ? '' : `FREQ=${e.repeat.toUpperCase()}`, [Math.max(15, p.remindBefore)], e.note));
  out.push('END:VCALENDAR');
  // The format wants lines of 75 octets or less, continued with a space.
  return out.flatMap(l => { const r: string[] = []; let line = ''; for (const ch of l) { if (new TextEncoder().encode(line + ch).length > 73) { r.push(line); line = ' '; } line += ch; } r.push(line); return r; }).join('\r\n') + '\r\n';
}
export const download = (name: string, text: string, type: string) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
