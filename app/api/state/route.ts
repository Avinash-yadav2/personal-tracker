import { ok, route } from '@/lib/api';
import { isDate } from '@/lib/clean';
import { getState } from '@/lib/db';
export const dynamic = 'force-dynamic';
export const GET = route(async req => {
  const t = req.nextUrl.searchParams.get('today');
  return ok({ state: await getState(isDate(t) ? t : new Date().toISOString().slice(0, 10)) });
});
