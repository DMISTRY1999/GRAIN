'use client';
import {Moon, Sun} from 'lucide-react';
import {useEffect, useState} from 'react';

type Theme = 'light' | 'dark';
const KEY = 'grain-theme';

/** Runs before first paint (inlined in <head>) so the page never flashes the wrong theme. */
export const themeScript = `(function(){try{var t=localStorage.getItem('${KEY}');if(t!=='light'&&t!=='dark')t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';document.documentElement.dataset.theme=t}catch(e){document.documentElement.dataset.theme='light'}})()`;

export default function ThemeToggle({className = ''}: {className?: string}) {
  const [theme, setTheme] = useState<Theme | null>(null);
  useEffect(() => { setTheme(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'); }, []);
  const next: Theme = theme === 'dark' ? 'light' : 'dark';
  return (
    <button type="button" className={`theme-toggle ${className}`} aria-label={`Switch to ${next} mode`} title={`Switch to ${next} mode`}
      onClick={() => { document.documentElement.dataset.theme = next; try { localStorage.setItem(KEY, next); } catch {} setTheme(next); }}>
      {theme === 'dark' ? <Sun size={15} strokeWidth={1.4} /> : <Moon size={15} strokeWidth={1.4} />}
    </button>
  );
}
