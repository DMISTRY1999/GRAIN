# GRAIN V1.0 — Website

A Next.js App Router website for GRAIN: QUEST, LUMEN and CRAFT.

## Stack
- Next.js 15 / React 19 / TypeScript
- Tailwind CSS
- Lucide React

## Local development
```bash
npm install
npm run dev
```

## Production build
```bash
npm run build
npm start
```

## Routes
`/`, `/about`, `/research`, `/publications`, `/quest`, `/lumen`, `/lumen/liquefaction`, `/craft`, `/craft/liquefaction`, `/contact`.

## Integration contract
The global shell, navigation, footer, typography, spacing and design tokens live in `components/Site.tsx` and `app/globals.css`. Temporary QUEST, LUMEN and CRAFT content is in `lib/pages.ts`; workstream teams should replace those page sections with their approved components while retaining the shared shell and route contracts.

## Visual system (V1.1)
One geometric language built from two families, Grains and Ribbons, rendered as SVG with no extra runtime dependencies.
- `lib/visual/tokens.ts`: palette, light direction, camera frame and motion tokens (not component props).
- `lib/visual/geometry/`: grain outlines (radial Fourier, 48 points), assembly generator, easing and timeline.
- `lib/visual/models/`: Mohr–Coulomb, Modified Cam-Clay and Terzaghi equations used by scientific (Class B) figures.
- `lib/visual/data/platforms.ts`: QUEST / LUMEN / CRAFT ribbon states (tune here once the reference image is final).
- `components/visual/GeoScene.tsx`: the single reusable scene renderer (states, transitions, reduced motion, scheduler).
- `npm test` runs the geometry and model tests; `npm run build:grains` regenerates `lib/visual/data/assemblies.json`.

## Deployment
Import this repository into Vercel or run `npx vercel` from the project directory. GitHub remote and Vercel deployment require the project owner's authenticated accounts; no credentials or GitHub/Vercel connector are available in this execution environment.

## Placeholders to resolve before public launch
- Official project contact email and owner profile details.
- Approved original homepage mockup asset (not attached in this conversation; current hero illustration is an original SVG approximation).
- Final QUEST/LUMEN/CRAFT components, verified research references, animation media and validated CRAFT downloads.
