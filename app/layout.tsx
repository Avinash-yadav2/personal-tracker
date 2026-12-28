import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import '@fontsource-variable/red-hat-display';
import '@fontsource-variable/red-hat-text';
import './globals.css';
export const metadata: Metadata = { title: 'Heft', description: 'Your personal coach for weight, study, money and growth', robots: { index: false, follow: false }, icons: { icon: '/icon-192.png', apple: '/icon-192.png' }, appleWebApp: { capable: true, title: 'Heft', statusBarStyle: 'default' } };
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: [{ media: '(prefers-color-scheme: light)', color: '#eef3ef' }, { media: '(prefers-color-scheme: dark)', color: '#0c1814' }] };
const early = `try{var t=localStorage.getItem('heft-theme')||'auto';document.documentElement.dataset.theme=t==='auto'?(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):t}catch(e){}`;
export default function Root({ children }: { children: ReactNode }) {
  return <html lang="en" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: early }} /></head><body>{children}</body></html>;
}
