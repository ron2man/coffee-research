// Figures the diagrammer agent drew (content/figures/<id>.svg), served next to the hand-made ones
// in public/assets/figures/. Only figures a built guide shows are emitted.
import { readFileSync } from 'node:fs';
import { site } from '../../../data/load.mjs';

const MARKER = /^\{\{\s*figure\s+([a-z0-9-]+)\s*\}\}\s*$/gm;

export async function getStaticPaths() {
  const { data } = await site();
  const used = new Set(data.posts.flatMap((post) => [...(post.body ?? '').matchAll(MARKER)].map((m) => m[1])));
  const ids = [...used].filter((id) => data.site.figures[id]?.source === 'agent');
  return ids.map((id) => ({ params: { id } }));
}

export async function GET({ params }) {
  const { data } = await site();
  return new Response(readFileSync(data.site.figures[params.id].file, 'utf8'), { headers: { 'Content-Type': 'image/svg+xml' } });
}
