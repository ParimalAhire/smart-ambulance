# Smart Ambulance: project instructions

A clickable prototype for our System Design jury (Group 6, course 2304411T). Built from scratch in this folder.

## Read before working
1. `docs/PROJECT_SPEC.md`: what to build. The single source of truth.
2. `docs/DESIGN.md`: how each screen looks.
3. `docs/SAMPLE_DATA.md`: the data to use.

If they conflict, PROJECT_SPEC wins. Do not look for or copy from any older project.

## What this is
- A front-end prototype with sample data. No backend, database, Docker, real login, SMS, push or GPS.
- Never describe it as a working or deployed system, in code comments, README or on screen.

## Stack
React 18, TypeScript (strict), Vite, Tailwind CSS, React Router, Zustand for shared state, Leaflet with OpenStreetMap, lucide-react icons, Vitest. Add nothing else without a reason you state.

## Structure
- `src/domain/`: states, transitions, priority, duplicate and timer rules. Plain TypeScript, no React, unit tested.
- `src/store/`: one shared store. Sync between browser tabs so roles see each other's changes.
- `src/data/`: sample data.
- `src/i18n/`: en, hi, mr.
- `src/components/`: shared UI.
- `src/screens/{caller,driver,dispatcher,hospital,family}/`: one file per screen, named by ID (`C03Home.tsx`).

## Rules
- Build only the screens and features in the spec. No admin, simulation or settings pages.
- No forms in the emergency path.
- No visible string outside `src/i18n/`. No raw enum values on screen.
- Change request state only through the domain transition function.
- Caller, driver and family screens fit 390 px without sideways scroll. Staff screens are designed for 1440 px.
- Run typecheck, tests and build before calling a step done. Look at each screen you change with a screenshot.
- Never say something works unless you ran it.
- Commit after each phase.

## Commands
`npm install`, `npm run dev`, `npm run typecheck`, `npm test`, `npm run build`
