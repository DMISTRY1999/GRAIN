/** Regenerates lib/visual/data/assemblies.json. Run: npm run build:grains */
import {writeFileSync} from 'node:fs';
import {buildAssemblies} from '../lib/visual/geometry/assembly.ts';

const out = new URL('../lib/visual/data/assemblies.json', import.meta.url);
writeFileSync(out, JSON.stringify(buildAssemblies()) + '\n');
console.log('wrote', out.pathname);
