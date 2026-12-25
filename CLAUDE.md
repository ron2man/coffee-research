# CLAUDE.md

This repo is being rebuilt per [rebuild-spec.md](rebuild-spec.md). It's an autonomous research and content system: it finds what coffee lovers struggle with, researches it, and publishes content a person would send to a friend. Read the spec before structural changes. Work milestone by milestone (spec section 12). At the end of each milestone, run the checks, update `docs/learnings.md`, and summarise what changed and what is still uncertain.

## Layout

- `engine/` is niche-agnostic code. **No coffee strings** (a test enforces this; fixtures and tests are exempt).
  - `state/`: item store (`data/items/<id>.json`), status machine, JSON Schema validation, niche loader.
  - `scheduler/tick.mjs`: one deterministic tick. Picks the highest-priority runnable agent, runs it once, validates, applies status changes and logs them to `.backoffice/runs.jsonl`. One tick per checkout at a time (`.backoffice/tick.lock`). Schedule state is committed in `data/scheduler/state.json`.
  - `runner/`: runner abstraction (`fake` for tests; `claude.mjs` runs `claude -p` with read-only tools, a JSON Schema for the output, and refuses API-key auth).
  - `state/item-cli.mjs`: human actions on items (resume, reject, park, reopen). `state/knowledge.mjs`: card validation; `state/validate-knowledge.mjs` checks every card.
  - `publish/`: the publishing pull request (`requestPublish`) and the passed → published sync each tick.
  - `scheduler/assist.mjs`: assist agents work on an item without changing its status: the toolsmith (tools for a briefed item), the diagrammer (a briefed guide's numbered figure, before its first draft; skips when there's nothing physical to point at; on idle ticks also a figure for an already-published guide from its claims file, which goes out in its own `Figure: <slug>` PR, at most 10 open, `engine/state/figure-retrofit.mjs`, `engine/publish/figure-prs.mjs`) and the illustrator (a passed guide's own drawing; its publishing PR waits for it).
  - `focus/`: the live focus (`data/focus/state.json`): a weekly deterministic review retires covered products and adds the best catalog candidate by demand probe. `report/`: daily run digests (`data/reports/daily/`), daily GA4 + Search Console snapshots (`data/reports/traffic/`, `niche.json` `reporting`), a weekly Google index check (`data/reports/index/`) and the weekly report.
  - Drawings for published guides: on idle ticks the illustrator also draws a published guide that has no drawing of its own (no frontmatter `image`); it goes out in its own `Drawing: <slug>` PR (frontmatter `image` set, words unchanged), at most 10 open, merging like a figure PR. `engine/state/illustration-retrofit.mjs`, `engine/publish/figure-prs.mjs`.
  - Search titles for published guides: on idle ticks the `retitler` assist agent rewrites a published guide's `seoTitle` and `description` when Search Console shows it on positions 4–20 with at least 5 impressions in 28 days (not again for 45 days); only those two frontmatter lines change, in its own `Search title: <slug>` PR, at most 5 open, merging like a figure PR. `engine/state/search-refresh.mjs`.
  - `feedback/`: deterministic checks on every output (`checks.mjs`), the feedback store, the critic/tuner loop, and `cli.mjs` (`npm run feedback`, `npm run prompt`). Agents `critic` and `tuner` review outputs and propose prompt changes; a proposal applies itself after a 48-hour veto window if the engine contract tests pass and the files are unchanged since (`auto.mjs`), unless a human holds or rejects it.
  - `agents/<name>/`: `agent.json` (mode, input status, outcomes → statuses, caps), `artifact.schema.json`, `fixtures/valid.json` + `fixtures/invalid.json`, and `prompt.md` once written. Agents get read-only tools only; the tick writes every file from their validated output, and any file an agent changes itself fails the run.
- `niches/coffee/`: `niche.json` (categories, markets, sellers, disclosures), `style.md`, and `agents/<agent>.md` niche guidance appended to that agent's prompt. Engine prompts stay niche-agnostic; coffee specifics go here.
- `knowledge/<category>/<product>.md`: product cards (evidence layer, schemaVersion 1, see `knowledge/README.md`).
- `data/`: agent artifacts (`ideas/`, `idea-scores/`, `research/`, `briefs/`, `reviews/`, …). `content/drafts/`: writer output. `content/archive/`: drafts and decisions from the removed legacy pipeline (Bambino grinder guide is the quality reference).
- `backoffice/`: loopback dashboard. `site/`: the Astro website for yourcoffeesetup.com (`src/` pages and layout, `lib/` data layer and HTML components, `public/assets/`); deploy, GA4 and Search Console setup in `docs/deploy.md`. GA4 is all in code: `site/analytics.json` (measurement ID, custom dimensions; `npm run analytics -- check|sync`), no Tag Manager.  Tools live in `content/tools/<id>.json`. The home page's setup finder is `content/finder.json` (questions; guides fit setups through their `productIds` and an optional `setup` frontmatter field, see `site/lib/finder.mjs`). Guide drawings: hand-made ones in `site/illustrations.json` + `site/public/assets/illustrations/`, and one per new guide from the `illustrator` assist agent in `content/illustrations/` (set as the guide's frontmatter `image` when it is published; house style in `niche.json` `illustrations`, checked by `engine/state/illustrations.mjs`). Picked by frontmatter `image`, setup tags, then category; no drawing on more than 2 published guides (`maxGuidesPerDrawing`, a site test). See `site/lib/illustrations.mjs`. Numbered diagrams inside a guide: `{{figure <id>}}` on its own line, from `site/figures.json` + `site/public/assets/figures/` (hand-made) or `content/figures/` (the `diagrammer` assist agent; every key line cites its claim IDs; house style in `niche.json` `figures`, checked by `engine/state/figures.mjs`; the files go out in the guide's publishing PR). See `site/lib/figures.mjs`.
- `docs/operator.md`: the daily operator (a scheduled Claude session) that keeps the pipeline moving: what it may change on main, what goes through an `operator`-labelled PR (merges itself after 24h with green checks unless held, `engine/publish/operator-prs.mjs`), what it must never touch, and the daily story it sends. Its logs: `data/reports/operator/`. Blocked items get one automatic retry after 24h (`engine/state/auto-resume.mjs`).
- `ops/`: `tick.sh` and the scheduler installer (`npm run schedule`: launchd on macOS, a systemd user timer on Linux; `doctor` checks a machine, `claim` makes a checkout the only scheduler). See `docs/operations.md`.

## Commands

```sh
npm install
npm test                                   # all tests
npm run validate                           # niche, agents, items, artifacts, knowledge cards
npm run tick -- --dry-run                  # show what the scheduler would run next
npm run tick -- --commit                   # run one tick, commit + push internal changes to main
npm run item -- list                       # items and status; also show|resume|reject|park|reopen|revise <id> --reason "..."
npm run seed -- add "topic hint" --commit    # seed the idea agent (runs at the next tick)
npm run focus -- show | review | undo | allow <id>   # the products ideas start from
npm run report -- week | day | traffic --days 28 | index   # the week's or last day's report; fetch reader data or index status now
npm run feedback -- list | add <agent> "note"   # feedback per agent
npm run prompt -- list | show|apply|reject|hold|unhold <id> # prompt proposals (apply themselves after 48h)
npm run site:preview                       # preview site on http://127.0.0.1:4321 (mock prices; restart to pick up content changes)
npm run site:build:production              # what the live site builds (published posts only)
npm run schedule -- doctor|claim|install|status|logs   # the scheduler job (run in the scheduler's own clone)
npm run schedule -- sprint install|status|uninstall    # weekly sprint: ticks back to back before the usage reset (Thu 22:00-01:40)
npm run boost -- start --hours N --reason "..." --commit | stop --commit | status   # ticks back to back until a set time, started from anywhere
node backoffice/server.mjs                 # dashboard
```

## Principles (spec section 2, these override convenience)

1. Two layers: a strict internal evidence layer, and a published reader layer that is opinionated, plain and has few links.
2. Problem first: ideas come from reader questions, not the product catalog.
3. No fake experience: never claim "we tested" without human-supplied data.
4. "Don't buy" is a valid output. Every recommendation has a keep-what-you-have path.
5. State lives in files. No hidden memory.
6. Scheduling is deterministic; AI is used only for judgement work.
7. Humans can stop what ships (changed 2026-11-24). Internal changes (items, research, briefs, drafts, knowledge) are committed straight to `main`. Anything that can reach a reader (`content/published/`, `site/`, `data/offers/`) goes through its own PR (`engine/scheduler/git-policy.json`). A passed post's PR merges itself after a 24-hour veto window with green checks unless it gets the `hold` label; site code still needs a human merge. The idea judge's picks are final. Prompt proposals follow the same rule: they apply after 48 hours unless held. Assist agents (the toolsmith) never block an item: after failed attempts they decline the tool and the writer writes that part in prose.
8. Measure before optimizing (60–90 days of data).

## Style rules (spec section 7; full guide in `niches/coffee/style.md`)

- Recommendation in the first paragraph, human voice, one clear opinion, a "When I'd choose differently" section, a "don't buy / keep yours" path.
- One post for every market: name products with `{{product:<id>}}` / `{{model:<id>}}` (resolved per market from card variants); no market-specific brands, prices or retailers in the text. Link our own guides with `{{guide:<slug>|text}}`.
- At most 2 inline links. Sources go in a collapsed "How this guide was put together" section.
- No "we tested / hands-on / we measured" without human data that has an author and a date.
- Prefer a tool, decision rule or diagnosis over a spec table. No hedging chains, no "In conclusion".

## Working rules

- Every agent output has a JSON Schema and a failing-case fixture (tested in `engine/tests/contracts.test.mjs`).
- Status only changes through `engine/state/machine.mjs`. Item writes go through `saveItem` (validated, atomic).
- No secrets in the repo; affiliate IDs live in environment config.
- When a requirement depends on external terms (billing, affiliate programs, consent), stop and record an open question in `docs/learnings.md` instead of guessing.
- The system runs on the project lead's Mac first, then another machine or the cloud, so don't assume Linux or systemd.
