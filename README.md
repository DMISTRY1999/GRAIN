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

## Visual system (V1.2)
Canvas drawings with no extra runtime dependencies, in light and dark themes.
- `lib/visual/field/forms.ts`: the homepage grain cloud and the forms it organises into (slope, footing, liquefaction, Mohr circle, Mohr–Coulomb and Modified Cam-Clay surfaces in principal stress space).
- `lib/visual/stripes/`: the striped-surface engine (`engine.ts`), the QUEST / LUMEN / CRAFT keyframes (`figures.ts`) and the canvas renderer (`render.ts`).
- `lib/visual/models/`: Mohr–Coulomb, Modified Cam-Clay and Terzaghi equations, checked by tests.
- `components/visual/GrainHero.tsx`, `StripeFigure.tsx`, `PlatformMark.tsx`: the React wrappers. Drawing pauses off-screen and respects reduced motion.
- `components/ThemeToggle.tsx`: light/dark switch; the choice is stored in the browser, and the system setting is the default.
- `npm test` runs the model and figure tests.

## Deployment
Import this repository into Vercel or run `npx vercel` from the project directory. GitHub remote and Vercel deployment require the project owner's authenticated accounts; no credentials or GitHub/Vercel connector are available in this execution environment.

## Placeholders to resolve before public launch
- Official project contact email and owner profile details.
- Approved original homepage mockup asset (not attached in this conversation; current hero illustration is an original SVG approximation).
- Final QUEST/LUMEN/CRAFT components, verified research references, animation media and validated CRAFT downloads.
