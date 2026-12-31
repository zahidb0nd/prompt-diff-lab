const test = require('node:test');
const assert = require('node:assert/strict');
const { estimateTokens, estimateCosts, wordDiff, lintPrompt, renderTemplate } = require('./lab.js');

test('computes word-level diff accurately', () => {
  const diff = wordDiff('Return a short summary', 'Return a JSON summary');
  assert.ok(diff.some((d) => d.type === 'del' && d.text === 'short'));
  assert.ok(diff.some((d) => d.type === 'add' && d.text === 'JSON'));
});

test('lints undelimited variables and conflicting instructions', () => {
  const lint = lintPrompt('Be concise and detailed about {{user_input}}');
  assert.ok(lint.issues.some((i) => i.title === 'Undelimited User Variables'));
  assert.ok(lint.issues.some((i) => i.title === 'Conflicting Length Instructions'));
  assert.deepEqual(lint.vars, ['user_input']);
});

test('estimates tokens, costs, and expands variables', () => {
  assert.ok(estimateTokens('Hello world this is a prompt test') >= 6);
  const costs = estimateCosts('Test prompt', 200);
  assert.equal(costs.length, 4);
  assert.ok(costs[0].costPer10k > 0);
  assert.equal(renderTemplate('Hi {{name}}!', { name: 'Zahid' }), 'Hi Zahid!');
});
