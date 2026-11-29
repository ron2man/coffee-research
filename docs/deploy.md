# Deploying yourcoffeesetup.com

The site is the Astro project in `site/`, served as static assets by a Cloudflare Worker
(`yourcoffeesetup`, configured in `wrangler.jsonc` at the repo root; no Worker code). Cloudflare
Workers Builds builds and deploys it straight from GitHub; no deploy keys live in GitHub or in this
repo. `site/`, `content/published/` and `wrangler.jsonc` are reader-facing paths
(`engine/scheduler/git-policy.json`), so they only change through a merged PR, and a tick can never
trigger a deploy.

## Modes

| Where | Mode | What it shows |
|---|---|---|
| `main` on Cloudflare (yourcoffeesetup.com) | production | `content/published/` only, real `data/offers/`, GA4, indexable. With no published guides the market homes show the holding message. |
| Any other branch / PR on Cloudflare (Preview on `*.workers.dev`) | preview | Drafts, quality reference, archived drafts (badged), mock prices and photos, `noindex`, robots disallow. |
| Local `npm run site:build` / `site:preview` | preview | Same as above. |
| Local `npm run site:build:production` | production | Same as the live site. |

`SITE_MODE=production|preview` overrides the automatic choice. A production build refuses to run
once a guide is published unless `niche.json` has verified disclosure text for every market.

## Cloudflare Workers (one-time setup)

1. **Workers & Pages > Create > Import a repository**, pick `ron2man/coffee-research`.
2. Settings:
   - Project name: `yourcoffeesetup` (must match `name` in `wrangler.jsonc`)
   - Production branch: `main`
   - Build command: `npm run site:build` (Workers Builds runs `npm ci` itself)
   - Deploy command: `npx wrangler deploy`
   - Preview command (non-production branches): `npx wrangler preview` (the default)
   - Root directory: *(leave empty: the build reads `engine/`, `knowledge/`, `content/` from the repo root)*
3. **Build watch paths** (Settings > Build): include `site/*`, `content/published/*`, `data/offers/*`,
   `package.json`, `package-lock.json`, `niches/*`, `knowledge/*`, `wrangler.jsonc`. Tick commits to
   `data/items/` and the like then don't trigger builds.
4. **Build variables** (Settings > Build > Variables and secrets): `NODE_VERSION` = `22`,
   Optional: `PUBLIC_GA4_ID` (overrides `site/analytics.json`; `off` disables analytics), `PUBLIC_GSC_VERIFICATION` if you use the HTML-tag method.
   These are build-time only; the Worker has no runtime variables.
5. **Custom domains** come from `routes` in `wrangler.jsonc`: the first production deploy attaches
   `yourcoffeesetup.com` and `www.yourcoffeesetup.com` and creates their DNS records.
6. **Redirect www to the root domain**: Rules > Redirect Rules > "Redirect from WWW to root" template
   (301, preserve path and query).

Workers Builds sets `WORKERS_CI_BRANCH`; `site/lib/site-data.mjs` builds production on `main` and
preview everywhere else. `site/public/_headers` adds security headers and `X-Robots-Tag: noindex`
on every `*.workers.dev` address, so only yourcoffeesetup.com gets indexed. Unknown paths serve
`404.html` with a 404 status (`not_found_handling` in `wrangler.jsonc`).

Check the Worker locally with `npm run site:build && npx wrangler dev` (serves `site/dist` the way
production does, including `_headers`).

## Google Search Console

1. Add a **Domain** property for `yourcoffeesetup.com` (DNS verification; Search Console offers to add
   the TXT record in Cloudflare for you).
2. Sitemaps: submit `https://yourcoffeesetup.com/sitemap-index.xml`.
3. In GA4 (Admin > Product links > Search Console links), link the property so queries show in GA4.

## Assets and share image

- `/assets/*` is cached for a year (`site/public/_headers`). Every asset URL in the HTML carries a content hash (`?v=…`, `assetUrl` in `site/lib/templates.mjs`), so a changed file gets a new URL. Fonts keep fixed names; rename the file to change one.
- Each guide has its own share image per market (`/og/<locale>/<slug>.png`, title with that market's product names), drawn at build time by `site/lib/og.mjs` (satori + resvg, fonts in `site/og/fonts/`: static 400 and 800 instances of the site's variable font, OFL). Other pages use the default image.
- The default share image and the logo are rendered from `site/og/default.html` and `site/public/assets/icon.svg` by `python3 site/og/render.py` (Playwright for Python; set `CHROME` to a Chrome binary if Playwright has no browser). Commit the PNGs it writes.

## Analytics: GA4, all in code

The site loads Google Analytics 4 directly (gtag.js, `site/src/components/Analytics.astro`) in
production builds only. There is no Tag Manager container: what GA4 receives is defined in the
site's code, and the settings GA4 needs are registered from code.

- `site/analytics.json`: the measurement ID (`G-0K16L41GKQ`; the build variable `PUBLIC_GA4_ID`
  overrides it, `off` turns analytics off) and the event-scoped custom dimensions the site's events
  use. A test fails when `site.js` or `finder.js` sends a parameter that isn't listed there.
- GA4 property: Your Coffee Setup, web stream `https://yourcoffeesetup.com`. Data retention: 14 months.
  Linked with Search Console (2026-11-29).
- Consent Mode v2: the page sets consent defaults before gtag.js loads. Analytics storage is denied
  by default in the UK, EEA and Switzerland (Google's IP region) and granted elsewhere; ads signals
  are denied everywhere. A saved choice is applied before gtag.js loads.
- Consent banner (`site/public/assets/consent.js`, markup in `site/src/layouts/Base.astro`): it asks
  readers whose time zone is in Europe (or unknown); "Cookie settings" in the footer reopens it for
  everyone. Accept/Reject is saved in `localStorage` (`analytics-consent`) and sent as
  `gtag('consent', 'update', { analytics_storage })`. To check after a deploy: in Tag Assistant from
  a UK connection, `analytics_storage` is denied, then granted after Accept, and a `_ga` cookie
  appears only after Accept.
- Every page view carries `market`, and guides `page_id` (from `gtag('config')`). Events
  (`site/public/assets/site.js`, `finder.js`, sent with `gtag('event')`): `affiliate_click`
  (`page_id, product_id, seller, market, position, tool_state`), `tool_complete`
  (`tool_id, result, page_id`), `scroll_depth` (`percent, page_id`), `setup_answer`
  (`question, answer`), `setup_skip` (`question`), `setup_fold` (`folded`).
- **Your own browsers:** open any page once with `?notrack` at the end of the address (for example
  `https://yourcoffeesetup.com/?notrack`). That browser then never loads GA4, and the footer says so.
  `?track` turns it back on. Do it on every browser and device you check the site with.

### Custom dimensions from code

`npm run analytics -- check` lists what GA4 has and what `site/analytics.json` adds;
`npm run analytics -- sync` creates the missing ones (it never renames or archives one). The
scheduler runs `sync --if-changed` after every tick (`ops/tick.sh`), so a dimension added to the
file is registered within the hour. Dimensions only apply to data collected after they exist.

It signs in as a Google service account (one-time setup, about ten minutes):

1. Google Cloud console: create a project (or reuse one), then **APIs & Services > Enable APIs**:
   *Google Analytics Admin API* (and *Google Analytics Data API* for traffic reports later).
2. **IAM & Admin > Service accounts > Create**: name it `yourcoffeesetup-analytics`, no roles.
   Open it, **Keys > Add key > JSON**: a key file downloads.
3. GA4 **Admin > Property access management > +**: add the service account's email
   (`…@….iam.gserviceaccount.com`) with the **Editor** role. Uncheck "Notify".
4. Bitwarden: add a secret `GOOGLE_SERVICE_ACCOUNT_JSON` to the project, with the whole key file
   as its value. Delete the downloaded file.
5. On the scheduler's machine: `cd` to its clone, then
   `(. ~/.config/yourcoffeesetup/bws; export BWS_ACCESS_TOKEN; bws run --project-id "$BWS_PROJECT_ID" -- npm run analytics -- check)`.
   It finds the property by its name (or set `"propertyId"` in `site/analytics.json`) and lists
   what's missing. The next tick registers it.

The Tag Manager container `GTM-P6P44F42` is no longer loaded. Delete the `PUBLIC_GTM_ID` build
variable in Cloudflare when convenient (nothing reads it), and the container itself if you like.

## CI

`.github/workflows/checks.yml` runs tests, validation and both site builds on every PR and push to
`main`. Make the `checks` job a required status check on `main`.
