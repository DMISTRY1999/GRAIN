import type {Metadata} from 'next';
import './globals.css';
import {PageFrame} from '@/components/Site';
import {themeScript} from '@/components/ThemeToggle';
export const metadata:Metadata={title:{default:'GRAIN — Geotechnical Research, Applications & Intelligence Network',template:'%s | GRAIN'},description:'A connected scientific ecosystem for research, visualisation and computational engineering.'};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{__html:themeScript}}/></head><body><PageFrame>{children}</PageFrame></body></html>}
