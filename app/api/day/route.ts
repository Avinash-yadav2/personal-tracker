import { fail, ok, route } from '@/lib/api';
import { DAY_FIELDS, isDate, MEALS, num, okId, PLAN_ITEMS, SETS } from '@/lib/clean';
import { col, db } from '@/lib/db';
/* One small change per request, so quick taps never overwrite each other. */
export const POST = route(async req => {
  const { date, op, value } = await req.json();
  if (!isDate(date)) return fail('Choose a valid date');
  const days = col(await db(), 'days');
  let update: object | object[] | null = null;
  if (op === 'water') update = [{ $set: { water: { $max: [0, { $add: [{ $ifNull: ['$water', 0] }, num(-6000, 6000)(value)] }] } } }];
  else if (op === 'field' && Object.hasOwn(DAY_FIELDS, value?.key)) update = { $set: { [value.key]: DAY_FIELDS[value.key](value.val) } };
  else if (op === 'done' && okId(value?.id)) update = value.on === true ? { $addToSet: { done: value.id } } : { $pull: { done: value.id } };
  else if (op === 'addMeals') update = { $push: { meals: { $each: MEALS(value) } } };
  else if (op === 'removeMeals' && Array.isArray(value)) update = { $pull: { meals: { id: { $in: value.filter(okId) } } } };
  else if (op === 'sets' && okId(value?.id)) update = { $set: { [`sets.${value.id}`]: SETS(value.sets) } };
  else if (op === 'plan' && (value === null || Array.isArray(value))) update = value === null ? { $unset: { plan: '' } } : { $set: { plan: PLAN_ITEMS(value) } };
  if (!update) return fail('Unknown change');
  await days.updateOne({ date }, update as object, { upsert: true });
  return ok();
});
