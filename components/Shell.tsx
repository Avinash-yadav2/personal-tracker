'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Bell, BookOpen, CalendarDays, ChartNoAxesCombined, Dumbbell, House, IndianRupee, Menu, Sprout, Target, UserRound } from 'lucide-react';
import { StoreProvider, useStore } from '@/lib/store';
import { clock, mins, toTime } from '@/lib/date';
import { timeline } from '@/lib/today';
import { EditorProvider } from './Editor';
import { Empty, Sheet } from './ui';

export const NAV = [['/', 'Today', House], ['/body', 'Body', Dumbbell], ['/study', 'Study', BookOpen], ['/money', 'Money', IndianRupee], ['/calendar', 'Calendar', CalendarDays], ['/goals', 'Goals', Target], ['/grow', 'Growth', Sprout], ['/progress', 'Progress', ChartNoAxesCombined], ['/profile', 'Profile', UserRound]] as const;
export const Mark = ({ size = 30 }: { size?: number }) => <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden><path d="M9 3h14l7 12-7 14H9L2 15z" fill="var(--brand)" /><path d="M8.5 20a9 9 0 0 1 15 0" fill="none" stroke="#f3faf6" strokeWidth="2.6" strokeLinecap="round" /><path d="M16 21.500l4.300-10" stroke="#f5b021" strokeWidth="2.8" strokeLinecap="round" /></svg>;
const Logo = () => <div className="logo"><Mark /> Heft</div>;

export function useReminders() {
  const { s, today, now } = useStore();
  return useMemo(() => !s.profile.reminders ? [] : timeline(s, today, today).filter(e => e.remind && e.time).map(e => ({ ...e, at: Math.max(0, mins(e.time) - s.profile.remindBefore) })).sort((a, b) => a.at - b.at).map(e => ({ ...e, due: e.at <= now })), [s, today, now]);
}
export const canNotify = () => typeof window !== 'undefined' && 'Notification' in window && 'serviceWorker' in navigator;

function Reminders() {
  const { today, now, say } = useStore(), list = useReminders();
  const seen = useRef<Set<string> | null>(null);
  useEffect(() => { if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {}); }, []);
  useEffect(() => {
    const key = `heft-sent-${today}`;
    try { seen.current = new Set(JSON.parse(localStorage.getItem(key) ?? '[]')); } catch { seen.current ??= new Set(); }
    // Only the last 10 minutes ring. Older ones wait in the bell, so opening the app late is quiet.
    for (const r of list) if (r.due && !r.done && now - r.at < 10 && !seen.current!.has(r.id)) {
      seen.current!.add(r.id);
      try { for (const k of Object.keys(localStorage)) if (k.startsWith('heft-sent-') && k !== key) localStorage.removeItem(k); localStorage.setItem(key, JSON.stringify([...seen.current!])); } catch { /* private mode: reminders still show once per visit */ }
      if (canNotify() && Notification.permission === 'granted') navigator.serviceWorker.ready.then(w => w.showNotification(r.title, { body: r.sub || `Planned for ${clock(r.time)}`, tag: r.id, icon: '/icon-192.png', badge: '/icon-192.png' })).catch(() => say(r.title));
      else say(`${clock(r.time)}: ${r.title}`);
    }
  }, [list, today, now, say]);
  return null;
}
export function TopBar({ title, sub }: { title: string; sub?: string }) {
  const { s, now } = useStore(), list = useReminders(), [open, setOpen] = useState(false), late = list.filter(r => r.due && !r.done), next = list.filter(r => !r.due).slice(0, 5);
  return (
    <div className="top"><div><h1>{title}</h1>{sub && <p>{sub}</p>}</div>
      <button className="icon" onClick={() => setOpen(true)} aria-label={`Reminders, ${late.length} waiting`}><Bell size={22} />{late.length > 0 && <span className="badge">{late.length}</span>}</button>
      <Link href="/profile" className="avatar" aria-label="Profile">{s.profile.photo ? <img src={s.profile.photo} alt="" /> : s.profile.name[0]}</Link>
      {open && <Sheet title="Reminders" onClose={() => setOpen(false)}>
        {!s.profile.reminders && <p className="sub">Reminders are off. Turn them on in Profile.</p>}
        {late.length > 0 && <><h3>Waiting</h3>{late.map(r => <div className={`row ${r.area}`} key={r.id}><span className="dot" /><div className="body"><b>{r.title}</b></div><span className="sub">{clock(r.time)}</span></div>)}</>}
        {next.length > 0 && <><h3 className="mt">Coming up</h3>{next.map(r => <div className={`row ${r.area}`} key={r.id}><span className="dot" /><div className="body"><b>{r.title}</b></div><span className="sub">{clock(toTime(r.at))}</span></div>)}</>}
        {s.profile.reminders && !late.length && !next.length && <Empty>Nothing left for today{now > 1200 ? '. Sleep well.' : '.'}</Empty>}
        <p className="mt"><Link className="link" href="/profile?tab=reminders" onClick={() => setOpen(false)}>Reminder settings</Link></p>
      </Sheet>}
    </div>
  );
}
function Frame({ children }: { children: ReactNode }) {
  const { s, toast, clearToast } = useStore(), path = usePathname(), [menu, setMenu] = useState(false);
  const cur = (h: string) => (h === '/' ? path === '/' : path.startsWith(h)) ? 'page' as const : undefined;
  useEffect(() => {
    const m = matchMedia('(prefers-color-scheme: dark)'), set = () => { document.documentElement.dataset.theme = s.profile.theme === 'auto' ? (m.matches ? 'dark' : 'light') : s.profile.theme; try { localStorage.setItem('heft-theme', s.profile.theme); } catch { /* not essential */ } };
    set(); m.addEventListener('change', set); return () => m.removeEventListener('change', set);
  }, [s.profile.theme]);
  useEffect(() => setMenu(false), [path]);
  return (
    <div className="app">
      <nav className="side" aria-label="Main"><Logo />{NAV.map(([h, l, I], i) => <span key={h} style={i === 8 ? { marginTop: 'auto' } : undefined}><Link href={h} aria-current={cur(h)}><I size={20} />{l}</Link></span>)}</nav>
      <main className="main">{children}</main>
      <nav className="bottom" aria-label="Main">{NAV.slice(0, 4).map(([h, l, I]) => <Link key={h} href={h} aria-current={cur(h)}><I size={23} />{l}</Link>)}<button onClick={() => setMenu(true)} aria-current={NAV.slice(4).some(n => cur(n[0])) ? 'page' : undefined}><Menu size={23} />More</button></nav>
      {menu && <Sheet title="More" onClose={() => setMenu(false)}><nav className="menu">{NAV.slice(4).map(([h, l, I]) => <Link key={h} href={h} onClick={() => setMenu(false)}><I size={22} />{l}</Link>)}</nav></Sheet>}
      {toast && <div className={`toast ${toast.bad ? 'bad' : ''}`} role="status"><span>{toast.text}</span>{toast.undo && <button onClick={() => { toast.undo!(); clearToast(); }}>Undo</button>}</div>}
      <Reminders />
    </div>
  );
}
export function Shell({ children }: { children: ReactNode }) {
  return <StoreProvider fallback={(error, retry) => <div className="boot"><Mark size={64} />{error ? <><p style={{ maxWidth: 420 }}>{error}</p><button className="btn" onClick={retry}>Try again</button></> : <p className="sub">Loading your day</p>}</div>}><EditorProvider><Frame>{children}</Frame></EditorProvider></StoreProvider>;
}
