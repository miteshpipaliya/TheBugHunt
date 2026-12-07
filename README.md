# mitdev — Personal OS

A local-first personal daily-life workspace. The Bug Hunt remains the learning curriculum inside mitdev.

## Features

- Floating Techfest-inspired icon rail on desktop, scrollable mobile bottom dock, violet/mint dark theme, motion with reduced-motion support.
- Home dashboard with habits, sleep, focus, screen time, weekly focus chart, goals, and learning statistics.
- Planner: dated tasks with create, edit, complete and delete.
- Routine: recurring custom habits, date-based checklists, wellbeing log (sleep, water, exercise, mood, reflection).
- Focus studio: persistent countdown, explicit completion logging, manual sessions and recent history.
- Learn: 96 concept checks, 40 practice projects and 3 capstones from The Bug Hunt.
- Goals: target dates, progress and CRUD.
- Journal: dated private entries and CRUD.
- Screen: manual app usage with monthly ranking and totals.
- Money: INR expense ledger, categories, monthly totals and CRUD.
- Settings: JSON export, validated restore, reset and older Bug Hunt backup compatibility.

## Local development

```sh
git clone https://github.com/miteshpipaliya/TheBugHunt.git
cd TheBugHunt
python -m http.server 8000
```

Open http://localhost:8000. No dependency install or build needed.

## Vercel

Static site, framework Other, repository root, no build/install command, output directory root. `vercel.json` supplies static settings and security headers. When connected to the GitHub project, Vercel's Git integration deploys main pushes to production and non-production branches as previews.

## Privacy and storage

Records are localStorage data scoped to the browser and website origin. Existing data on the same origin is retained using the original key. Export/import to transfer from another origin or device. No cloud login, cross-device sync, automatic phone screen-time collection or background timer notifications. Focus timers use a persisted end time and must be explicitly logged after completion. The streak tracks learning actions, not actual GitHub commits. Multiple simultaneous editing tabs can overwrite changes; use one editing tab. Back up regularly. Backups contain personal information; keep them private.

## Tests

`node tests/smoke.cjs` (Node.js 20+). Mocked-DOM logic checks, not full browser end-to-end or accessibility certification.

## Source

- `index.html`: app shell and icon navigation
- `style.css`: responsive visual system and motion
- `curriculum.js`: unchanged learning curriculum
- `app.js`: existing tracker plus daily life modules and storage migration
- `icon.svg`: mitdev favicon
- `vercel.json`: static deployment configuration

Design your day. Build your future.
