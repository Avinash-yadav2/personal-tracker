import { fail, ok, route } from '@/lib/api';
import { PROFILE } from '@/lib/clean';
import { col, db } from '@/lib/db';
export const PATCH = route(async req => {
  const body = await req.json(), keys = Object.keys(body ?? {}).filter(k => Object.hasOwn(PROFILE, k));
  if (!keys.length) return fail('Nothing to save');
  await col(await db(), 'meta').updateOne({ key: 'profile' }, { $set: Object.fromEntries(keys.map(k => [`value.${k}`, PROFILE[k](body[k])])) }, { upsert: true });
  return ok();
});
