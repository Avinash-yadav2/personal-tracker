import { NextResponse, type NextRequest } from 'next/server';
import { BadInput } from './clean.ts';
export const ok = (data: object = {}) => NextResponse.json({ ok: true, ...data }, { headers: { 'Cache-Control': 'no-store' } });
export const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });
/** Wraps a route: JSON only (which also blocks cross-site form posts), and readable errors. */
export const route = (fn: (req: NextRequest) => Promise<Response>) => async (req: NextRequest) => {
  try {
    if (req.method !== 'GET' && !req.headers.get('content-type')?.startsWith('application/json')) return fail('Send JSON', 415);
    return await fn(req);
  } catch (e) {
    if (e instanceof BadInput) return fail(e.message);
    if (e instanceof SyntaxError) return fail('Could not read that request');
    console.error(e);
    const m = String((e as Error)?.message);
    if (/MONGODB_URI/.test(m)) return fail(m, 500);
    if (/auth|ServerSelection|ECONNREFUSED|ENOTFOUND|querySrv/i.test(`${(e as Error)?.name} ${m}`)) return fail('The database did not answer. Check your MongoDB connection string and Network Access in Atlas.', 503);
    return fail('Something went wrong on the server', 500);
  }
};
