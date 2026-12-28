'use client';
import { useState } from 'react';
import { Mark } from '@/components/Shell';
import { call } from '@/lib/store';
export default function Login() {
  const [password, setPassword] = useState(''), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  return <main className="boot"><Mark size={72} /><h1>Heft</h1><p className="sub">Your body, studies and money in one place</p>
    <form onSubmit={async e => { e.preventDefault(); setBusy(true); setError(''); try { await call('/api/auth', 'POST', { password }); location.href = '/'; } catch (x) { setError((x as Error).message); setBusy(false); } }}>
      <label className="field"><span>Password</span><input type="password" autoComplete="current-password" autoFocus required value={password} onChange={e => setPassword(e.target.value)} /></label>
      {error && <p className="badtext" role="alert">{error}</p>}<button className="btn" disabled={busy}>{busy ? 'Opening' : 'Open Heft'}</button></form></main>;
}
