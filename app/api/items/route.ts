import { fail, ok, route } from '@/lib/api';
import { okId, shaped, SHAPES } from '@/lib/clean';
import { col, db, KINDS } from '@/lib/db';
import type { Kind } from '@/lib/types';
const kindOf = (k: unknown) => KINDS.includes(k as Kind) ? k as Kind : null;
export const PUT = route(async req => {
  const { kind, item } = await req.json(), k = kindOf(kind);
  if (!k) return fail('Unknown list');
  const doc = shaped(SHAPES[k], item);
  await col(await db(), k).replaceOne({ id: doc.id }, doc, { upsert: true });
  return ok();
});
export const DELETE = route(async req => {
  const { kind, id } = await req.json(), k = kindOf(kind);
  if (!k || !okId(id)) return fail('Unknown item');
  await col(await db(), k).deleteOne({ id });
  return ok();
});
