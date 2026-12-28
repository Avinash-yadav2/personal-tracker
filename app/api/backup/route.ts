import { fail, ok, route } from '@/lib/api';
import { BadInput, DAY_FIELDS, isDate, MEALS, num, okId, PLAN_ITEMS, PROFILE, SETS, shaped, SHAPES } from '@/lib/clean';
import { col, db, KINDS, seed } from '@/lib/db';
import { seedItems } from '@/lib/seed';
import type { Kind } from '@/lib/types';
type Row = Record<string, unknown>;
const rows = (v: unknown, name: string): Row[] => { if (!Array.isArray(v) || v.length > 50_000) throw new BadInput(`This backup has no ${name}`); return v; };
/** Restore a downloaded backup, or put one starter list back. Everything is checked before anything is replaced. */
export const POST = route(async req => {
  const { action, kind, state, today } = await req.json(), d = await db();
  if (action === 'defaults') {
    if (!KINDS.includes(kind) || !isDate(today)) return fail('Unknown list');
    await seed(d, kind, seedItems(today)[kind as Kind]);
    return ok();
  }
  if (action !== 'restore' || !state?.profile) return fail('This is not a Heft backup file');
  const profile = shaped(PROFILE, state.profile);
  const lists = KINDS.map(k => [k, rows(state[k], k).map(x => shaped(SHAPES[k], x))] as const);
  const days = rows(state.days, 'days').filter(x => isDate(x.date)).map(x => ({
    date: x.date, water: num(0, 20000)(x.water), meals: MEALS(x.meals), done: (Array.isArray(x.done) ? x.done : []).filter(okId),
    plan: x.plan === undefined || x.plan === null ? null : PLAN_ITEMS(x.plan),
    sets: Object.fromEntries(Object.entries(x.sets ?? {}).filter(([k]) => okId(k)).map(([k, v]) => [k, SETS(v)])),
    ...Object.fromEntries(Object.entries(DAY_FIELDS).map(([k, r]) => [k, r(x[k])])),
  }));
  for (const [k, list] of [...lists, ['days', days] as const]) {
    const key = k === 'days' ? 'date' : 'id', c = col(d, k), docs = list as Row[];
    if (docs.length) await c.bulkWrite(docs.map(x => ({ replaceOne: { filter: { [key]: x[key] }, replacement: x, upsert: true } })));
    await c.deleteMany({ [key]: { $nin: docs.map(x => x[key]) } });
  }
  await col(d, 'meta').updateOne({ key: 'profile' }, { $set: { value: profile } }, { upsert: true });
  return ok();
});
