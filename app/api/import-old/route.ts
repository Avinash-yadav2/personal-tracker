import { ok, route } from '@/lib/api';
import { DAY_FIELDS, isDate, num, shaped, SHAPES } from '@/lib/clean';
import { col, db } from '@/lib/db';
/** Copies weights, sleep, measurements, notes, water and expenses from the old Logbook app. The old data is not changed. */
export const POST = route(async () => {
  const d = await db();
  // The old app stored its data in a database called "growth", or in whichever one its connection string named.
  const names = [...new Set(['growth', d.databaseName, 'test'])];
  let old = d;
  for (const n of names) { const c = d.client.db(n); if (await c.collection('days').countDocuments({}, { limit: 1 }) || await c.collection('expenses').countDocuments({}, { limit: 1 })) { old = c; break; } }
  const days = (await old.collection('days').find({}).toArray()).filter(x => isDate(x.date));
  const spend = (await old.collection('expenses').find({}).toArray()).flatMap(x => { try { return [shaped(SHAPES.expenses, { fixed: false, ...x, category: x.category || 'Other' })]; } catch { return []; } });
  const fields = Object.fromEntries(['weight', 'sleep', 'waist', 'chest', 'arm', 'mood', 'note'].map(k => [k, DAY_FIELDS[k]]));
  if (days.length) await col(d, 'days').bulkWrite(days.flatMap(x => [
    { updateOne: { filter: { date: x.date }, update: { $setOnInsert: { date: x.date } }, upsert: true } },
    // Only fill gaps: anything already logged in Heft stays.
    ...Object.entries({ ...fields, water: num(0, 20000) }).filter(([k]) => x[k]).map(([k, r]) => ({ updateOne: { filter: { date: x.date, [k]: { $in: [null, 0, ''] } }, update: { $set: { [k]: r(x[k]) } } } })),
  ]));
  if (spend.length) await col(d, 'expenses').bulkWrite(spend.map(x => ({ updateOne: { filter: { id: x.id }, update: { $setOnInsert: x }, upsert: true } })));
  return ok({ days: days.length, expenses: spend.length });
});
