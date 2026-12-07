# THE BUG HUNT

**Build. Break. Understand.**

A personal, project-based engineering workspace matching The Bug Hunt field manual.

## Start

No dependencies, build step, paid hosting, or backend account required.

```sh
git clone https://github.com/miteshpipaliya/TheBugHunt.git
cd TheBugHunt
python -m http.server 8000
```

Open http://localhost:8000 in a modern browser. On Windows, use `py -m http.server 8000` if necessary.

## Publish on GitHub Pages

In repository Settings → Pages, select **Deploy from a branch**, choose **main** and **/(root)**, and save. Open the published URL displayed in Settings after deployment completes. No personal records are committed or published.

## Features

- Eight subject sections, 96 concept checks, 40 practice missions and three capstones.
- Project requirements and acceptance tests, section and overall progress.
- 365-day activity heatmap, current and longest learning streak.
- Daily dated tasks with create, edit, delete and completion.
- Dated private journal entries with create, read, edit and delete.
- Manual screen-time logs per app and date, monthly total, app ranking and daily average.
- JSON export and validated restore, reset with confirmation.
- Responsive dark interface, no third-party scripts or runtime dependencies.

## Storage and privacy

This is a single-user, local-first static website. All records live in browser localStorage, scoped to the browser profile and website origin. There is no login, cloud database, automatic phone screen-time collection, or cross-device sync. Back up regularly, especially before switching browsers or hosts. Do not share backup files publicly. Concurrent edits from different tabs may overwrite one another; use one editing tab.

The activity heatmap records learning actions, not GitHub commits. A streak can include yesterday if today is not yet active. Screen-time totals are manually entered and average only over days with logs.

## Files

- `index.html` — app shell
- `style.css` — responsive design system
- `curriculum.js` — shared curriculum data
- `app.js` — rendering, validation, persistence and interactions
- `tests/smoke.cjs` — logic smoke tests using a mocked DOM

Run smoke tests: `node tests/smoke.cjs` (Node.js 20+). These are logic-level tests, not full browser end-to-end or accessibility certification.

## Learning method

Check concepts only after an independent explanation and example. Complete missions after passing their tests. The handbook is an extended curriculum; finishing 43 projects in 30 days is not required. Prioritize understanding over completion speed.

The three final capstones are TaskFlow, FinTrack and MessPass.
