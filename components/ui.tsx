'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Check, Minus, Plus, X } from 'lucide-react';
import { DOW } from '@/lib/date';

export const inr = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;
export const pct = (n: number) => `${Math.round(n * 100)}%`;

export function Panel({ title, sub, aside, children, className = '' }: { title?: ReactNode; sub?: ReactNode; aside?: ReactNode; children?: ReactNode; className?: string }) {
  return <section className={`panel ${className}`}>{title && <header><div><h2>{title}</h2>{sub && <p className="sub">{sub}</p>}</div>{aside}</header>}{children}</section>;
}
export function Tabs({ items, value }: { items: [string, string][]; value: string }) {
  const router = useRouter(), path = usePathname();
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { const b = box.current, t = b?.querySelector<HTMLElement>('[aria-selected=true]'); if (b && t) b.scrollLeft = t.offsetLeft - b.offsetLeft - 40; }, [value]);
  return <div className="tabs" role="tablist" ref={box}>{items.map(([id, label], i) => <button key={id} role="tab" aria-selected={value === id} onClick={() => router.replace(i ? `${path}?tab=${id}` : path, { scroll: false })}>{label}</button>)}</div>;
}
export const useTab = (first: string) => useSearchParams().get('tab') ?? first;
export function Seg<T extends string>({ items, value, onChange, label }: { items: [T, string][]; value: T; onChange: (v: T) => void; label: string }) {
  return <div className="seg" role="group" aria-label={label}>{items.map(([id, l]) => <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)}>{l}</button>)}</div>;
}
export function Chk({ on, label, onClick, tone = '' }: { on: boolean; label: string; onClick: () => void; tone?: string }) {
  return <button type="button" role="checkbox" aria-checked={on} aria-label={label} className={`chk ${tone}`} onClick={onClick}><Check size={17} strokeWidth={3} /></button>;
}
export function Meter({ label, value, max, text, tone = '' }: { label: string; value: number; max: number; text: string; tone?: string }) {
  return <div className={`meter ${tone}`}><div><b>{label}</b><span>{text}</span></div><div className="bar" role="progressbar" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={Math.round(max)}><i style={{ width: `${Math.min(100, max ? value / max * 100 : 0)}%` }} /></div></div>;
}
export function Stat({ label, children }: { label: string; children: ReactNode }) { return <div><p className="big">{children}</p><p className="sub">{label}</p></div>; }
export function Empty({ children, action }: { children: ReactNode; action?: ReactNode }) { return <div className="empty"><p>{children}</p>{action}</div>; }

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null), close = useRef(onClose), down = useRef(false);
  close.current = onClose;
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = ''; if (d.open) d.close(); }; }, []);
  return (
    <dialog ref={ref} aria-label={title} onCancel={e => { e.preventDefault(); close.current(); }}
      onPointerDown={e => { down.current = e.target === ref.current; }} onClick={e => { if (e.target === ref.current && down.current) close.current(); }}>
      <div className="sheet"><header><h2>{title}</h2><button className="icon" type="button" onClick={onClose} aria-label="Close"><X size={21} /></button></header><div className="scroll">{children}</div></div>
    </dialog>
  );
}
export function Field({ label, hint, wide, children }: { label: string; hint?: string; wide?: boolean; children: ReactNode }) {
  return <label className={`field ${wide ? 'wide' : ''}`}><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>;
}
export function NumStep({ value, onChange, step, min = 0, max = 9999, label, digits = 1 }: { value: number; onChange: (n: number) => void; step: number; min?: number; max?: number; label: string; digits?: number }) {
  const [text, setText] = useState<string | null>(null);
  const set = (n: number) => { setText(null); onChange(Math.min(max, Math.max(min, Math.round(n * 100) / 100))); };
  return <div className="stepper"><button type="button" onClick={() => set(value - step)} aria-label={`Less ${label}`}><Minus size={19} /></button>
    <input className="inp" inputMode="decimal" aria-label={label} value={text ?? value.toFixed(digits)} onFocus={e => e.target.select()} onChange={e => { const t = e.target.value.replace(',', '.'); setText(t); const n = parseFloat(t); if (Number.isFinite(n) && n >= min && n <= max) onChange(n); }} onBlur={() => setText(null)} />
    <button type="button" onClick={() => set(value + step)} aria-label={`More ${label}`}><Plus size={19} /></button></div>;
}
export function DaysPicker({ value, onChange, label }: { value: number[]; onChange: (v: number[]) => void; label: string }) {
  return <div className="days" role="group" aria-label={label}>{[1, 2, 3, 4, 5, 6, 0].map(d => <button key={d} type="button" aria-pressed={value.includes(d)} onClick={() => onChange(value.includes(d) ? value.filter(x => x !== d) : [...value, d].sort())}>{DOW[d]}</button>)}</div>;
}
export function Switch({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return <label className="switch"><span>{label}{hint && <small>{hint}</small>}</span><input type="checkbox" role="switch" checked={checked} onChange={e => onChange(e.target.checked)} /></label>;
}

export function Bars({ data, aim, unit, tone, label, fmt = n => String(Math.round(n)) }: { data: { x: string; label: string; v: number }[]; aim?: number; unit: string; tone: string; label: string; fmt?: (n: number) => string }) {
  const [hot, setHot] = useState<number | null>(null);
  const W = 520, H = 170, top = 12, base = 146, left = 4;
  const max = Math.max(aim ?? 0, ...data.map(d => d.v), 1) * 1.08, step = (W - left) / data.length, w = Math.min(24, step - 2), y = (v: number) => base - v / max * (base - top);
  const every = Math.ceil(data.length / 8);
  return (
    <div className={`chart ${tone}`} onPointerLeave={() => setHot(null)}>
      {hot !== null && <div className="tip" style={{ left: `${Math.min(86, Math.max(14, (left + step * (hot + .5)) / W * 100))}%` }}>{data[hot].label}: {fmt(data[hot].v)} {unit}</div>}
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${label}. ${data.map(d => `${d.label} ${fmt(d.v)}`).join(', ')}`}>
        <line className="grid" x1={0} x2={W} y1={base} y2={base} />
        {data.map((d, i) => { const cx = left + step * (i + .5), h = base - y(d.v), r = Math.min(4, h, w / 2); return <g key={d.x} onPointerEnter={() => setHot(i)} onPointerDown={() => setHot(i)}>
          <rect x={cx - step / 2} y={0} width={step} height={H} fill="transparent" />
          {d.v > 0 && <path className="col" opacity={hot === null || hot === i ? 1 : .55} d={`M${cx - w / 2} ${base}v${-(h - r)}q0 ${-r} ${r} ${-r}h${w - 2 * r}q${r} 0 ${r} ${r}v${h - r}z`} />}
          {i % every === 0 && <text x={cx} y={H - 6} textAnchor="middle">{d.x}</text>}</g>; })}
        {!!aim && <g pointerEvents="none"><line className="aim" x1={0} x2={W} y1={y(aim)} y2={y(aim)} /><text x={W} y={y(aim) - 5} textAnchor="end">Target {fmt(aim)}</text></g>}
      </svg>
    </div>
  );
}
