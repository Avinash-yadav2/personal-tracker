import { MongoClient, type Db, type Document } from 'mongodb';
import { defaultProfile, seedItems } from './seed/index.ts';
import type { AppState, Items, Kind, Profile } from './types.ts';

const g = globalThis as unknown as { _heft?: Promise<Db> };
export function db(): Promise<Db> {
  const uri = process.env.MONGODB_URI;
  if (!uri) return Promise.reject(new Error('MONGODB_URI is missing. Run "npm run setup" or add it to .env.local.'));
  g._heft ??= new MongoClient(uri, { serverSelectionTimeoutMS: 8000 }).connect().then(async c => {
    const d = c.db(process.env.MONGODB_DB || undefined);
    await Promise.all([
      col(d, 'days').createIndex({ date: 1 }, { unique: true }),
      col(d, 'login_attempts').createIndex({ key: 1 }, { unique: true }),
      ...KINDS.map(k => col(d, k).createIndex({ id: 1 }, { unique: true })),
    ]);
    return d;
  }).catch(e => { g._heft = undefined; throw e; });
  return g._heft;
}
/** Every collection starts with heft_, so an older app can share the same database safely. */
export const col = (d: Db, name: string) => d.collection<Document>('heft_' + name);
export const KINDS: Kind[] = ['foods', 'menus', 'habits', 'events', 'expenses', 'exercises', 'subjects', 'tracks', 'goals', 'sessions'];

export async function getState(today: string): Promise<AppState> {
  const d = await db(), meta = col(d, 'meta');
  // The seed flag is written last and every row is an upsert, so an interrupted first run finishes on the next load.
  const ready = await meta.findOne({ key: 'seeded' });
  if (!ready) {
    const items = seedItems(today);
    for (const k of KINDS) await seed(d, k, items[k]);
    await meta.updateOne({ key: 'profile' }, { $setOnInsert: { value: defaultProfile(today) } }, { upsert: true });
    await meta.updateOne({ key: 'seeded' }, { $set: { value: today } }, { upsert: true });
  }
  const [profile, days, ...lists] = await Promise.all([
    meta.findOne({ key: 'profile' }), col(d, 'days').find({}, { projection: { _id: 0 } }).sort({ date: 1 }).toArray(),
    ...KINDS.map(k => col(d, k).find({}, { projection: { _id: 0 } }).toArray()),
  ]) as [Document | null, Document[], ...Document[][]];
  const items = Object.fromEntries(KINDS.map((k, i) => [k, lists[i]])) as unknown as Items;
  return { profile: { ...defaultProfile(today), ...(profile?.value as Profile) }, days: days as unknown as AppState['days'], ...items };
}
export async function seed(d: Db, k: Kind, rows: { id: string }[]) {
  if (rows.length) await col(d, k).bulkWrite(rows.map(r => ({ updateOne: { filter: { id: r.id }, update: { $setOnInsert: r }, upsert: true } })));
}
