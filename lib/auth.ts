import { createHmac, createHash, timingSafeEqual } from 'node:crypto';
export const COOKIE = 'heft_session';
const LIFE = 60 * 60 * 24 * 60;
const key = () => {
  const { AUTH_SECRET: secret, APP_PASSWORD: password } = process.env;
  if (!secret || secret.length < 24 || !password) return null;
  return createHash('sha256').update(`${secret}\0${password}`).digest(); // changing the password signs every device out
};
const sign = (exp: number, k: Buffer) => createHmac('sha256', k).update(`heft.${exp}`).digest('base64url');
const same = (a: string, b: string) => { const x = createHash('sha256').update(a).digest(), y = createHash('sha256').update(b).digest(); return timingSafeEqual(x, y); };
export const configured = () => !!key();
export const newToken = () => { const k = key(); if (!k) return null; const exp = Math.floor(Date.now() / 1000) + LIFE; return { value: `${exp}.${sign(exp, k)}`, maxAge: LIFE }; };
export function valid(token?: string) {
  const k = key(); if (!k || !token) return false;
  const [exp, sig] = token.split('.');
  return Number(exp) > Date.now() / 1000 && !!sig && same(sig, sign(Number(exp), k));
}
export const checkPassword = (p: unknown) => typeof p === 'string' && !!process.env.APP_PASSWORD && same(p, process.env.APP_PASSWORD);
