#!/usr/bin/env node
// Validates niche config, agent definitions, the item store and every artifact an item references.
//   node engine/state/validate-repo.mjs [root]
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { loadAgents } from '../agents/registry.mjs';
import { defaultNicheId, loadNiche, repoRoot } from './niche.mjs';
import { loadItems, readJson } from './store.mjs';
import { libraryProblems } from '../library/library.mjs';
import { categoryIds } from './niche.mjs';
import { loadCardsSync } from './knowledge.mjs';
import { listTools, toolProblems } from './tools.mjs';
import { illustrationRecordProblems } from './illustrations.mjs';
import { figureRecordProblems } from './figures.mjs';
import { boostProblems, readBoost } from '../../ops/boost.mjs';

export function validateRepo(root = repoRoot) {
  const errors = [];
  let agents = [];
  let niche = null;
  try {
    niche = loadNiche(defaultNicheId(root), root);
  } catch (error) {
    errors.push(error.message);
  }
  try {
    agents = loadAgents();
  } catch (error) {
    errors.push(error.message);
  }
  const byName = new Map(agents.map((agent) => [agent.name, agent]));
  const { items, errors: itemErrors } = loadItems(root);
  errors.push(...itemErrors);
  for (const item of items) {
    for (const [name, path] of Object.entries(item.artifacts)) {
      const agent = byName.get(name);
      const full = join(root, path);
      if (!agent) errors.push(`${item.id}: artifact from unknown agent ${name}`);
      else if (!existsSync(full)) errors.push(`${item.id}: missing artifact ${path}`);
      else if (!agent.validateArtifact(readJson(full))) {
        errors.push(`${item.id}: ${path} does not match ${name} artifact schema`);
      }
    }
  }
  errors.push(...libraryProblems(root).filter((p) => !/no knowledge card/.test(p)));
  // Tools already in content/tools, held to the same rules as new ones from the toolsmith.
  if (niche) {
    const { cards } = loadCardsSync(join(root, 'knowledge'), categoryIds(niche));
    for (const tool of listTools(root)) for (const problem of toolProblems(tool, { cards, markets: niche.markets })) errors.push(`tool ${tool.id}: ${problem}`);
    // Drawings in content/illustrations, held to the same rules as new ones from the illustrator.
    if (niche.illustrations) errors.push(...illustrationRecordProblems(root, niche.illustrations));
    // Figures: the hand-made ones in site/ and the diagrammer's in content/figures, same rules.
    if (niche.figures) errors.push(...figureRecordProblems(root, niche.figures, { cards, markets: niche.markets }));
  }
  // A committed boost request (ops/boost.mjs): the scheduler ignores a malformed one, so say so here.
  const boost = readBoost(root);
  if (boost !== null) for (const problem of boost === 'unreadable' ? ['not valid JSON'] : boostProblems(boost)) errors.push(`data/scheduler/boost.json: ${problem}`);
  return { agents: agents.length, items: items.length, errors };
}

if (import.meta.url === `file://${resolve(process.argv[1] ?? '')}`) {
  const result = validateRepo(process.argv[2] ? resolve(process.argv[2]) : repoRoot);
  for (const error of result.errors) console.error(error);
  console.log(`Validated ${result.agents} agents and ${result.items} items. Errors: ${result.errors.length}.`);
  process.exitCode = result.errors.length ? 1 : 0;
}
