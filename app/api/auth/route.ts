import { fail, ok, route } from '@/lib/api';
import { checkPassword, configured, COOKIE, newToken } from '@/lib/auth';
import { col, db } from '@/lib/db';
const base = { httpOnly: true, sameSite: 'lax' as const, path: '/' };
export const POST = route(async req => {
  if (!configured()) return fail('Set APP_PASSWORD and AUTH_SECRET first. Run "npm run setup".', 500);
  const { password } = await req.json(), tries = col(await db(), 'login_attempts'), now = Date.now(), slot = `login-${Math.floor(now / 900_000)}`;
  // One owner, one counter: 10 attempts per 15 minutes for the whole app.
  const row = await tries.findOneAndUpdate({ key: slot }, { $inc: { n: 1 } }, { upsert: true, returnDocument: 'after' });
  if ((row?.n ?? 0) > 10) return fail('Too many attempts. Try again in 15 minutes.', 429);
  if (!checkPassword(password)) return fail('Wrong password', 401);
  await tries.deleteMany({ key: /^login-/ });
  const t = newToken()!, res = ok();
  res.cookies.set(COOKIE, t.value, { ...base, maxAge: t.maxAge, secure: req.nextUrl.protocol === 'https:' || req.headers.get('x-forwarded-proto') === 'https' });
  return res;
});
export const DELETE = route(async () => { const res = ok(); res.cookies.set(COOKIE, '', { ...base, maxAge: 0 }); return res; });
