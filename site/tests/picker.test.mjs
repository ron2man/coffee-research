import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';
import { repoRoot, siteDir } from '../lib/site-data.mjs';
import { listTools, optionVisible } from '../../engine/state/tools.mjs';

// site.js runs in the browser; load it with just enough of a page to reach window.YCSPicker.
const context = { document: { addEventListener() {} }, window: { addEventListener() {} } };
vm.runInNewContext(readFileSync(join(siteDir, 'public', 'assets', 'site.js'), 'utf8'), context);
const picker = context.window.YCSPicker;

const combinations = (questions) =>
  questions.reduce((combos, q) => combos.flatMap((c) => [...q.options.map(([v]) => ({ ...c, [q.key]: v })), c]), [{}]);

test('the browser picker shows the same options and picks the same result as the engine, for every tool', () => {
  const tools = listTools(repoRoot);
  assert.ok(tools.length > 0);
  for (const tool of tools) {
    for (const answers of combinations(tool.questions)) {
      for (const q of tool.questions) {
        for (const option of q.options) {
          assert.equal(picker.optionVisible(option, answers), optionVisible(option, answers), `${tool.id} ${q.key}=${option[0]} ${JSON.stringify(answers)}`);
        }
      }
      const rule = tool.rules.find((r) => Object.entries(r.when).every(([k, v]) => answers[k] === v));
      assert.equal(picker.resultFor(tool, answers), rule ? rule.result : tool.default, `${tool.id} ${JSON.stringify(answers)}`);
    }
  }
});

test('maintenance key: Express readers see light signals, Pro readers see screen signals', () => {
  const tool = listTools(repoRoot).find((t) => t.id === 'barista-maintenance-alert-key');
  const signal = tool.questions.find((q) => q.key === 'signal');
  const shown = (panel) => signal.options.filter((o) => picker.optionVisible(o, { panel })).map((o) => o[0]);
  assert.deepEqual(shown('express-cd'), ['flash', 'solid', 'none']);
  assert.deepEqual(shown('express-cm'), ['flash', 'solid', 'none']);
  assert.deepEqual(shown('pro'), ['flush', 'descale', 'new', 'none']);
});

// Every full answer set a reader can reach (each answer visible given the earlier ones).
function reachable(tool) {
  return tool.questions.reduce((sets, q) => sets.flatMap((a) => q.options.filter((o) => optionVisible(o, a)).map(([v]) => ({ ...a, [q.key]: v }))), [{}]);
}

test('the result shows as soon as the answers settle it, and only then, for every tool', () => {
  for (const tool of listTools(repoRoot)) {
    const full = reachable(tool).map((a) => ({ a, r: picker.resultFor(tool, a) }));
    // Partial answers a reader can have: the first k questions answered, and any one question alone.
    const partials = [{}];
    for (const { a } of full) for (let k = 1; k <= tool.questions.length; k += 1) partials.push(Object.fromEntries(tool.questions.slice(0, k).map((q) => [q.key, a[q.key]])));
    for (const q of tool.questions) for (const [v] of q.options) partials.push({ [q.key]: v });
    const seen = new Set();
    for (const p of partials) {
      const key = JSON.stringify(p);
      if (seen.has(key)) continue;
      seen.add(key);
      const results = new Set(full.filter(({ a }) => Object.entries(p).every(([k, v]) => a[k] === v)).map(({ r }) => r));
      if (!results.size) continue; // not reachable
      const expected = results.size === 1 ? [...results][0] : null;
      assert.equal(picker.decidedResult(tool, p), expected, `${tool.id} ${key}`);
    }
    for (const { a, r } of full) assert.equal(picker.decidedResult(tool, a), r, `${tool.id} all answered`);
  }
});

test('a fast shot on a dual-wall basket is settled after two answers', () => {
  const tool = listTools(repoRoot).find((t) => t.id === 'barista-fast-shot-next-step');
  assert.equal(picker.decidedResult(tool, {}), null, 'nothing answered: still open');
  const answers = {};
  let n = 0;
  for (const q of tool.questions) {
    if (picker.decidedResult(tool, answers) !== null) break;
    answers[q.key] = q.options.find((o) => picker.optionVisible(o, answers))[0];
    n += 1;
  }
  assert.ok(n < tool.questions.length, `settled after ${n} of ${tool.questions.length} answers`);
});
