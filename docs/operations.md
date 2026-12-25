# Operations: running the system unattended

The scheduler runs one tick at a time. Each tick runs one agent (or the critic or tuner), validates its output, and commits internal files to `main`. Reader-facing paths (`content/published/`, `site/`, `data/offers/`) are never committed by a tick.

## One-time setup on the Mac (Linux: see "Moving the scheduler to a Linux machine" below)

The scheduler gets **its own clone** on `main`. Your working copy stays yours: the tick fails a run if files change underneath it, so the two must not share a folder.

```sh
# 1. Claude CLI, signed in with the subscription (not an API key)
claude auth status            # authMethod must be "claude.ai"

# 2. A dedicated clone for the scheduler
git clone git@github.com:ron2man/coffee-research.git ~/Projects/coffee-research-bot
cd ~/Projects/coffee-research-bot
npm install
npm test

# 3. Check git can push without a prompt (launchd has no terminal)
git push --dry-run origin main

# 4. Install the hourly job
npm run schedule -- install            # or --interval-minutes 120
npm run schedule -- run-now            # one tick now, through launchd
npm run schedule -- logs               # what happened
npm run schedule -- status
```

If step 3 asks for a passphrase, add the key to the macOS keychain (`ssh-add --apple-use-keychain ~/.ssh/id_ed25519`) and put `UseKeychain yes` and `AddKeysToAgent yes` under `Host github.com` in `~/.ssh/config`.

The Mac must be awake. launchd runs a missed interval when the Mac wakes. To pause: `npm run schedule -- uninstall`.

## The dashboard

```sh
npm run dashboard        # http://127.0.0.1:4173
```

It finds the scheduler's clone next to your working copy and reads the live state from there. From it you can open each article (rendered, with the judge's scores and fixes, checks and history), add a comment for the writer, send a passed article back to the writer, resume or reject stuck items, apply or reject prompt proposals, and add topic seeds. Every action goes through the status machine, waits if a tick is running, and is committed and pushed to `main` from the scheduler's clone. Set `BACKOFFICE_NO_COMMIT=1` to act without committing.

## Publishing

**Auto-publishing with a veto window** (`niches/coffee/niche.json` `publishing`, decision 2026-11-24): with the GitHub CLI signed in (`gh auth status`), each tick queues every passed article that nothing blocks, pushes `publish/<slug>` and opens its pull request. The PR merges itself after 24 hours if its checks are green, unless it has the `hold` label (the dashboard's **Hold publishing** button adds it) or was closed. Merged posts go live through Cloudflare, and the next tick marks them `published`. Set `autoMerge` to false to go back to merging by hand.

A passed article also has an **Approve for publishing** button in the dashboard. It pushes branch `publish/<slug>` with `content/published/<slug>.md` (and its claims file) on top of `main`, without touching either checkout, and opens the pull request with the GitHub CLI if `gh` is installed and signed in (otherwise the dashboard links to GitHub's "open a pull request" page). The GitHub checks run on the PR; merging it publishes the guide (Cloudflare deploys `main`), and the next tick marks the item `published`.

The button stays disabled while something blocks publishing: the draft fails today's writer checks, or `niches/coffee/niche.json` has no disclosure text for a market (the live site refuses to build without it; add it once each market's affiliate terms are checked).

### Figures for guides already published

Guides published before the diagrammer existed get a numbered figure on idle ticks: the diagrammer runs on a published guide only when no other agent can run, and stops at the same loop budget as the critic and tuner (`TICK_LOOP_RESERVE`). Guides Google already shows go first (Search Console impressions over the last 28 days). Each run draws one guide's figure from that guide's own claims file (`content/published/<slug>.claims.json`) and names an `anchor`, the heading or paragraph it goes after; a guide about a decision is skipped and not asked again.

The guide's words are not changed. The tick writes the figure to `content/figures/` and a request to `data/figure-retrofits/<slug>.json`, then pushes branch `figure/<slug>` with the guide plus the `{{figure <id>}}` line and a new `updatedAt`, and opens the PR "Figure: <slug>". It merges itself like a publishing PR (24 hours, green checks, no `hold` label). Closing it leaves the guide as it is, and the guide isn't asked again. At most 3 figure PRs wait at once. When one merges, the request records `figureAddedAt`, so traffic before and after can be compared. One run per guide, about 26 guides in all.

## Your daily loop (in your own working copy)

```sh
git pull
npm run item -- list                       # where every item is
npm run feedback -- list                   # open feedback per agent
npm run prompt -- list                     # prompt proposals waiting for you
npm run prompt -- show <id>                # summary + diff
npm run prompt -- apply <id> --commit      # or: reject <id> --reason "..." --commit
npm run feedback -- add writer "Openings still bury the recommendation" --commit
npm run seed -- add "I have a capsule machine and want better coffee. Where do I start?" --commit
npm run item -- resume <id> --reason "..." --commit
```

`--commit` pushes the change to `main`; the scheduler picks it up at its next tick.

## The feedback loop

1. **Checks** (code, every run): evidence and honesty rules (thin or reused demand signals, unsupported claim IDs, more than 2 inline links, "we tested" without human data). Blocking checks fail the run; warnings become feedback entries.
2. **Critic** (agent): when an agent has 3 new outputs (or one waiting 24h), the critic reviews them against that agent's prompt, spot-checks sources, and records findings in `data/feedback/<agent>/`.
3. **Tuner** (agent): when an agent has at least 2 open feedback entries (or any human note) and no open proposal, it proposes a prompt change in `data/prompt-proposals/`. Shared prompts stay niche-agnostic; niche advice goes to `niches/<niche>/agents/<agent>.md`.
4. **You** apply or reject the proposal. Applied proposals close the feedback they address; rejected ones are shown to the tuner next time.

## Pace and budget

The target is one guide a day: about 6 agent runs per guide (research, angle, toolsmith when a tool is needed, writer, post judge, plus a share of idea and judge runs).

- Install the job every 20 minutes while you're working toward that pace: `npm run schedule -- install --interval-minutes 20`. A tick with nothing due uses nothing.
- **Daily budget:** a tick doesn't start an agent once 12 agent runs happened in the last 24 hours (each is about 8% of a usage window). Change it with `TICK_MAX_RUNS_PER_DAY` in `~/.config/yourcoffeesetup/env`.
- The critic and tuner run only when the pipeline has nothing else to do, and only while fewer than 8 agent runs happened in the last 24 hours: they leave the last 4 runs of the budget for items, so an item approved after a quiet stretch doesn't wait for their runs to age out. Change the reserve with `TICK_LOOP_RESERVE`. The idea agent runs when fewer than 4 ideas are waiting (10 in a sprint or boost) and nothing else in the pipeline is waiting, at most every 3 hours, and every hour during a sprint (seeds bring it forward; `schedule` in `engine/agents/idea/agent.json`). Demand data is collected once a day: later idea runs that day reuse it, so they spend no search API budget, unless the focus products or the open seeds changed since.

## The weekly sprint (before the usage reset)

The subscription's weekly usage resets on Friday at 02:00 Israel time, and whatever is left of it then is lost. The sprint spends that leftover on guides: on Thursday from 22:00 it runs ticks back to back (`ops/sprint.sh`) and starts its last one at 01:40. On 2026-12-10 one guide went from approved idea to a publishing PR in 9 minutes this way, and 12 agent runs fit in 28 minutes.

```sh
npm run schedule -- sprint install                       # in the scheduler's clone; Thursday 22:00 to 01:40
npm run schedule -- sprint install --day thu --from 20:00 --until 01:40   # other times
npm run schedule -- sprint status | uninstall
bash ops/sprint.sh 120                                   # a sprint now, for 120 minutes
touch .backoffice/sprint.stop                            # stop after the tick in progress
```

- Its ticks have no run cap, whatever the env file says (`ops/tick.sh`; the project lead's call on 2026-12-25, after the 2026-12-24 sprint ran nothing because a daytime boost had used the old 40-run cap). Only the usage window stops it. The hourly ticks keep their own cap, so on Friday the agents mostly rest until the sprint's runs are 24 hours old. Publishing and reports carry on.
- A boost still running when the sprint starts is asked to stop after the tick in progress (`.backoffice/sprint.stop`); the sprint waits up to 20 minutes for it and then runs uncapped. Without that the boost would hold the night to its cap.
- The 5-hour usage window still applies, and it is shared with anything else you run on the account. When it runs out, the sprint retries every 15 minutes. A run stopped by the limit costs an item no attempt (`engine/runner/claude.mjs` reports it as runner-unavailable). On 2026-12-10 the window ran out at 22:37, after a day of interactive work, so a sprint that starts earlier gets a second window, but it also takes the account's usage on Thursday evening.
- A sprint missed while the machine is off is skipped, so it never starts after the reset. It stops after 3 failed ticks in a row, and waits 5 minutes when there is nothing to do.
- The idea agent may run every hour during a sprint (`sprintMinIntervalHours`) and keep up to 10 ideas waiting instead of 4 (`queueCap.sprintMax` in `engine/agents/idea/agent.json`), so the sprint's spare runs make ideas that the same night can turn into guides. The same holds in a boost.
- It needs work waiting: approved ideas or fresh seeds. The operator's Thursday run adds 4 to 6 seeds with leads in the morning (docs/operator.md, step 7).
- Log: `.backoffice/sprint.log`, one line per tick.
- The reset time comes from the account (the limit message says when it resets). If it moves, for example with the clocks in spring, reinstall with new times.

### Boost: ticks back to back, started from anywhere

A boost is a sprint you start without touching the scheduler's machine, for example from a cloud session when the week's usage is going unused (decision 2026-12-23). It is a committed file, `data/scheduler/boost.json`, that asks for ticks back to back until a set time:

```sh
npm run boost -- start --hours 3 --reason "unused weekly usage" --commit   # optional: --max-runs 60
npm run boost -- status
npm run boost -- stop --commit                                             # ends it after the tick in progress
```

- After each hourly tick (which syncs main first), `ops/tick.sh` reads the file (`node ops/boost.mjs minutes`). If time is left and no sprint or boost is running, it starts `ops/sprint.sh` as a boost: under systemd in its own transient unit (`systemctl --user status <checkout>-boost`), because the hourly service has a 3-hour start timeout; under launchd or cron in the tick's own process. So a boost starts within an hour of the commit, and nothing needs installing on the machine.
- The boost follows the file after every tick: `stop` ends it, and a new `start` extends it. At most 8 hours from `start`; a malformed, expired or longer file is ignored (`npm run validate` reports a malformed one).
- Its ticks may make up to 40 agent runs in 24 hours, or the file's `maxRuns` (at most 80). The weekly sprint has no cap and stops a boost that is still running at its start. Everything else is the sprint's: the usage-limit wait, the 3-failure stop, idea every hour, `.backoffice/sprint.log` (its lines say "boost").
- Only one sprint or boost runs at a time (`.backoffice/sprint.lock` holds its process id and mode; a lock whose process is gone is taken over). A boost still running on Thursday at 22:00 is stopped after its tick in progress so the sprint can run; a later hourly tick restarts it if the boost file still has time left after the sprint.
- It needs work waiting, like the sprint: approved ideas or seeds with leads. Without them it mostly runs the critic, the tuner and empty idea runs.

## Focus: which products ideas start from

The idea agent and the demand collector start from the **focus**: a few products whose owners' problems the site covers next (spec section 2: build around equipment, one product at a time). `niches/coffee/niche.json` `focus.products` is only the starting list; the live list is `data/focus/state.json`, kept by a review in the tick (`engine/focus/focus.mjs`, no AI):

- **When:** once a week (`focus.rotation.reviewEveryDays`), or after a day with nothing in the idea queue.
- **Retire:** a product with `coveredAfterGuides` guides about it (it is one of the first two products in their `productIds`) moves to *covered*. Ideas about it are still fine with strong evidence. When the idea queue is empty and nothing reached that number, the active product with the most guides (at least half) is retired. If the queue has been empty at `dryReviewsBeforeRotating` (3) reviews in a row with no change, the floor drops to one guide, so a focus whose products have stopped yielding ideas still rotates; on a tie, the product active longest goes.
- **Add**, up to `maxActive`: products with a knowledge card in `rotation.categories`, sold in every active market (card or catalog), held by the catalog. The catalog's troubleshooting rows and documents rank them; the top `probeCandidates` get a demand probe (search autocomplete for "why is my …", "… problems", "… not working" in every market). A product nobody searches problems for is never added. A product sharing a brand with the cluster gets a 25% bonus, so the site grows in clusters. If most probe requests fail, nothing is added that time.
- **Journeys** (`focus.journeys`, decision 2026-12-13): readers in transition rather than owners of one product, such as someone moving from pods to espresso or outgrowing a built-in grinder. Each has a `reader`, the `decision` its guides settle (keeping what they have is always one option) and a few `queries`. Demand collection searches those queries in every market every day, taking turns with the products (`{product:<id>}` becomes the product's name in that market), and the idea agent and judge see the journeys in `niche.focus`. The review never rotates them: add or remove one in `niche.json` (at most 5).
- **You:** the dashboard's Focus panel shows the live list, each product's reason with its numbers, and recent changes. **Undo the last change** brings back what it retired and excludes what it added (until you press **Allow again**). Pin or exclude products for good in `niche.json` (`focus.pinned`, `focus.exclude`).

```sh
npm run focus -- show
npm run focus -- review            # run a review now and print the scores (no commit)
npm run focus -- undo --commit
npm run focus -- allow <id> --commit
```

## Weekly review

The tick commits a digest of each finished day's runs to `data/reports/daily/<date>.json` (runs, failures, ticks, estimated cost and status changes; the run log itself stays on the scheduler's machine). `npm run report -- week` turns the digests and the committed state into the week's report: ideas created and approved, guides drafted, passed and published, every rejection with its reason, what is stuck, failures, cost per agent, focus changes, prompt proposals and which demand sources worked. A scheduled weekly review session reads it on Sunday morning and writes up what worked, what didn't and what to change.

**Readers.** Each day the tick also commits what readers did, for the day three days back (Search Console's numbers settle after two to three days): GA4 page views, users, engaged sessions and engagement time per page, sessions by channel and event counts, and Search Console clicks, impressions and position per page, plus per page and query (`data/reports/traffic/<date>.json`, `engine/report/traffic.mjs`). Totals come from the per-page table: Google leaves rare queries out of any table grouped by query, and on a new site most clicks come from them. A day saved before the per-page table was kept is fetched again. The week's report has a **Readers** section: per guide (both markets together), channels, the top queries and the site's own events. It reads `niche.json` `reporting` (`ga4Property`, `searchConsoleSite`) and the same service account as the GA4 settings (`GOOGLE_SERVICE_ACCOUNT_JSON`, docs/deploy.md), which also needs:

1. In its Google Cloud project, **APIs & Services > Enable APIs**: *Google Analytics Data API* and *Google Search Console API*.
2. Search Console, the `yourcoffeesetup.com` property: **Settings > Users and permissions > Add user**, the service account's email, permission **Restricted** (read only).

Then, on the scheduler's machine, fill the last weeks at once (otherwise the tick adds a week back and one day a day):

```sh
(. ~/.config/yourcoffeesetup/bws; export BWS_ACCESS_TOKEN
 bws run --project-id "$BWS_PROJECT_ID" -- npm run report -- traffic --days 28 --commit)
```

It prints each day's views and impressions, or what Google refused and what to grant. A refused fetch is retried every six hours at most and never stops a tick.

**Google index.** Once a week the tick asks Search Console's URL Inspection API about every published guide in every market and the market homes, and reads the sitemaps Search Console has (`data/reports/index/<date>.json`, `engine/report/indexing.mjs`; URLs from `niche.json` `reporting.siteUrl`, `guidePath`, `homePath`). The week's report has a **Google index** section: how many pages are indexed, and for each one that isn't, why ("Discovered – currently not indexed", "Crawled – currently not indexed", another canonical, robots, fetch errors) and when Google last crawled it; plus when each sitemap was last read. Same service account and permission as Readers. To check now:

```sh
(. ~/.config/yourcoffeesetup/bws; export BWS_ACCESS_TOKEN
 bws run --project-id "$BWS_PROJECT_ID" -- npm run report -- index --commit)
```

```sh
npm run report -- week                 # the last 7 days
npm run report -- week --to 2026-12-06 --json
```

## Product catalog (read-only mirror)

The catalog is a separate private repository (`niche.json` `catalog`, ron2man/coffee-catalog) that its own job fills hourly with manufacturer facts: every regional version with market names and model numbers, specifications with page sources, manuals as text with `--- page N ---` markers, and the manufacturers' troubleshooting tables. It has no prices, reviews or owner reports.

**Every tick first refreshes a mirror in `catalog/`** (gitignored here): a shallow clone the first time, then fetch and move to the remote head. Agents that set `"catalog": true` in `agent.json` (today only research) get a `catalog` listing in their input (product, market names, markets, counts, path, and the matching knowledge card) and read the files locally; the research agent reads the catalog before searching the web. The listing has every product (about 18k tokens), so other agents don't get it. A failed refresh never stops the tick: it is logged in `.backoffice/runs.jsonl` (`workflow: catalog-sync`) and the agents use the copy they have. The mirror is read-only: if it has local edits the tick leaves it alone and logs that, until you discard them (`git -C catalog checkout -- .`).

The scheduler's clone needs read access to the catalog repository with the same SSH key it uses to push this one (`git ls-remote git@github.com:ron2man/coffee-catalog.git` must work without a prompt).

## Demand data (autocomplete, People also ask, community search, YouTube, Reddit)

Before the idea agent runs, the scheduler collects demand data without AI and saves it in `data/demand/` (`niche.json` `demand`):

- **Search autocomplete** per market for the focus products, with suffixes (`querySuffixes`: "problems", "vs" …) and question openings (`queryPrefixes`: "why is my", "how to" …, which make autocomplete complete the problem people type), plus your English seeds. Free, no key.
- **People also ask** (`demand.peopleAlsoAsk`, Serper or SerpApi, the first in `providers` with a key and budget): the questions Google shows for a focus query, with their short answer snippet, and Google's related searches.
- **Community threads through web search** (`demand.webSearch.sites`: Home-Barista, CoffeeGeek, Coffee Forums UK; the subreddits left on 2026-12-18 because search providers stopped returning Reddit threads on 2026-12-12). We keep each search result's title, URL, date and snippet and never open the site itself. Queries rotate daily across product × site pairs, at most `maxQueries` per run. Providers are tried in `webSearch.providers` order (Tavily, then Serper, then Brave): the first one with a key and budget left answers, and one that refuses (no credit, bad key, rate limit) hands the query to the next.
- **Reddit** (`demand.reddit`): the newest posts in each subreddit (`latest`) and a title search per focus product (`perProduct`), from the last `maxAgeDays`, through Arctic Shift (arctic-shift.photon-reddit.com), a free public archive of Reddit fed by Reddit's API. No key, no budget; one request every 2 seconds. Each post keeps its title, permalink, date, author, comment count and the first 300 characters of its text. Title searches time out more often than the newest-posts lists; three failures in a row stop it for that collection (`sources.reddit`). The idea agent reads a whole post at `/api/posts/ids?ids=<id>`. The archive's terms for commercial use are an open question (`docs/learnings.md`, 2026-12-18).
- **YouTube**: videos for the focus products and the question-like comments under them (YouTube Data API, free quota of 10,000 units a day; one search with its comment pages costs about 103 units, a run of 6 about 620).

Budgets (`demand.searchBudgets`, requests per month per provider, counted from earlier `data/demand/` files, shared by every use):

| Provider | Key | Free allowance (checked 2026-11-27) | Budget |
|---|---|---|---|
| Tavily | `TAVILY_API_KEY` | 1,000 credits a month, no card; a basic search is 1 credit | 900 |
| Serper (Google results) | `SERPER_API_KEY` | 2,500 searches once at sign-up, no card | 150 (about 16 months) |
| Brave | `BRAVE_SEARCH_API_KEY` | no free plan since Feb 2026: $5 monthly credit, card required | 900 |
| SerpApi (Google results) | `SERPAPI_API_KEY` | 250 searches a month, renewing, no card (checked 2026-11-28) | 230 |

Reddit itself is closed to us: its Data API needs approval and stopped taking new requests on 2026-10-31, the public JSON returns 403, RSS ended on 2026-11-13, and the remaining public API ends in March 2027. Search results that point at Reddit threads are the route that's left, plus your own seeds from the dashboard.

Keys never go in the repo. Two places for them, both read by `ops/tick.sh`:

**Bitwarden Secrets Manager (preferred).** One project holds the secrets, each named exactly as its variable (`TAVILY_API_KEY`, `SERPER_API_KEY`, `YOUTUBE_API_KEY`, …). A machine account for the scheduler's machine gets read access to that project; its access token is the only secret on the machine:

```sh
# bws CLI (official install script: downloads the release, checks its checksum, installs to /usr/local/bin)
curl -fsSL https://bws.bitwarden.com/install | sh
mkdir -p ~/.config/yourcoffeesetup
cat > ~/.config/yourcoffeesetup/bws <<'END'
BWS_ACCESS_TOKEN=0.xxxxxxxx...
BWS_PROJECT_ID=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
END
chmod 600 ~/.config/yourcoffeesetup/bws
# check: lists the secrets' names, then shows the first characters of one value
(. ~/.config/yourcoffeesetup/bws; export BWS_ACCESS_TOKEN; bws secret list "$BWS_PROJECT_ID" | grep '"key"')
(. ~/.config/yourcoffeesetup/bws; export BWS_ACCESS_TOKEN; bws run --project-id "$BWS_PROJECT_ID" -- 'echo ${TAVILY_API_KEY:0:8}')
```

Each tick, `tick.sh` checks the project is reachable and starts the tick through `bws run`, which hands the secrets to the tick as environment variables for that run only. The token itself never reaches the tick or the agents. If `bws` is missing or Bitwarden can't be reached, the tick runs with the env file below; `tick.log` says which source each tick used. Revoke the machine account's token in Bitwarden if the machine is lost.

**An env file** (fallback, or instead of Bitwarden):

```sh
mkdir -p ~/.config/yourcoffeesetup
cat >> ~/.config/yourcoffeesetup/env <<'END'
TAVILY_API_KEY=...
SERPER_API_KEY=...
YOUTUBE_API_KEY=...
END
chmod 600 ~/.config/yourcoffeesetup/env
```

- Tavily: sign up at https://app.tavily.com and copy the key (free plan, no card).
- Serper: sign up at https://serper.dev and copy the key (free credits, no card). Not the same service as SerpApi.
- SerpApi: sign up at https://serpapi.com and copy the key from the dashboard (free plan, renewing monthly). Its secret is `SERPAPI_API_KEY`.
- YouTube: in Google Cloud Console create a project, enable "YouTube Data API v3", create an API key and restrict it to that API.
- Brave (optional): https://api-dashboard.search.brave.com, Search plan; set a $5 spending limit. Its API terms (2026-09-01) forbid storing results beyond transient use, which `data/demand/` does, so leave it last or unset.

A missing key isn't an error: the source shows as `skipped` in `sources`, and the other sources carry the load.

## Costs

Each real run reports its usage in `.backoffice/runs.jsonl` (`usage.costUsd` is the CLI's estimate at API prices, not your subscription bill). One idea run took about 4 minutes and 44 turns. Hourly ticks mean up to 24 agent runs a day when there is work; when nothing is due a tick does nothing and uses no usage.

## Which machine is the scheduler

Only one checkout runs committing ticks: the one named in `data/scheduler/state.json` (`scheduler`). Each checkout has its own id in `.backoffice/machine.json` (made on first use, never committed). A tick anywhere else does nothing and writes why in its log, and the dashboard says so. The first tick after this was added claims the job for the machine it runs on.

```sh
npm run schedule -- doctor     # does this machine have everything a tick needs?
npm run schedule -- claim      # make this checkout the scheduler (commits and pushes)
```

`claim` always makes a fresh id, so a copied `.backoffice` folder can't leave two schedulers.

## Moving the scheduler to a Linux machine

`npm run schedule` installs a systemd user timer on Linux: the same slots as on the Mac, `Persistent=true` (a slot missed while the machine was off runs when it's back) and one tick at a time. With lingering on, it runs without anyone logged in. Without systemd, run `ops/tick.sh` from cron (`5 * * * * /bin/bash /path/to/clone/ops/tick.sh`).

On the new machine:

```sh
# 1. Tools: Node 22+, git, curl, Claude Code, GitHub CLI, bws
sudo apt install -y curl gh                # Ubuntu/Debian; apt rather than snap
node -v                                   # 22 or newer
curl -fsSL https://claude.ai/install.sh | bash && claude auth login    # the subscription account, never an API key
echo 'export PATH="$HOME/.local/bin:$PATH"' >> ~/.bashrc              # if `claude` isn't found afterwards
gh auth login
curl -fsSL https://bws.bitwarden.com/install | sh

# 2. An SSH key that can push this repository and read the catalog
ssh-keygen -t ed25519 -C "scheduler@$(hostname)"   # no passphrase, or load it in an agent at boot
cat ~/.ssh/id_ed25519.pub                          # add it on GitHub (your account's SSH keys)

# 3. Secrets: this machine's Bitwarden machine account (read access to the project)
mkdir -p ~/.config/yourcoffeesetup
read -rs -p "BWS token: " T && echo
printf 'BWS_ACCESS_TOKEN=%s\nBWS_PROJECT_ID=<project id>\n' "$T" > ~/.config/yourcoffeesetup/bws
chmod 600 ~/.config/yourcoffeesetup/bws; unset T

# 4. The scheduler's own clone, with a name for its commits
git clone git@github.com:ron2man/coffee-research.git ~/coffee-research-bot
cd ~/coffee-research-bot && npm install
git config user.name "Your name (scheduler)" && git config user.email "you@example.com"
npm run schedule -- doctor                # fix everything it lists before going on
```

Then move it, in this order:

```sh
# On the Mac (in ~/Projects/coffee-research-bot): stop the job
npm run schedule -- uninstall

# On the new machine (in ~/coffee-research-bot):
npm run schedule -- claim                 # the Mac's checkout stops ticking even if its job is still installed
npm run schedule -- install               # or --interval-minutes 20 for a faster pace
sudo loginctl enable-linger "$USER"       # once: keep the timer running when nobody is logged in
npm run schedule -- run-now
sleep 90; npm run schedule -- logs        # look for "secrets: Bitwarden project" and "=== exit 0 ==="
```

Optional: copy the Mac's run log so the daily budget and cost history continue (`.backoffice/runs.jsonl` only, never the whole `.backoffice` folder):

```sh
scp mac:Projects/coffee-research-bot/.backoffice/runs.jsonl ~/coffee-research-bot/.backoffice/
```

Open the dashboard on the new machine (`npm run dashboard` in its clone). The Mac's dashboard keeps reading the Mac's clone, which is no longer the scheduler; it says so.
