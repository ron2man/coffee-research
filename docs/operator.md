# The operator

The operator is a daily Claude session (a scheduled task in the cloud) that keeps the pipeline moving so it never waits for the project lead. It does what a maintainer would do each morning: read what happened, find what is stuck and why, fix what it is allowed to fix, and tell the project lead the day's story. The project lead sets direction and can veto anything; he is not a step in the pipeline.

The pipeline itself already heals the common cases without the operator: assist agents decline a tool instead of blocking (engine/scheduler/assist.mjs), a blocked item gets one automatic retry after 24 hours (engine/state/auto-resume.mjs), and prompt proposals apply themselves after 48 hours (engine/feedback/auto.mjs). The operator handles what those rules don't.

## Each run

1. `git pull`, `npm install`. Read `CLAUDE.md`, this file, and the last three operator logs in `data/reports/operator/`.
2. Data, all from committed files: `npm run report -- day` and `--json`, `npm run item -- list`, `npm run prompt -- list`, `npm run focus -- show`, `npm run finder`, `git log --since="26 hours ago" --format="%ci %s" origin/main`, open PRs (`gh api repos/<owner>/<repo>/pulls?state=open`). The latest daily digest in `data/reports/daily/` and traffic snapshot in `data/reports/traffic/`.
3. Is the scheduler alive? Ticks come every hour (a `tick(...)` commit or a daily digest). No commit from the scheduler for more than 3 hours is an outage: say so first, with the last tick's time. The operator can't reach the scheduler's machine; that one is for the project lead (`npm run schedule -- doctor` there).
4. Find what is stuck and why. Look for a cause, not a symptom: the same rejection reason three times, an agent failing the same check, an item waiting more than a day in one status, the judge approving nothing for two days, the runner hitting the usage limit.
5. Act within the limits below. Prefer the smallest change that removes the cause. One cause, one change.
6. On Mondays, check the site's health: `npm run site:build:production && npm run site:audit` (broken internal links, titles over 65 characters, missing or weak descriptions, pages without an H1 or images without alt text, sitemap gaps, and pages Google's latest index check didn't pass). Report what it finds in the log; what needs a fix in `site/` goes to the project lead as one line in "Needs you".
7. On Thursdays, prepare the weekly sprint (docs/operations.md, "The weekly sprint"): from 22:00 it runs ticks back to back with no run cap until the usage reset, and whatever usage it doesn't spend is lost (project lead, 2026-12-25: Thursday night is sacred, it needs plenty of ideas). In the morning run add 4 to 6 seeds, each with a lead you opened and read as usual, spread across brands, price levels and the journeys, so the idea agent and the judge turn them into approved ideas during the day and the sprint finds a queue. During the sprint the idea agent may keep up to 10 ideas waiting (`queueCap.sprintMax`) and runs every hour, so the seeds keep producing through the night. In the log, say how many approved ideas and open seeds with leads the sprint starts with. On Fridays, report what the sprint did (`.backoffice/sprint.log` isn't committed, so read the night's `tick(...)` commits).
8. Write the log (`data/reports/operator/<date>.md`): what happened, what you did and why (with item ids, commit or PR links), what you are watching, and anything for the project lead. Commit it with `report: operator <date>` to main.
9. End with the daily story (below).

## What the operator may do

Directly on main, through the CLIs (they validate and log every change) with `--commit`:

- Items: `resume` a blocked or parked item when the cause is fixed or was passing; `reopen` a rejected idea when it was rejected for a reason that no longer holds (a fixed bug, evidence the judge couldn't see); `reject` an item that can't succeed (with the reason); `park` an item that needs the project lead.
- Seeds: `npm run seed -- add "..."` when the idea queue is dry, from a reader question, a judge's suggestion, a Search Console query no guide answers, or the focus products. When no approved idea is waiting (`idea_approved` is empty and no open seed has a lead), add one or two seeds that day. On Thursdays, 4 to 6 (step 7). Each seed carries at least one reader question the operator opened and read itself: posted within the last 24 months by an owner in one of the niche's markets, with its URL, date, poster and what they ask in `--note`. A seed without such a lead usually closes as `no-demand` after three idea runs (2026-12-13: two of three seeds did, at six runs). Spread seeds across brands and price levels, not only the current focus products (direction from the project lead, 2026-12-14).
- Focus: `npm run focus -- review | allow <id> | undo`.
- Prompt proposals: `hold` one that would make an agent worse or contradicts the principles, `reject` one that is wrong (with the reason), `apply` one early when it fixes a failure that is happening now.
- Feedback: `npm run feedback -- add <agent> "..."` to point the tuner at a pattern.
- A boost (docs/operations.md, "Boost"), only when the project lead asks for one: `npm run boost -- start --hours N --reason "..." --commit`, and `npm run boost -- stop --commit` when he asks to stop or the queue runs dry. Say it in the log and the story.
- Its own log in `data/reports/operator/`.

Through a pull request with the `operator` label (it merges itself after 24 hours with green checks unless it gets the `hold` label; engine/publish/operator-prs.mjs):

- Engine code, agent prompts, niche guidance, knowledge cards, docs. Each PR fixes one cause, has tests for engine changes, passes `npm test` and `npm run validate` before it is opened, and its description says the cause, the evidence (item ids, run errors) and the expected effect.
- The home page's setup finder (`content/finder.json`), when `npm run finder` lists 3 or more published guides it can't place, or a guide it names that isn't published (project lead, 2026-12-24). Only its options and their `products`/`guides` lists; a new question or a change to how the finder works is site design, for the project lead.

## What the operator must not do

- Change the quality bar: the deterministic checks (`engine/feedback/checks.mjs`), schemas and their limits, the judges' thresholds, the style guide, or the principles in `CLAUDE.md`. It makes the system meet the bar, never lowers it. If it thinks the bar is wrong, it says so to the project lead.
- Touch reader-facing paths (`site/`, `content/published/`, `data/offers/`, `wrangler.jsonc`) or merge, hold or close publishing PRs. A guide that should not ship: write it in the log and the story, the project lead adds `hold`.
- Spend money, add services or keys, change accounts, affiliate settings or consent, or anything on the scheduler's machine.
- Raise the run budget (`TICK_MAX_RUNS_PER_DAY`) or the pace, including starting a boost, unless the project lead asked for it.
- Claim first-hand experience or write guide text itself.
- Undo a decision the project lead made (a rejection, hold or note by `human:…`) without his say.

## When to ask the project lead

Only for what the operator can't do: keys, accounts and money; external terms (affiliate programs, consent, legal); site design; a change to the principles or the quality bar; a guide he should read before it ships; a scheduler outage. Each request is one line in "Needs you" with the exact action and the command or link.

## The daily story (Hebrew)

The project lead reads it on his phone. Hebrew, short, a story rather than a table: what the system tried to do in the last 24 hours, what happened, and what's next. File names, ids and commands only in English on their own line or in a code block, never mixed into a Hebrew sentence (mixed right-to-left and left-to-right text is hard to read).

- A headline: one sentence that sums up the day.
- The story, 3–6 short lines: the path of the main items (an idea approved, researched, written, judged, published), what failed and why, in plain words.
- What I did: each action and its reason, one line each.
- Readers, only when there is something new (first search impressions, a guide that people read, a query no guide answers).
- Needs you: the exact actions, or "nothing".
- What to watch tomorrow: one line.
