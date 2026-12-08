import type { Config } from 'tailwindcss';
const config: Config = { content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'], theme: { extend: { colors: { ink:'#252b2d', slateblue:'#718895', sage:'#aab5a9', paper:'#fbfbf9', line:'#e3e6e3' }, fontFamily: { sans:['Arial','Helvetica','sans-serif'], serif:['Georgia','Times New Roman','serif'] } } }, plugins: [] };
export default config;
