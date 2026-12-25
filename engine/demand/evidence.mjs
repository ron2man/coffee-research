// What the demand collector already read for a card's signals. The idea agent cites threads and
// comments from `demandSignals` (search-API snippets, YouTube comments from the Data API, forum
// discussions from a forum's API) that a
// judge can't reopen with a web fetch: a video page shows no comments, some forums redirect or
// return 403. This looks each signal URL up in the committed collections (data/demand/*.json) and
// hands the judge the text the collector saw, with the collection date, so the judge can check it.
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { readJson } from '../state/store.mjs';

export const DEMAND_DIR = 'data/demand';

const clip = (text, max) => (typeof text === 'string' && text.length > max ? `${text.slice(0, max - 1)}…` : text ?? null);

/** A stable key for a URL: the video id for YouTube, otherwise host + path without a trailing slash. */
export function urlKey(raw) {
  let url;
  try {
    url = new URL(raw);
  } catch {
    return String(raw).trim();
  }
  const host = url.hostname.replace(/^(www|m|old)\./, '');
  if (host === 'youtube.com' || host === 'youtu.be') {
    const id = host === 'youtu.be' ? url.pathname.slice(1) : url.searchParams.get('v') ?? url.pathname.match(/^\/(?:shorts|embed)\/([^/]+)/)?.[1];
    if (id) return `youtube:${id}`;
  }
  return `${host}${url.pathname.replace(/\/+$/, '')}`.toLowerCase();
}

/** Every URL the collector saw, newest collection first: key → { source, collectedOn, ... }. */
export function collectedIndex(root, { dir = DEMAND_DIR } = {}) {
  const full = join(root, dir);
  const index = new Map();
  if (!existsSync(full)) return index;
  const files = readdirSync(full).filter((f) => f.endsWith('.json')).sort().reverse();
  const add = (url, entry) => {
    if (!url) return;
    const key = urlKey(url);
    const seen = index.get(key);
    if (!seen) index.set(key, entry);
    else if (entry.comments?.length) {
      // Merge comments from older collections (different queries keep different comments).
      const texts = new Set(seen.comments?.map((c) => c.text));
      seen.comments = [...(seen.comments ?? []), ...entry.comments.filter((c) => !texts.has(c.text))];
    }
  };
  for (const file of files) {
    let data;
    try {
      data = readJson(join(full, file));
    } catch {
      continue;
    }
    const collectedOn = data.date ?? file.slice(0, 10);
    for (const query of data.youtube ?? []) {
      for (const video of query.videos ?? []) {
        add(video.url, {
          source: 'youtube', via: 'YouTube Data API', collectedOn, url: video.url, title: video.title ?? null,
          date: video.date ?? null, channel: video.channel ?? null,
          comments: (video.questions ?? []).map((c) => ({ text: c.text, date: c.date ?? null, likes: c.likes ?? 0, ...(c.author ? { author: c.author } : {}), ...(c.url ? { url: c.url } : {}) })),
        });
      }
    }
    for (const query of data.web ?? []) {
      for (const result of query.results ?? []) {
        add(result.url, {
          source: 'web', via: `${query.provider ?? 'search'} search API`, collectedOn, url: result.url, site: query.site ?? null,
          title: result.title ?? null, date: result.date ?? null, age: result.age ?? null, excerpt: result.excerpt ?? null,
        });
      }
    }
    for (const query of data.forums ?? []) {
      for (const d of query.discussions ?? []) {
        add(d.url, {
          source: 'forum', via: `${query.forum} forum API`, collectedOn, url: d.url, title: d.title ?? null,
          date: d.date ?? null, author: d.author ?? null, excerpt: d.excerpt ?? null,
        });
      }
    }
    for (const query of data.questions ?? []) {
      for (const question of query.questions ?? []) {
        add(question.url, {
          source: 'questions', via: 'People also ask', collectedOn, url: question.url, question: question.question, excerpt: question.answerSnippet || null,
        });
      }
    }
  }
  return index;
}

/**
 * The collected text behind each of a card's signals. Signals the collector never saw are listed
 * in `notCollected` (the judge must open those itself). Comments are capped to keep input small.
 */
export function collectedEvidence(index, signals = [], { maxComments = 12, maxText = 500 } = {}) {
  const found = [];
  const notCollected = [];
  const done = new Set();
  // A card cites a comment by its date: those comments go first so the cap never drops them.
  const datesByKey = new Map();
  for (const signal of signals) {
    const key = urlKey(signal.url);
    datesByKey.set(key, new Set([...(datesByKey.get(key) ?? []), signal.date]));
  }
  for (const signal of signals) {
    const key = urlKey(signal.url);
    const hit = index.get(key);
    if (!hit) {
      notCollected.push(signal.url);
      continue;
    }
    if (done.has(key)) continue;
    done.add(key);
    const { comments, excerpt, ...rest } = hit;
    found.push({
      ...rest,
      ...(excerpt ? { excerpt: clip(excerpt, maxText) } : {}),
      ...(comments ? {
        comments: [...comments]
          .sort((a, b) => Number(datesByKey.get(key).has(b.date)) - Number(datesByKey.get(key).has(a.date)))
          .slice(0, maxComments).map((c) => ({ ...c, text: clip(c.text, maxText) })),
      } : {}),
    });
  }
  return { found, notCollected: [...new Set(notCollected)] };
}
