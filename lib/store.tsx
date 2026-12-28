'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { AppState, Day, Items, Kind, Meal, PlanEntry, Profile, SetLog } from './types';
import { iso } from './date';
import { emptyDay } from './health';

type DayOp = { op: 'water'; value: number } | { op: 'field'; value: { key: keyof Day; val: number | string | null } } | { op: 'done'; value: { id: string; on: boolean } }
  | { op: 'addMeals'; value: Meal[] } | { op: 'removeMeals'; value: string[] } | { op: 'sets'; value: { id: string; sets: SetLog[] } }
  | { op: 'plan'; value: PlanEntry[] | null };
export interface Toast { id: number; text: string; undo?: () => void; bad?: boolean }
interface Store {
  s: AppState; today: string; now: number;
  save: <K extends Kind>(k: K, item: Items[K][number], msg?: string) => void;
  remove: (k: Kind, id: string, label?: string) => void;
  day: (date: string, change: DayOp) => void;
  profile: (p: Partial<Profile>, msg?: string) => void;
  say: (text: string, undo?: () => void, bad?: boolean) => void;
  reload: () => Promise<void>; toast: Toast | null; clearToast: () => void;
}
const Ctx = createContext<Store | null>(null);
export const useStore = () => useContext(Ctx)!;
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
export async function call<T = object>(url: string, method = 'GET', body?: unknown): Promise<T> {
  let r: Response;
  try { r = await fetch(url, { method, headers: body === undefined && method === 'GET' ? {} : { 'Content-Type': 'application/json' }, body: method === 'GET' ? undefined : JSON.stringify(body ?? {}) }); }
  catch { throw new Error('No connection. Check your internet and try again.'); }
  if (r.status === 401 && !url.endsWith('/auth')) { location.href = '/login'; throw new Error('Please sign in again'); }
  const j = await r.json().catch(() => ({ error: 'The server did not answer properly' }));
  if (!r.ok) throw new Error(j.error || 'Not saved');
  return j;
}
const clockNow = () => { const d = new Date(); return { today: iso(d), now: d.getHours() * 60 + d.getMinutes() }; };

export function applyDay(d: Day, c: DayOp): Day {
  switch (c.op) {
    case 'water': return { ...d, water: Math.max(0, d.water + c.value) };
    case 'field': return { ...d, [c.value.key]: c.value.val };
    case 'done': return { ...d, done: c.value.on ? [...new Set([...d.done, c.value.id])] : d.done.filter(x => x !== c.value.id) };
    case 'addMeals': return { ...d, meals: [...d.meals, ...c.value] };
    case 'removeMeals': return { ...d, meals: d.meals.filter(m => !c.value.includes(m.id)) };
    case 'sets': return { ...d, sets: { ...d.sets, [c.value.id]: c.value.sets } };
    case 'plan': return { ...d, plan: c.value };
  }
}
export function StoreProvider({ children, fallback }: { children: ReactNode; fallback: (error: string | null, retry: () => void) => ReactNode }) {
  const [s, setS] = useState<AppState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const [t, setT] = useState(clockNow);
  const queue = useRef<Promise<unknown>>(Promise.resolve()), latest = useRef<AppState | null>(null), pending = useRef(0);
  useEffect(() => { latest.current = s; }, [s]);
  useEffect(() => {
    const tick = () => setT(o => { const n = clockNow(); return n.now === o.now && n.today === o.today ? o : n; });
    const i = setInterval(tick, 10_000); document.addEventListener('visibilitychange', tick);
    return () => { clearInterval(i); document.removeEventListener('visibilitychange', tick); };
  }, []);
  const reload = useCallback(async () => {
    setError(null);
    try {
      const { state } = await call<{ state: AppState }>(`/api/state?today=${iso(new Date())}`);
      state.days = state.days.map(d => ({ ...emptyDay(d.date), ...d }));
      setS(state);
    } catch (e) { setError((e as Error).message); }
  }, []);
  useEffect(() => { void reload(); }, [reload]);
  const say = useCallback((text: string, undo?: () => void, bad?: boolean) => setToast({ id: Date.now() + Math.random(), text, undo, bad }), []);
  useEffect(() => { if (!toast) return; const i = setTimeout(() => setToast(null), toast.undo || toast.bad ? 6500 : 2600); return () => clearTimeout(i); }, [toast]);
  // Warn before closing the tab while a change is still on its way.
  useEffect(() => { const f = (e: BeforeUnloadEvent) => { if (pending.current) e.preventDefault(); }; addEventListener('beforeunload', f); return () => removeEventListener('beforeunload', f); }, []);
  const send = useCallback((url: string, method: string, body: unknown) => {
    pending.current++;
    queue.current = queue.current.then(() => call(url, method, body)).then(() => { pending.current--; }, e => { pending.current--; say(`Not saved. ${(e as Error).message}`, undefined, true); if (!pending.current) void reload(); });
  }, [reload, say]);

  const api = useMemo(() => {
    const put = <K extends Kind>(k: K, item: Items[K][number]) => {
      setS(o => { if (!o) return o; const list = o[k] as { id: string }[], at = list.findIndex(x => x.id === item.id); return { ...o, [k]: at < 0 ? [...list, item] : list.map(x => x.id === item.id ? item : x) }; });
      send('/api/items', 'PUT', { kind: k, item });
    };
    return {
      save: <K extends Kind>(k: K, item: Items[K][number], msg?: string) => { put(k, item); if (msg) say(msg); },
      remove: (k: Kind, id: string, label = 'Deleted') => {
        const old = (latest.current?.[k] as { id: string }[] | undefined)?.find(x => x.id === id);
        setS(o => o && ({ ...o, [k]: (o[k] as { id: string }[]).filter(x => x.id !== id) }));
        send('/api/items', 'DELETE', { kind: k, id });
        say(label, old && (() => put(k, old as never)));
      },
      day: (date: string, c: DayOp) => {
        setS(o => { if (!o) return o; const at = o.days.findIndex(d => d.date === date); return { ...o, days: at < 0 ? [...o.days, applyDay(emptyDay(date), c)].sort((a, b) => a.date.localeCompare(b.date)) : o.days.map((d, i) => i === at ? applyDay(d, c) : d) }; });
        send('/api/day', 'POST', { date, ...c });
      },
      profile: (p: Partial<Profile>, msg?: string) => { setS(o => o && ({ ...o, profile: { ...o.profile, ...p } })); send('/api/profile', 'PATCH', p); if (msg) say(msg); },
    };
  }, [say, send]);
  const value = useMemo(() => s && ({ s, ...t, ...api, say, reload, toast, clearToast: () => setToast(null) }), [s, t, api, say, reload, toast]);
  if (!value) return <>{fallback(error, reload)}</>;
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
