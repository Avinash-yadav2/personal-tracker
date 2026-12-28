import { NextResponse, type NextRequest } from 'next/server';
import { COOKIE, valid } from './lib/auth';
export function proxy(req: NextRequest) {
  if (valid(req.cookies.get(COOKIE)?.value)) return NextResponse.next();
  if (req.nextUrl.pathname.startsWith('/api/')) return NextResponse.json({ error: 'Please sign in again' }, { status: 401 });
  return NextResponse.redirect(new URL('/login', req.url));
}
export const config = { matcher: ['/((?!login$|api/auth$|_next/|sw\\.js$|manifest\\.webmanifest$|icon-\\d+\\.png$|favicon\\.ico$).*)'] };
