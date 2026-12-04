// Drawings the illustrator agent made (content/illustrations/<id>.svg), served next to the hand-made
// ones in public/assets/illustrations/. Only drawings a built guide shows are emitted.
import { readFileSync } from 'node:fs';
import { site } from '../../../data/load.mjs';

export async function getStaticPaths() {
  const { data } = await site();
  const ids = [...new Set(data.posts.filter((p) => p.illustration?.source === 'agent').map((p) => p.illustration.id))];
  return ids.map((id) => ({ params: { id } }));
}

export async function GET({ params }) {
  const { data } = await site();
  const file = data.site.illustrationFile(params.id);
  return new Response(readFileSync(file, 'utf8'), { headers: { 'Content-Type': 'image/svg+xml' } });
}
