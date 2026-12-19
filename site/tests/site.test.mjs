import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { DEFAULT_DISCLOSURE, loadSiteData, repoRoot, siteMode } from '../lib/site-data.mjs';
import { loadOffers, offerFileProblems, offersFor, mockOffers } from '../lib/offers.mjs';
import { pickCard, postBody, priceBox } from '../lib/templates.mjs';
import { parseMarkdown } from '../lib/markdown.mjs';
import { categoryCounts } from '../lib/content.mjs';

const astro = join(repoRoot, 'node_modules', '.bin', 'astro');
const builds = new Map();
/** One real Astro build per mode, shared by the tests below. */
function build(mode) {
  if (builds.has(mode)) return builds.get(mode);
  const outDir = mkdtempSync(join(tmpdir(), `site-${mode}-`));
  const env = { ...process.env, SITE_MODE: mode, PUBLIC_GA4_ID: 'G-TEST0001', ASTRO_TELEMETRY_DISABLED: '1' };
  delete env.WORKERS_CI_BRANCH;
  execFileSync(astro, ['build', '--root', 'site', '--outDir', outDir], { cwd: repoRoot, env, stdio: 'pipe' });
  const read = (path) => readFileSync(join(outDir, path), 'utf8');
  const result = { outDir, read, has: (path) => existsSync(join(outDir, path)) };
  builds.set(mode, result);
  return result;
}
test.after(() => { for (const { outDir } of builds.values()) rmSync(outDir, { recursive: true, force: true }); });

test('build mode: SITE_MODE wins, then the Cloudflare branch, else preview', () => {
  assert.equal(siteMode({ SITE_MODE: 'production', WORKERS_CI_BRANCH: 'feature' }), 'production');
  assert.equal(siteMode({ WORKERS_CI_BRANCH: 'main' }), 'production');
  assert.equal(siteMode({ WORKERS_CI_BRANCH: 'site/astro' }), 'preview');
  assert.equal(siteMode({}), 'preview');
});

test('preview build renders both markets, the picker, a pricebox and collapsed sources', () => {
  const { read } = build('preview');
  const us = read('en-us/guides/which-grinder-for-bambino/index.html');
  const gb = read('en-gb/guides/which-grinder-for-bambino/index.html');
  assert.match(us, /class="picker" data-tool="bambino-grinder"/);
  assert.match(us, /<details class="sources" id="how-made"><summary>How this guide was put together<\/summary><p class="sources-note">We haven’t tested/);
  assert.match(us, /<div class="post-notes"><p>From manuals, published tests and owner reports, not our own testing\. <a href="#how-made">/);
  assert.match(us, /\$[\d,]+\.\d\d/, 'US prices in dollars');
  // One post for every market: no "written for another market" notice (rebuild-spec principle 8).
  assert.doesNotMatch(gb, /Written for readers in/);
  assert.match(gb, /No UK model in our records yet/);
  assert.match(us, /<meta name="robots" content="noindex, nofollow">/);
  assert.match(us, /Quality reference · not published/);
});

test('preview builds never load analytics and block crawlers', () => {
  const { read } = build('preview');
  assert.doesNotMatch(read('en-us/index.html'), /googletagmanager/);
  assert.match(read('robots.txt'), /Disallow: \//);
});

test('guides show their drawing beside the title, labelled as an illustration, not a mock photo', () => {
  const page = build('preview').read('en-us/guides/which-grinder-for-bambino/index.html');
  const figure = page.match(/<figure class="post-art">[\s\S]*?<\/figure>/)?.[0];
  assert.ok(figure, 'the guide has its drawing');
  assert.match(figure, /<img src="\/assets\/illustrations\/grinder\.svg\?v=[0-9a-f]{10}" alt="Line drawing of [^"]+"/);
  assert.match(figure, /<figcaption>Illustration\. /);
  assert.doesNotMatch(page, /Mock image for the preview/, 'the drawing replaces the mock photo');
});

test('sidebar pick shows the same product and price as the PriceBox', () => {
  const us = build('preview').read('en-us/guides/which-grinder-for-bambino/index.html');
  const pickName = us.match(/class="pick-name">([^<]+)</)[1];
  const pickPrice = us.match(/class="pick-price">([^<]+)</)[1];
  const row = us.match(/<li class="pb-row" id="buy-baratza-encore-esp-pro">[\s\S]*?<\/li>/)[0];
  assert.match(row, new RegExp(`class="pb-name">${pickName}<`));
  assert.match(row, new RegExp(`class="pb-price">${pickPrice.replace(/[$.]/g, '\\$&')}<`));
  assert.match(us, /href="#buy-baratza-encore-esp-pro">Jump to the pick</);
});

test('affiliate links carry what the affiliate_click event reports', () => {
  const us = build('preview').read('en-us/guides/which-grinder-for-bambino/index.html');
  assert.match(us, /rel="sponsored nofollow noopener" target="_blank" data-product="baratza-encore-esp-pro" data-seller="[^"]+" data-market="US" data-position="pricebox"/);
  assert.match(us, /data-position="pick"/);
  assert.match(us, /<body[^>]* data-page="which-grinder-for-bambino"/);
});

test('a category reaches the nav only with three listed guides', () => {
  const cats = [{ id: 'machines', label: 'Home espresso machines' }, { id: 'grinders', label: 'Grinders' }];
  const post = (category, supersededBy) => ({ category, supersededBy });
  const counted = categoryCounts(cats, [post('machines'), post('machines'), post('machines'), post('grinders'), post('grinders'), post('grinders', 'newer-guide')]);
  assert.deepEqual(counted.map((c) => [c.id, c.count]), [['machines', 3]]);
});

test('home page links all guides and lists them as compact rows', () => {
  const { read, has } = build('preview');
  assert.ok(has('en-us/guides/index.html'));
  const home = read('en-us/index.html');
  assert.match(home, /<a href="\/en-us\/guides\/">All guides<\/a>/);
  assert.doesNotMatch(home, /class="nav"[\s\S]*?How we work[\s\S]*?<\/nav>/, 'How we work lives in the footer, not the nav');
  assert.match(home, /class="band-link" href="\/en-us\/how-we-work\/"/);
});

test('no built page shows an unresolved token or "<Brand> the <Model>"', () => {
  for (const mode of ['preview', 'production']) {
    const { outDir } = build(mode);
    const pages = readdirSync(outDir, { recursive: true }).filter((f) => f.endsWith('.html'));
    assert.ok(pages.length > 0, `${mode}: no pages built`);
    for (const page of pages) {
      const html = readFileSync(join(outDir, page), 'utf8');
      assert.doesNotMatch(html, /\{\{[a-z]+:[^}]*\}\}/, `${mode} ${page}: unresolved {{token}}`);
      for (const data of html.matchAll(/<script type="application\/json" class="picker-data">([\s\S]*?)<\/script>/g)) {
        assert.doesNotMatch(data[1], /\{\{/, `${mode} ${page}: unresolved token in a tool`);
      }
      assert.doesNotMatch(html, /\b(Sage|Breville) the /, `${mode} ${page}: "<Brand> the <Model>"`);
      assert.doesNotMatch(html, /\]\((https?:\/\/|\/)[^)\s]*\)/, `${mode} ${page}: a Markdown link shown as text`);
    }
  }
});

test('home: the setup finder speaks each market\'s product names, and the guide list carries tags', () => {
  const { read } = build('production');
  for (const [locale, brand, other] of [['en-us', 'Breville', 'Sage'], ['en-gb', 'Sage', 'Breville']]) {
    const home = read(`${locale}/index.html`);
    const json = home.match(/<script type="application\/json" class="finder-data">([\s\S]*?)<\/script>/)?.[1];
    assert.ok(json, `${locale}: finder data`);
    assert.match(home, /<div class="finder" data-finder hidden>/, 'hidden until finder.js runs');
    const finder = JSON.parse(json);
    const model = finder.questions.find((q) => q.key === 'model');
    assert.ok(model.options.some(([, label]) => label === `${brand} Barista Express`), `${locale}: ${brand} Barista Express`);
    assert.doesNotMatch(json, new RegExp(`\\{\\{|${other} Barista`), `${locale}: tokens resolved, no other market's brand`);
    const list = home.match(/<ol class="guide-rows(?: has-art)?" data-setup-list data-filter="([^"]*)" data-rank="([^"]*)">([\s\S]*?)<\/ol>/);
    assert.ok(list, `${locale}: the guide list is a setup list`);
    assert.deepEqual(list[1].split(' '), finder.questions.filter((q) => q.use === 'filter').map((q) => q.key));
    const rows = [...list[3].matchAll(/<li data-setup="([^"]*)">/g)].map((m) => JSON.parse(m[1].replace(/&quot;/g, '"')));
    assert.ok(rows.length > 0 && rows.every((tags) => tags && typeof tags === 'object'), 'every row carries its setup tags');
    // Guides about one of the finder's machines are tagged from their productIds; a guide about a
    // standalone grinder or an accessory may have no machine tag (it then fits every profile).
    assert.ok(rows.some((tags) => tags.brew && tags.model), 'rows carry tags derived from productIds');
  }
});

test('production build: published guides only, indexable, GA4 directly with consent defaults', () => {
  const { read, has } = build('production');
  const home = read('en-us/index.html');
  assert.doesNotMatch(home, /name="robots"/);
  assert.doesNotMatch(home, /Preview build/);
  assert.match(home, /googletagmanager\.com\/gtag\/js\?id=/);
  assert.match(home, /"id":"G-TEST0001"|id = "G-TEST0001"|G-TEST0001/);
  assert.doesNotMatch(home, /gtm\.js/, 'no Tag Manager container');
  assert.ok(home.indexOf("gtag('consent', 'default'") < home.indexOf('gtag/js?id='), 'consent defaults are set before gtag.js loads');
  assert.ok(home.indexOf("localStorage.getItem('no-track')") < home.indexOf("gtag('consent', 'default'"), 'an opted-out browser stops before anything is sent');
  assert.match(home, /analytics_storage: 'denied', region: regions/);
  assert.match(home, /<link rel="canonical" href="https:\/\/yourcoffeesetup\.com\/en-us\/">/);
  assert.match(home, /hreflang="en-GB" href="https:\/\/yourcoffeesetup\.com\/en-gb\/"/);
  assert.match(home, /hreflang="x-default" href="https:\/\/yourcoffeesetup\.com\/"/);
  // Every published guide is built for every market; drafts, references and mock photos are not.
  const published = readdirSync(join(repoRoot, 'content/published')).filter((f) => f.endsWith('.md')).map((f) => f.slice(0, -3));
  assert.ok(published.length > 0, 'this test expects published guides; the empty case is covered below');
  for (const locale of ['en-us', 'en-gb']) {
    assert.ok(has(`${locale}/guides/index.html`), `${locale}: guide list`);
    for (const slug of published) assert.ok(has(`${locale}/guides/${slug}/index.html`), `${locale}: ${slug}`);
    assert.doesNotMatch(read(`${locale}/index.html`), /class="holding"|Coming soon for the/, `${locale}: real home, not the holding page`);
  }
  assert.ok(!has('en-us/guides/which-grinder-for-bambino/index.html'), 'drafts and references stay out of production');
  assert.ok(!has('assets/mock'), 'mock photos never ship');
  assert.match(read('robots.txt'), /Allow: \/\n\nSitemap: https:\/\/yourcoffeesetup\.com\/sitemap-index\.xml/);
  assert.match(read('sitemap-0.xml'), /<loc>https:\/\/yourcoffeesetup\.com\/en-us\/<\/loc>/);
  assert.match(read('en-us/how-we-work/index.html'), /may earn us a commission/);
  assert.match(home, /<p class="disclosure">Some links on this site may earn us a commission/, 'placeholder in the footer');
});

test('every production page: one h1, valid JSON-LD, a share image; indexable pages also a self canonical', () => {
  const { outDir, read } = build('production');
  const pages = readdirSync(outDir, { recursive: true }).filter((f) => f.endsWith('.html'));
  // PNG width and height live at bytes 16–23 of the IHDR chunk.
  const pngSize = (file) => { const b = readFileSync(join(outDir, file)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
  for (const page of pages) {
    const html = read(page);
    const at = `${page}:`;
    assert.equal((html.match(/<h1[\s>]/g) ?? []).length, 1, `${at} exactly one <h1>`);
    for (const [, json] of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) assert.doesNotThrow(() => JSON.parse(json), `${at} JSON-LD parses`);
    const og = html.match(/<meta property="og:image" content="https:\/\/yourcoffeesetup\.com(\/[^"?]+)(?:\?v=[0-9a-f]+)?">/)?.[1];
    assert.ok(og, `${at} absolute og:image`);
    assert.ok(existsSync(join(outDir, og)), `${at} og:image ${og} is built`);
    const [w, h] = pngSize(og);
    assert.match(html, new RegExp(`<meta property="og:image:width" content="${w}">`), `${at} og:image:width matches the file`);
    assert.match(html, new RegExp(`<meta property="og:image:height" content="${h}">`), `${at} og:image:height matches the file`);
    assert.match(html, /<meta property="og:image:alt" content="[^"]+">/, `${at} og:image:alt`);
    assert.match(html, /<meta name="twitter:card" content="summary_large_image">/, `${at} large card`);
    const noindex = /<meta name="robots" content="[^"]*noindex/.test(html);
    const canonical = html.match(/<link rel="canonical" href="https:\/\/yourcoffeesetup\.com([^"]*)">/)?.[1];
    if (noindex) assert.equal(canonical, undefined, `${at} no canonical on a noindex page`);
    else assert.equal(canonical, `/${page.replace(/index\.html$/, '')}`.replace(/^\/\//, '/'), `${at} canonical points to itself`);
  }
});

test('structured data: market homes carry WebSite + Organization with a logo; guides an Article image', () => {
  const { read, has } = build('production');
  const ld = (html) => [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  const home = ld(read('en-gb/index.html'));
  const website = home.find((d) => d['@type'] === 'WebSite');
  assert.equal(website.url, 'https://yourcoffeesetup.com/en-gb/');
  assert.equal(website.inLanguage, 'en-GB');
  const org = home.find((d) => d['@type'] === 'Organization');
  assert.ok(has(new URL(org.logo.url).pathname.slice(1)), 'the logo file is built');
  assert.ok(ld(read('index.html')).some((d) => d['@type'] === 'WebSite' && d.url === 'https://yourcoffeesetup.com/'), 'root chooser');
  const guide = readdirSync(join(repoRoot, 'content/published')).find((f) => f.endsWith('.md')).slice(0, -3);
  const html = read(`en-gb/guides/${guide}/index.html`);
  const article = ld(html).find((d) => d['@type'] === 'Article');
  assert.ok(article.image?.length, 'Article has an image');
  assert.ok(article.publisher.logo?.url, 'publisher has a logo');
  assert.match(html, /Updated <time datetime="\d{4}-\d{2}-\d{2}">\d{1,2} [A-Z][a-z]{2,3} \d{4}<\/time>/, 'readable date with a machine date');
});

test('asset URLs carry a content hash, and assets have one year-long Cache-Control rule', () => {
  const { read } = build('production');
  const home = read('en-us/index.html');
  for (const asset of ['site.css', 'site.js', 'consent.js', 'icon.svg', 'logo-512.png', 'og-default.png']) {
    const version = home.match(new RegExp(`/assets/${asset.replace('.', '\\.')}\\?v=([0-9a-f]{10})`))?.[1];
    assert.ok(version, `${asset} is versioned`);
    const hash = createHash('sha256').update(readFileSync(join(repoRoot, 'site/public/assets', asset))).digest('hex').slice(0, 10);
    assert.equal(version, hash, `${asset} version is its content hash`);
  }
  assert.doesNotMatch(home, /\/assets\/(?!fonts\/)[^"?]+"/, 'no unversioned asset URL apart from fonts');
  const headers = read('_headers');
  assert.equal((headers.match(/^\/assets\//gm) ?? []).length, 1, 'one /assets rule, so one Cache-Control header');
  assert.match(headers, /\/assets\/\*\n  Cache-Control: public, max-age=31536000, immutable/);
});

test('favicons: stable root URLs in every page head, 48px multiples, files built', () => {
  const { read, has } = build('production');
  for (const page of ['index.html', 'en-us/index.html', `en-gb/guides/${readdirSync(join(repoRoot, 'content/published')).find((f) => f.endsWith('.md')).slice(0, -3)}/index.html`]) {
    const html = read(page);
    assert.match(html, /<link rel="icon" href="\/favicon\.ico" sizes="48x48">/, `${page}: favicon.ico`);
    assert.match(html, /<link rel="icon" href="\/favicon-96x96\.png" type="image\/png" sizes="96x96">/, `${page}: 96px PNG`);
  }
  assert.ok(has('favicon.ico') && has('favicon-96x96.png'), 'favicon files are built');
  const png = readFileSync(join(repoRoot, 'site/public/favicon-96x96.png'));
  assert.equal(png.readUInt32BE(16), 96, 'PNG width');
  assert.equal(png.readUInt32BE(20), 96, 'PNG height');
});

test('page polish: prices line only with a pick, no category tag on its own page, one category means no tiles', () => {
  const prod = build('production');
  const guide = readdirSync(join(repoRoot, 'content/published')).find((f) => f.endsWith('.md')).slice(0, -3);
  const head = prod.read(`en-gb/guides/${guide}/index.html`).match(/<header class="wrap post-head[^"]*">[\s\S]*?<\/header>/)[0];
  if (!/jump-pick/.test(head)) assert.doesNotMatch(head, /Prices for the/, 'no prices promised on a guide without offers');
  const withPick = build('preview').read('en-gb/guides/which-grinder-for-bambino/index.html');
  assert.match(withPick, /Prices for the UK<\/p>/, 'a guide with a pick still says which market its prices are for');
  const category = prod.read('en-gb/machines/index.html');
  assert.match(category, /<ol class="guide-rows no-tag(?: has-art)?">/);
  assert.doesNotMatch(category, /class="gr-tag">Machines/);
  const home = prod.read('en-gb/index.html');
  if (!/class="tile"/.test(home)) assert.doesNotMatch(home, /Browse by category/);
});

test('security headers and manifest: HSTS, a report-only CSP that allows what the pages load', () => {
  const { read, has } = build('production');
  const headers = read('_headers');
  const block = headers.match(/^\/\*\n((?: {2}.+\n)+)/m)[1];
  assert.ok(block.split('\n').filter(Boolean).every((l) => /^ {2}[A-Za-z-]+: /.test(l)), 'every line in the /* block is a header');
  assert.match(block, /Strict-Transport-Security: max-age=31536000\n/);
  const csp = block.match(/Content-Security-Policy-Report-Only: (.+)/)[1];
  const home = read('en-us/index.html');
  for (const [, src] of home.matchAll(/<script[^>]* src="(https:\/\/[^/"]+)/g)) assert.ok(csp.includes(src), `CSP script-src allows ${src}`);
  assert.match(csp, /script-src [^;]*'unsafe-inline'/, 'the GTM bootstrap is inline');
  assert.doesNotMatch(home, / style="/, 'no inline styles, so style-src can stay self');
  assert.match(home, /<link rel="manifest" href="\/manifest\.webmanifest">/);
  const manifest = JSON.parse(read('manifest.webmanifest'));
  for (const icon of manifest.icons) assert.ok(has(icon.src.slice(1)), `manifest icon ${icon.src} is built`);
});

test('each guide has its own share image per market, with the title for that market', () => {
  const { read, has } = build('production');
  // A guide whose title differs between markets (a product sold under another name), so the two
  // share images must differ. Not simply the first guide: its products may share one name everywhere.
  const h1 = (locale, slug) => read(`${locale}/guides/${slug}/index.html`).match(/<h1>([^<]+)<\/h1>/)[1];
  const guide = readdirSync(join(repoRoot, 'content/published')).filter((f) => f.endsWith('.md')).map((f) => f.slice(0, -3))
    .find((slug) => has(`en-gb/guides/${slug}/index.html`) && has(`en-us/guides/${slug}/index.html`) && h1('en-gb', slug) !== h1('en-us', slug));
  assert.ok(guide, 'at least one published guide has a different title per market');
  const og = (locale) => read(`${locale}/guides/${guide}/index.html`).match(/<meta property="og:image" content="https:\/\/yourcoffeesetup\.com([^"]+)">/)[1];
  assert.equal(og('en-gb'), `/og/en-gb/${guide}.png`);
  assert.equal(og('en-us'), `/og/en-us/${guide}.png`);
  for (const locale of ['en-gb', 'en-us']) {
    assert.ok(has(`og/${locale}/${guide}.png`), `${locale} image is built`);
    const html = read(`${locale}/guides/${guide}/index.html`);
    const title = html.match(/<h1>([^<]+)<\/h1>/)[1];
    assert.ok(html.includes(`<meta property="og:image:alt" content="${title}">`), 'alt is the guide title');
    const article = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1])).find((d) => d['@type'] === 'Article');
    assert.equal(article.image[0], `https://yourcoffeesetup.com/og/${locale}/${guide}.png`, 'the share card first');
    const drawing = article.image[1]?.match(/^https:\/\/yourcoffeesetup\.com\/(og\/illustration\/[a-z-]+\.png)$/)?.[1];
    assert.ok(drawing && has(drawing), 'then the guide drawing as a PNG, built');
  }
  assert.notDeepEqual(readFileSync(join(build('production').outDir, `og/en-gb/${guide}.png`)), readFileSync(join(build('production').outDir, `og/en-us/${guide}.png`)), 'markets differ when product names do');
});

test('privacy page: in every market, linked from the footer and the banner, and lists every key the scripts store', () => {
  const { read, has } = build('production');
  const page = read('en-gb/privacy/index.html');
  assert.ok(has('en-us/privacy/index.html'));
  const home = read('en-gb/index.html');
  assert.match(home.match(/<footer[\s\S]*<\/footer>/)[0], /href="\/en-gb\/privacy\/"/, 'footer link');
  assert.match(home.match(/<section class="consent"[\s\S]*?<\/section>/)[0], /href="\/en-gb\/privacy\/"/, 'banner link');
  const scripts = readdirSync(join(repoRoot, 'site/public/assets')).filter((f) => f.endsWith('.js')).map((f) => readFileSync(join(repoRoot, 'site/public/assets', f), 'utf8')).join('\n')
    + readFileSync(join(repoRoot, 'site/src/components/Analytics.astro'), 'utf8');
  const keys = new Set([...scripts.matchAll(/(?:KEY = |getItem\()'([a-z-]+)'/g)].map((m) => m[1]));
  assert.ok(keys.size >= 2, `found the storage keys: ${[...keys]}`);
  for (const key of keys) assert.match(page, new RegExp(`<code>${key}</code>`), `privacy page lists localStorage "${key}"`);
  assert.match(page, /Cookie settings/);
  assert.match(page, /14 months/);
  assert.match(readFileSync(join(repoRoot, 'docs/deploy.md'), 'utf8'), /Data retention: 14 months/, 'same retention as the GA4 property');
});

test('a renamed guide: new address built, old one not, and a 301 for both markets', () => {
  const { read, has } = build('production');
  const aliases = JSON.parse(readFileSync(join(repoRoot, 'content/guide-aliases.json'), 'utf8')).aliases;
  const redirects = read('_redirects');
  for (const [old, now] of Object.entries(aliases)) {
    if (!has(`en-us/guides/${now}/index.html`)) continue; // aliases for drafts that never went live need no redirect
    assert.ok(!has(`en-us/guides/${old}/index.html`), `${old} is no longer built`);
    assert.ok(redirects.includes(`/:locale/guides/${old}/ /:locale/guides/${now}/ 301`), `301 from ${old}`);
    assert.ok(redirects.includes(`/:locale/guides/${old} /:locale/guides/${now}/ 301`), `301 from ${old} without the slash`);
  }
  assert.match(read('sitemap-0.xml'), /barista-express-pro-grinder-too-fast-at-setting-1/);
  assert.doesNotMatch(read('sitemap-0.xml'), /breville-builtin-grinder/);
});

test('home hero: one headline without the market, then a quieter line (as on the share image)', () => {
  const { read } = build('production');
  for (const locale of ['en-us', 'en-gb']) {
    const hero = read(`${locale}/index.html`).match(/<div class="hero">[\s\S]*?<\/div>/)?.[0] ?? '';
    assert.match(hero, /<h1 class="intro" id="guides-title">Straight answers for home&nbsp;espresso\.<\/h1>/, locale);
    assert.match(hero, /<p class="intro-sub">Fix it, upgrade it, or keep it\. Including when to buy nothing\.<\/p>/, locale);
  }
  assert.match(read('en-gb/index.html'), /<title>[^<]*in the UK<\/title>/, 'the market stays in the page title for search');
});

test('consent banner: production pages with GA4 carry it hidden, previews do not', () => {
  const home = build('production').read('en-gb/index.html');
  assert.match(home, /<section class="consent" id="consent" aria-label="Cookie choice" hidden>/);
  assert.match(home, /<button type="button" id="consent-accept">Accept<\/button>/);
  assert.match(home, /<button type="button" id="consent-reject">Reject<\/button>/);
  assert.match(home, /id="consent-settings" hidden>Cookie settings<\/button>/, 'a way back to the choice in the footer');
  assert.match(home, /<script src="\/assets\/consent\.js\?v=[0-9a-f]{10}" defer><\/script>/);
  const saved = home.indexOf("localStorage.getItem('analytics-consent')");
  assert.ok(saved > home.indexOf("gtag('consent', 'default'") && saved < home.indexOf('gtag/js?id='), 'a saved choice is applied after the defaults and before gtag.js loads');
  assert.match(home, /id="notrack-note" hidden>/, 'an opted-out browser is told so in the footer');
  const preview = build('preview').read('en-gb/index.html');
  assert.doesNotMatch(preview, /id="consent"|consent\.js|Cookie settings/);
});

test('production with no published guides: holding homes and no guide list', (t) => {
  // A copy of the repo with content/published emptied, built the way the live site is built.
  const root = mkdtempSync(join(tmpdir(), 'site-empty-'));
  const outDir = join(root, 'out');
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const skip = new Set(['node_modules', 'dist', '.astro']);
  for (const dir of ['engine', 'niches', 'knowledge', 'content', 'data', 'site']) {
    cpSync(join(repoRoot, dir), join(root, dir), { recursive: true, filter: (src) => !skip.has(basename(src)) });
  }
  cpSync(join(repoRoot, 'package.json'), join(root, 'package.json'));
  symlinkSync(join(repoRoot, 'node_modules'), join(root, 'node_modules'), 'dir');
  rmSync(join(root, 'content/published'), { recursive: true, force: true });
  mkdirSync(join(root, 'content/published'));
  const env = { ...process.env, SITE_MODE: 'production', PUBLIC_GA4_ID: 'G-TEST0001', ASTRO_TELEMETRY_DISABLED: '1' };
  delete env.WORKERS_CI_BRANCH;
  execFileSync(astro, ['build', '--root', 'site', '--outDir', outDir], { cwd: root, env, stdio: 'pipe' });
  const read = (path) => readFileSync(join(outDir, path), 'utf8');
  assert.match(read('en-us/index.html'), /Fix it, upgrade it, <em>or keep it\.<\/em>/);
  assert.match(read('en-gb/index.html'), /Coming soon for the UK/);
  assert.doesNotMatch(read('en-us/index.html'), /name="robots"/, 'the holding page is indexable');
  assert.ok(!existsSync(join(outDir, 'en-us/guides/index.html')), 'no guide list without guides');
});

test('disclosure never blocks a build: the footer shows the placeholder until a market has its own text', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'site-root-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const dir of ['niches', 'knowledge', 'engine']) cpSync(join(repoRoot, dir), join(root, dir), { recursive: true });
  mkdirSync(join(root, 'content/published'), { recursive: true });
  writeFileSync(join(root, 'content/published/live.md'), '# A live guide\n\nKeep yours.\n');
  assert.equal(loadSiteData({ root, mode: 'production' }).posts.length, 1);
  writeFileSync(join(root, 'content/published/live.md'), '---\noffers: 1\nofferIds: ["bambino-plus"]\n---\n# A live guide\n\nGet the X.\n');
  const data = loadSiteData({ root, mode: 'production' });
  assert.equal(data.posts.length, 1, 'a guide with offers builds without market disclosure text');
  assert.equal(data.site.disclosure(data.markets[0]), DEFAULT_DISCLOSURE);
  assert.equal(loadSiteData({ root, mode: 'preview' }).posts[0].slug, 'live');
});

test('stale prices are hidden but the button stays', () => {
  const now = Date.parse('2026-11-21T12:00:00Z');
  const offers = mockOffers(['a', 'b'], [{ id: 'US', currency: 'USD' }, { id: 'GB', currency: 'GBP' }], { now });
  assert.equal(offersFor(offers, 'a', 'US', { now })[0].showPrice, true);
  const stale = offersFor(offers, 'b', 'GB', { now })[0];
  assert.equal(stale.showPrice, false);
  assert.ok(stale.url);
});

test('hand-entered prices: "about", the day checked, shown for 45 days; store links are not sponsored', () => {
  const now = Date.parse('2026-12-08T12:00:00Z');
  const US = { id: 'US', language: 'en', locale: 'en-us', currency: 'USD' };
  const site = { cards: new Map([['grinder', { card: { name: 'Grinder', variants: [{ markets: ['US'], name: 'Acme Grinder', brand: 'Acme' }] } }]]) };
  const offer = (checkedAt) => new Map([['grinder', { productId: 'grinder', variants: [{ market: 'US', sku: 'G1', offers: [
    { seller: 'acme-us', sellerName: 'Acme store', type: 'store', priceSource: 'manual', url: 'https://acme.test/g', price: 199.95, currency: 'USD', availability: 'in_stock', checkedAt },
  ] }] }]]);
  const fresh = offer('2026-11-10T00:00:00Z');
  assert.equal(offersFor(fresh, 'grinder', 'US', { now })[0].showPrice, true, '28 days old, still shown');
  assert.equal(offersFor(offer('2026-10-20T00:00:00Z'), 'grinder', 'US', { now })[0].showPrice, false, '49 days old, hidden');
  const box = priceBox({ site, market: US, productIds: ['grinder'], offers: fresh, now });
  assert.match(box, /<span class="pb-price">about \$199\.95<\/span><span class="pb-age">checked Nov 10<\/span>/);
  assert.match(box, /rel="nofollow noopener" target="_blank" data-product="grinder" data-seller="acme-us" data-market="US" data-position="pricebox" data-link-type="store"/);
  assert.match(box, /Prices marked “about” were checked by hand/);
  const pick = pickCard({ site, market: US, productId: 'grinder', offers: fresh, now });
  assert.doesNotMatch(pick, /sponsored|Affiliate link/);
});

test('a guide without a {{pricebox}} marker gets its PriceBox right before the sources section', () => {
  const US = { id: 'US', language: 'en', locale: 'en-us', currency: 'USD' };
  const site = { cards: new Map([['grinder', { card: { name: 'Grinder', variants: [{ markets: ['US'], name: 'Acme Grinder', brand: 'Acme' }] } }]]), tools: new Map() };
  const post = { body: 'Buy the grinder.\n\n## How this guide was put together\n\n- A source', offerIds: ['grinder'] };
  const { html } = postBody({ post, site, market: US, offers: new Map(), now: Date.now() });
  assert.match(html, /<\/aside><details class="sources" id="how-made">/);
});

test('every data/offers file is valid: a card, known markets, https links, the market currency', () => {
  const { site, markets } = loadSiteData({ root: repoRoot, mode: 'production' });
  const offers = loadOffers(join(repoRoot, 'data', 'offers'));
  const problems = [];
  for (const name of existsSync(join(repoRoot, 'data', 'offers')) ? readdirSync(join(repoRoot, 'data', 'offers')).filter((n) => n.endsWith('.json')) : []) {
    problems.push(...offerFileProblems(JSON.parse(readFileSync(join(repoRoot, 'data', 'offers', name), 'utf8')), { file: name, cards: site.cards, markets }));
  }
  assert.deepEqual(problems, []);
  assert.ok(offers instanceof Map);
  const bad = offerFileProblems({ productId: 'nope', variants: [{ market: 'US', offers: [{ seller: 's', sellerName: 'S', url: 'http://x', price: 0, currency: 'GBP', checkedAt: 'x', type: 'free' }] }] }, { file: 'other.json', cards: site.cards, markets });
  for (const expected of [/file name/, /no knowledge card/, /https/, /positive/, /currency GBP/, /checkedAt/, /type must be/]) assert.ok(bad.some((p) => expected.test(p)), expected);
});

test('markdown escapes HTML and only allows http links', () => {
  const { blocks } = parseMarkdown('Hi <script>x</script> [a](javascript:alert(1)) [b](https://ok.test)');
  assert.doesNotMatch(blocks[0].html, /<script>/);
  assert.doesNotMatch(blocks[0].html, /href="javascript/);
  assert.match(blocks[0].html, /href="https:\/\/ok.test"/);
});

test('markdown: links to site paths (resolved {{guide:…}} tokens) become links; protocol-relative ones do not', () => {
  const { blocks } = parseMarkdown('Descale it ([our routine](/en-us/guides/clean/) walks through it). [x](//evil.test/)');
  assert.match(blocks[0].html, /\(<a href="\/en-us\/guides\/clean\/">our routine<\/a> walks/);
  assert.doesNotMatch(blocks[0].html, /href="\/\/evil/);
});

test('markdown: a list right after a line of text is a list, as in CommonMark', () => {
  const html = (md) => parseMarkdown(md).blocks.map((b) => b.html).join('');
  assert.equal(html('**Cleaning cycle:**\n1. Put the basket in.\n2. Fill the tank.'), '<p><strong>Cleaning cycle:</strong></p><ol><li>Put the basket in.</li><li>Fill the tank.</li></ol>');
  assert.equal(html('Before:\n- one\n- two\nstill two'), '<p>Before:</p><ul><li>one</li><li>two still two</li></ul>');
  assert.equal(html('Released in\n2019. That was it.'), '<p>Released in 2019. That was it.</p>', 'only a list starting at 1 interrupts text');
  assert.equal(html('1. a\n2. b'), '<ol><li>a</li><li>b</li></ol>');
});

test('published guides read the same in every market: no market name, market-only brand or price before the sources', async () => {
  const { marketWords, bodyBeforeSources } = await import('../../engine/state/market-text.mjs');
  const { data } = { data: loadSiteData({ mode: 'production' }) };
  const niche = JSON.parse(readFileSync(join(repoRoot, 'niches/coffee/niche.json'), 'utf8'));
  assert.ok(data.posts.length > 0);
  for (const post of data.posts) {
    const text = [post.title, post.seoTitle, post.description, bodyBeforeSources(post.body)].filter(Boolean).join('\n');
    assert.deepEqual(marketWords(text, { cards: data.site.cards, markets: niche.markets }).map((w) => `${w.word}: ${w.excerpt}`), [], post.slug);
  }
});

test('guides link to related guides, carry breadcrumbs and structured data, and x-default is the primary market', () => {
  const { read } = build('preview');
  const page = read('en-gb/guides/barista-express-pro-sour-bitter-what-to-change-first/index.html');
  assert.match(page, /<nav class="breadcrumbs" aria-label="Breadcrumb"><ol><li><a href="\/en-gb\/">Home<\/a><\/li>/);
  const related = page.match(/<section class="wrap related"[\s\S]*?<\/section>/)?.[0] ?? '';
  assert.ok(related, 'a Related guides section');
  const links = [...related.matchAll(/href="(\/en-gb\/guides\/[^"]+)"/g)].map((m) => m[1]);
  assert.ok(links.length >= 2 && links.length <= 4, `2–4 related links, got ${links.length}`);
  assert.ok(!links.includes('/en-gb/guides/barista-express-pro-sour-bitter-what-to-change-first/'), 'never itself');
  const blocks = [...page.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  const article = blocks.find((b) => b['@type'] === 'Article');
  const crumbs = blocks.find((b) => b['@type'] === 'BreadcrumbList');
  assert.equal(article.inLanguage, 'en-GB');
  assert.equal(article.url, 'https://yourcoffeesetup.com/en-gb/guides/barista-express-pro-sour-bitter-what-to-change-first/');
  assert.equal(article.author['@type'], 'Organization', 'no invented author');
  assert.equal(crumbs.itemListElement.at(-1).item, article.url);
  assert.match(page, /hreflang="x-default" href="https:\/\/yourcoffeesetup\.com\/en-us\/guides\/barista-express-pro-sour-bitter-what-to-change-first\/"/);
  assert.match(read('en-gb/index.html'), /hreflang="x-default" href="https:\/\/yourcoffeesetup\.com\/"/, 'market homes keep the chooser');
});

test('related guides: shared products and links first, other markets and itself never', async () => {
  const { relatedPosts } = await import('../lib/templates.mjs');
  const market = { id: 'US' };
  const p = (slug, productIds, extra = {}) => ({ slug, productIds, markets: ['US'], category: 'machines', body: '', ...extra });
  const post = p('a', ['x', 'y'], { body: 'see {{guide:d|d}}' });
  const posts = [post, p('b', ['x', 'y']), p('c', ['x']), p('d', []), p('e', ['z'], { category: 'grinders' }), p('f', ['x'], { markets: ['GB'] })];
  assert.deepEqual(relatedPosts({ post, posts, market }).map((x) => x.slug), ['b', 'c', 'd']);
});
