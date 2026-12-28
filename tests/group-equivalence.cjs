// Run with node tests/group-equivalence.cjs. Timing is diagnostic, not a CI threshold.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const engine = require('../assets/intelligence-engine.js')();

// V2.5 linear scan, retained as a reference independent of the new indexes.
function reference(items, now) {
  const norm = s => String(s || '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  function similarity(a, b) {
    const grams = s => new Set(Array.from({length: Math.max(0, s.length - 2)}, (_, i) => s.slice(i, i + 3)));
    const x = grams(a), y = grams(b);
    let n = 0;
    for (const k of x) if (y.has(k)) n++;
    return x.size + y.size ? 2 * n / (x.size + y.size) : 0;
  }
  const sorted = items.filter(x => x && x.title && x.link).map(x => engine.rank(x, now))
    .sort((a, b) => b.score - a.score || Date.parse(b.published) - Date.parse(a.published));
  const groups = [];
  for (const x of sorted) {
    const n = norm(x.title);
    const old = groups.find(g => x.link === g.link || n === norm(g.title) ||
      (Math.abs(Date.parse(x.published) - Date.parse(g.published)) < 72 * 3600000 &&
       similarity(n, norm(g.title)) > .76));
    if (old) {
      if (x.link !== old.link && !old.related.some(r => r.link === x.link)) old.related.push(x);
    } else groups.push({...x, related: []});
  }
  return groups;
}

const now = Date.parse('2026-12-28T08:00:00+08:00');
const row = (title, link, age = 0) => ({title, link, published: new Date(now - age).toISOString()});
const a = 'abcdefghijklmnopqrstuvwxyz0';
const b = 'abcdefghijklmnopqrstu123456'; // 19 shared grams of 25 each, exactly .76
const close = a.slice(0, -1) + '1';
const limit = 72 * 3600000;
for (const [label, input, count] of [
  ['empty', [null, {}, row('', 'a'), row(a, '')], 0],
  ['exact threshold', [row(a, 'a'), row(b, 'b')], 2],
  ['exactly 72 hours', [row(a, 'a'), row(close, 'b', limit)], 2],
  ['inside 72 hours', [row(a, 'a'), row(close, 'b', limit - 1)], 1],
  ['invalid date', [row(a, 'a'), {...row(close, 'b'), published:'invalid'}], 2],
  ['short titles', [row('a', 'a'), row('B', 'b'), row('A!', 'c', limit)], 2],
  ['earlier similar beats exact link', [row(a, 'a'), row('other', 'b'), row(close, 'b')], 2],
  ['only leaders indexed', [row(a, 'a'), row(close, 'b'), row('other', 'b')], 2],
  ['duplicate related link', [row(a, 'a'), row(close, 'b'), row(close, 'b')], 1],
  ['unicode', [row('冷卻液💧', 'a'), row('冷 卻 液', 'b'), row('𠮷野家', 'c')], 2],
]) {
  const result = engine.group(input, now);
  assert.deepStrictEqual(result, reference(input, now), label);
  assert.equal(result.length, count, label);
}

for (const name of ['news.json', 'staged-news.json']) {
  const {items, generated_at} = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', name), 'utf8'));
  const time = Date.parse(generated_at);
  assert(Number.isFinite(time) && items.length > 0);
  const start = performance.now();
  const result = engine.group(items, time);
  const middle = performance.now();
  const expected = reference(items, time);
  const end = performance.now();
  assert.deepStrictEqual(result, expected, name);
  console.log({name, generated_at, items: items.length, groups: result.length, equal: true,
    reference_ms: Math.round(end - middle), indexed_ms: Math.round(middle - start)});
}
