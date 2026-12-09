# Kiro

A local-first personal daily-life workspace. The Bug Hunt remains the learning curriculum inside Kiro.

## Features

- Floating Techfest-inspired icon rail on desktop, scrollable mobile bottom dock, violet/mint dark theme, motion with reduced-motion support.
- Home dashboard with habits, sleep, focus, screen time, weekly focus chart, goals, and learning statistics.
- Calendar: true month grid, Sunday–Saturday alignment, month jump, date-specific task dialog, priorities and optional reminder times; CRUD and completion.
- Focus studio: Pomodoro 25/5, 50/10, 52/17, 90/15, custom timer, pause/resume/restart, rest countdown, stopwatch and explicit session logging.
- Learn: 96 concept checks, 40 practice projects and 3 capstones from The Bug Hunt.
- Goals: target dates, high/medium/low priority, milestone notes, progress, overdue indicators and CRUD.
- Journal: dated private entries and CRUD.
- Gym: independent 365-day workout heatmap, current/best streak, dated checklist and weekday labels. Screen-time UI is hidden; previous records remain in backups.
- Money: INR expense ledger, payables, receivables, due dates, settlement, planned purchases this month and next month, categories, monthly totals and CRUD.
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

Records are localStorage data scoped to the browser and website origin. Existing data on the same origin is retained using the original key. Export/import to transfer from another origin or device. No cloud login or cross-device sync. Calendar reminders use local device time and are checked while the application is open; system notifications require browser support and permission. Closed-browser delivery and background push are not implemented. Focus timers use a persisted end time and must be explicitly logged after completion. The streak tracks learning actions, not actual GitHub commits. Multiple simultaneous editing tabs can overwrite changes; use one editing tab. Back up regularly. Backups contain personal information; keep them private.

## Tests

`node tests/smoke.cjs` (Node.js 20+). Mocked-DOM logic checks, not full browser end-to-end or accessibility certification.

## Source

- `index.html`: app shell and icon navigation
- `style.css`: responsive visual system and motion
- `curriculum.js`: unchanged learning curriculum
- `app.js`: existing tracker plus daily life modules and storage migration
- `icons/kiro-32.png`: Kiro favicon; other Kiro PNGs support PWA installation
- `vercel.json`: static deployment configuration

Design your day. Build your future.

## Install Kiro

Use Download in the top header. Chromium browsers can show the native installation prompt when eligible; on iPhone/iPad use Safari → Share → Add to Home Screen. Desktop Chrome and Edge also expose installation through their browser menus. The app uses the existing logo, standalone manifest, 192/512 PNG icons, a maskable icon and an offline app-shell service worker. Initial online load is required. Data stays in the browser; reminders still require the app to be open. Native install and offline behavior should be verified on target devices.

## Projects and mobile layout

Mobile dock: Home, Calendar, Focus, Projects, More. More contains Learn, Goals, Journal, Gym, Money and Settings. Projects is separate from the Bug Hunt curriculum: create and edit personal projects with Ongoing, Working, Future or Completed status, priority, optional deadline, manual progress, repository link, description and milestones. Existing records are preserved; all projects are included in local backups. No cloud sync or new background push is included.

## Tech Radar

News is available from the header, desktop rail and mobile More menu. The Vercel `/api/news` function collects TechCrunch RSS (including India), GitHub Blog, OpenAI News and Hacker News via the Algolia public search API. No API key or paid subscription is needed. It caches a daily briefing in regional Runtime Cache, refreshed on demand or by the daily 01:00 UTC cron (06:30 IST, Hobby scheduling may run up to 59 minutes later). The cache is ephemeral; browsers preserve their last successful briefing for offline viewing. Only source titles, dates, links and permitted TechCrunch feed thumbnails are displayed. HN dates are submission dates. Older stories are labeled. No guaranteed number of fresh articles, AI summaries, or closed-app push notifications. Bookmarks, opened history and project/calendar additions stay local. Run `npm install` and `npm test` for tests; use Vercel dev for the API locally.

The collector checks media fields and embedded feed images, prioritizes fresh stories, and may include older, clearly dated items to fill missing categories. Reading history retains opened article metadata even after a daily refresh.

### News photo and refresh behavior

Tech Radar uses publisher feed images where provided and a fixed catalog of Pexels-licensed, topic-matched photographs otherwise. These are explicitly labeled illustrative, not photos of the reported event. The allowlisted `/api/news-photo?id=...` route serves 720px optimized photographs through Vercel caching, and the service worker caches successful same-origin photo responses (bounded to 40). The direct Pexels CDN is a fallback; a local illustration remains if both fail. License: https://www.pexels.com/license/. Source photo pages: https://www.pexels.com/photo/40049040/ , https://www.pexels.com/photo/9028874/ , https://www.pexels.com/photo/8294554/ , https://www.pexels.com/photo/9301316/ , https://www.pexels.com/photo/7888760/ , https://www.pexels.com/photo/8278868/ , https://www.pexels.com/photo/37088158/ , https://www.pexels.com/photo/31723766/ , https://www.pexels.com/photo/40824576/ , https://www.pexels.com/photo/34803966/ , https://www.pexels.com/photo/34803999/ , https://www.pexels.com/photo/6804613/ , https://www.pexels.com/photo/6755077/ , https://www.pexels.com/photo/37052613/ , https://www.pexels.com/photo/1448561/ , https://www.pexels.com/photo/5380603/ , https://www.pexels.com/photo/19226354/ , https://www.pexels.com/photo/37605911/ , https://www.pexels.com/photo/5473311/ , https://www.pexels.com/photo/36169770/
Manual Refresh requests a new server collection at most every five minutes; the daily cron remains configured. Refresh can be delayed by upstream outages or rate limits.

Daily editorial briefing: article cards and details show brief publisher RSS descriptions (up to 25 words), not copied article bodies. Hacker News-only entries show actual submission/engagement metadata when no publisher preview exists. Know More links to the original source. Photos have no text overlays; provenance appears below. Trending ranks recent stories with observed Hacker News points/comments; Latest sorts chronologically. Older stories appear only when no fresh items exist and are labeled. Daily cron remains 01:00 UTC, manual refresh retains a five-minute cooldown.

Detailed news explanations: View More shows What happened, Why it matters and How it works / context for matching briefings. Eight initial source-grounded editorial briefings are included. Data is served from /api/news-briefings and cached locally. Unavailable explanations retain a source link without inventing content.

Daily GitHub Actions CPU inference uses open-weight Qwen2.5-1.5B-Instruct and publicly accessible original source pages; no paid inference API or API key is required. The collector respects robots rules, rejects nonpublic DNS addresses, pins the public address, does not follow redirects and skips identified restricted sources. Only original summaries are published. Scheduled at 01:45 UTC (07:15 IST), subject to GitHub runner availability; first execution needs verification. AI output is clearly labeled and can be inaccurate. Inaccessible articles retain the source link.

## Kiro interface

Responsive cyberpunk dashboard, real local data, seven-segment timer, fullscreen or immersive fallback, optional Web Audio feedback and supported Screen Wake Lock. Existing local-storage key and backup schema are unchanged. No cloud metrics are simulated. Browser/OS policies may restrict sound, fullscreen and wake lock. Existing news backend remains unchanged.

## Crystal identity and workspace launcher

Kiro uses the approved purple crystal artwork cropped above the lettering (resampled for web/PWA icons). The manifest id and all local storage keys are unchanged. The desktop and mobile layouts use a quieter purple palette and grouped, searchable More workspaces; all eleven existing routes remain available. New icon filenames and service-worker cache version help refresh installed apps. Existing installation icons may need an OS/browser refresh or reinstall; export a backup first. Full physical-device testing is still required.

## Minimal fullscreen focus and completion feedback

Fullscreen contains only the countdown and a low-contrast, focusable exit control; Escape and exit return to normal Focus Studio without cancelling the timer. Pause/restart/log/cancel remain available outside fullscreen. The compact desktop rail restores stacked icons and labels; mobile dock and searchable More remain. Web Audio provides local distinct completion cues for tasks, gym, learning, projects, goals, milestones, money checklist and focus/stopwatch sessions. Completion cues run only on newly completed records after successful persistence; a timer alarm is remembered locally to reduce repeats. Sound on/off applies throughout. Audio requires browser interaction and may not run while suspended or closed; no background audio guarantee. Storage keys for existing data remain unchanged.

## Date-driven analytics dashboard

The home dashboard includes a Monday–Sunday date strip, previous/next week, Today, and a native date picker. Tasks, focus logs, gym, expenses and journals are filtered by the selected local calendar date. Quick task creation uses that date; Open calendar opens the full editor on that day. Weekly chart uses recorded focus minutes, not illustrative metrics. Learning mastery is cumulative: 96 concepts + 43 projects, with skill-level progress and links into the existing curriculum. Projects/goals, live timer and latest news are explicitly current data, not reconstructed historical snapshots. Current data schema, PWA identity, sound and fullscreen behavior are unchanged.

### Panda identity

Text-free panda mascot recreated from the supplied reference, with warm ivory and graphite styling. Five resampled PNG assets support browser favicon, iOS, Android and maskable PWA icons. Existing application name, manifest identity, local-storage keys, routes and functionality are unchanged; the service worker cache version is updated. The selected application name is Kiro.

## Kiro branding

The website title, navigation, notification text, installation guidance, manifest name and short name now use Kiro. The panda artwork and theme remain unchanged. Historical storage keys, cache namespaces, notification tags, deployment URL, curriculum name and manifest ID are intentionally retained for compatibility. A different deployment origin has separate local data; export and import a backup to use a preview with existing records.

## Gym Studio

Editable Monday–Sunday training split (default: chest/triceps, back/biceps, legs, rest, shoulders/core, full body, rest), original animated schematic front/back muscle highlighting, date-specific workout overrides and exercise checklists, independent gym attendance and existing streaks. Monthly weight goals store an explicit starting and target weight, optional daily kg weigh-ins, directional progress, remaining amount, chart and editable/deletable records. Each month has independent goals; historical data is retained. Existing localStorage and backup format remain compatible; older backups initialize new fitness fields. The illustrative map is not medical or measured activation data. No exercise prescriptions or automatic health assessments.

## Anatomy and high-resolution brand artwork

`anatomy.js` contains original curved, bilateral SVG artwork (not a third-party asset or medical model). Workout plans specify primary and secondary regions; exercise lists and persisted fitness schema are unchanged. The mascot is an original vector redraw of the supplied panda reference, not an AI upscale: `branding/logo.svg`, transparent and dark 4096×4096 PNG masters, and size-specific PNG renders. The PNGs use a compact indexed palette and direct vector contour rasterization, not Lanczos downscaling. `/branding/` is excluded via `.vercelignore` and is never in the offline shell. The new splash uses external JS, session-scoped browser display, a 1.2–3 second load window and a CSS fail-safe. No device-specific iOS startup-image assets are included. Android can use its native manifest splash. Legacy icons are retained temporarily for stale offline clients.

## ClaudeUI spacious layout

The palette and existing storage key are unchanged. The existing workspace record now accepts optional `settings.sidebarPinned` (older backups default to false). Desktop rail expands on hover, keyboard focus or pin; mobile dock shows Home, Calendar, Focus, Gym and More. More doubles as a searchable command palette with Ctrl/Cmd+K and a header search button. Quick actions open the existing day planner, focus controls and weight editor. Journal, goals, expense, money and fitness entry forms are moved into native dialogs on mobile, not duplicated. Calendar keeps compact monthly counts, a full collapsible week preview, and a floating add-task button. Date, notification controls and all eleven routes remain accessible. Decorative unused orbit/avatar-related markup is not added. Existing immersive clock and splash are unchanged. Rollback branch: `rollback-pre-ClaudeUI` (pre-redesign source); use a new revert commit on main if rollback is needed, rather than force-pushing.

UI verification is provided in `.github/workflows/ui-check.yml` and `tests/ui-browser.cjs`: npm test, Chromium responsive navigation, actual mobile form / calendar / command interactions, overflow and console-error checks, plus a Lighthouse accessibility audit. Playwright and Lighthouse are CI-only tools, not production dependencies.

## Wheel dock and reliability

Mobile wheel dock includes all eleven pages; scroll settles before routing, with muted-aware local tick audio and optional vibration. Header search retains install and workspace commands. Desktop navigation remains unchanged. Recovery preserves unreadable workspace data and locks writes; if the recovery copy cannot be saved, replacement is blocked until storage can preserve the original. Native dialogs confirm destructive changes. Storage persistence is best effort; the last-export date records when a backup download was initiated, not confirmed saved. Updates show a reload prompt, not an automatic reload. Selection/context-menu prevention is best effort and does not prevent browser tools or OS actions. Existing reminder limitation remains: Kiro must be open. Legacy CSS layers remain where removing them could change unrelated screens; wheel rules are scoped in one final block.

## Blog Studio

Journal is now Blog (`#blog`; old `#journal` links redirect). Existing journal records are retained under the original storage key and array, with optional status, category, tags, pin and update timestamp fields. Legacy entries are treated as privately published. Drafts, filtering, reading view, basic safe Markdown formatting, individual Markdown export, and existing JSON backups are supported. Published means completed locally, not posted to the internet. No cloud sync or public publishing is included.
