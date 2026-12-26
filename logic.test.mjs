// Run: node logic.test.mjs
import assert from 'node:assert/strict';
import * as L from './logic.js';
import { AGENTS } from './agents.js';
const now = '2026-12-26';
const full = { qty: '5,000', material: 'poly', size: '10 × 13 in', print: 'custom', deadline: '2027-04-01', shipTo: 'TX', email: 'a@b.co' };
assert.equal(L.scoreQuote(full, now).score, 100);
assert.equal(L.scoreQuote(full, now).status, 'Qualified');
assert.equal(L.scoreQuote({ ...full, qty: 4999 }, now).status, 'Offer stock');
assert.equal(L.scoreQuote({ ...full, qty: 50 }, now).status, 'Below minimum');
assert.equal(L.scoreQuote({ ...full, deadline: '2027-01-10' }, now).status, 'Timeline risk');
assert.equal(L.scoreQuote({}, now).missing.length, 7);
assert.match(L.quoteReply({}, L.scoreQuote({}, now)), /Order quantity/);

assert.deepEqual(L.parseRequest('Hi, need 7.5k custom poly mailers, 10x13, logo. Mail jo@shop.com.'),
  { email: 'jo@shop.com', size: '10 × 13 in', qty: '7500', material: 'poly', print: 'custom' });
assert.equal(L.parseRequest('hello').qty, undefined);

const r = L.recommend({ w: 9, l: 12, h: 0.5, monthly: 2000 });
assert.deepEqual([r.material, r.size, r.isStock, r.qty], ['poly', '10 × 13 in', true, 8000]);
assert.equal(L.recommend({ w: 30, l: 40, h: 2, monthly: 2000 }).isStock, false);
assert.equal(L.recommend({ w: 5, l: 7, h: 1, fragile: 'yes' }).material, 'padded');
const st = L.recommend({ w: 9, l: 12, h: 0.5, monthly: 100 });
assert.deepEqual([st.print, st.qty], ['stock', 1500]);
assert.equal(L.recommend({ w: 30, l: 40, h: 2, monthly: 100 }).print, 'custom');
assert.equal(L.scoreQuote({ ...full, material: 'pouch' }, now).status, 'Below minimum');
assert.equal(L.scoreQuote({ ...full, material: 'pouch', qty: 10000 }, now).status, 'Qualified');
assert.equal(L.parseRequest('12,000 stand-up pouches').material, 'pouch');
for (const [t, m, moq] of [['cotton tote bags', 'tote', 10000], ['premium eurotote bags', 'eurotote', 2000], ['paper shopping bags', 'shopping', 25000], ['take out bags', 'takeout', 25000], ['mailing boxes', 'box', 1000], ['paperboard retail boxes', 'retailbox', 5000], ['bubble mailers', 'bubble', 5000], ['stickers', 'label', 20000]]) {
  const r = L.parseRequest('6,000 ' + t); assert.deepEqual([r.material, r.qty, L.scoreQuote({ ...r, print: 'custom' }, now).moq], [m, '6000', moq], t);
}
assert.equal(L.scoreQuote({ ...full, material: 'bubble', print: 'stock', qty: 150 }, now).status, 'Below minimum');
for (const a of AGENTS) { const d = a.run(); assert.ok(d.steps.length >= 3 && d.output && !/undefined|NaN/.test(JSON.stringify(d)), a.id); }
assert.equal(L.recommend({}), null);

const v = (...a) => L.checkEpr(...a).map(x => x.verdict);
assert.deepEqual(v(['CA', 'OR', 'TX'], 9e6, 2e6, { OR: 3 }), ['Likely obligated', 'Likely obligated']);
assert.deepEqual(v(['CA'], 9e6, 5e5, {}), ['Likely exempt']);
assert.deepEqual(v(['CA'], 9e6, '', {}), ['Check threshold']);
assert.deepEqual(v(['MN'], 9e6, '', { MN: 0.5 }), ['Likely exempt']);
assert.deepEqual(v(['ME', 'CO'], 3e6, '', { ME: 4 }), ['Check threshold', 'Likely exempt']);
assert.deepEqual(v(['OR'], '', '', {}), ['Check threshold']);

assert.deepEqual(L.mentions('Try noissue, then EcoPackables. Arkansas is nice.', ['EcoPackables', 'noissue', 'Arka']), ['noissue', 'EcoPackables']);

const c = L.reorder({ delivered: '2026-10-01', qty: 6000, monthly: 2000, lead: 60 }, now);
assert.deepEqual([c.runsOut, c.by, c.status], ['2026-12-31', '2026-10-18', 'Overdue']);
assert.equal(L.reorder({ delivered: 'x', qty: 1, monthly: 1 }, now), null);

assert.deepEqual(L.parseCsv('\uFEFFName,qty\r\n"Acme, ""Inc""",5\n'), [{ name: 'Acme, "Inc"', qty: '5' }]);
assert.deepEqual(L.parseJsonArray('See [1]. ```json\n[{"a":1}]\n```'), [{ a: 1 }]);
assert.throws(() => L.parseJsonArray('none'));
assert.equal(L.safeUrl('javascript:alert(1)'), '');
// Outreach sequence, today's list and results
{ const now = '2026-12-26', l = { name: 'Acme', sent: ['2026-12-23', '2026-12-24'] };
  assert.deepEqual(L.nextTouch({ name: 'A' }, now), { i: 0, name: 'Cold email', due: now, ready: true });
  assert.deepEqual(L.nextTouch(l, now), { i: 2, name: 'Follow-up email', due: now, ready: true });
  assert.equal(L.nextTouch(l, '2026-12-25').ready, false);
  assert.equal(L.nextTouch({ ...l, replied: true }, now), null);
  assert.equal(L.nextTouch({ ...l, sent: [1, 2, 3, 4] }, now), null);
  assert(L.leadMessage({ name: 'Harbor Threads', contact: 'Maya' }, 1).length <= 200);
  for (const i of [0, 2, 3]) assert.match(L.leadMessage(l, i), /postal address[^]*no thanks/);
  const c = { name: 'Late Co', delivered: '2026-01-01', qty: '1000', monthly: '1000' };
  const d = { leads: [l, { ...l, name: 'B', replied: true }, { name: 'X (sample)', sent: ['2026-12-20'] }], customers: [c], log: [{ date: '2026-11-01', engine: 'ChatGPT', text: 'Try EcoPackables' }], brief: {} };
  assert.deepEqual(L.todayList(d, now).map(t => t.page), ['reorder', 'leads', 'leads', 'visibility']);
  assert.deepEqual(L.results(d).map(r => r[1]), [2, '1 (50%)', 1, '1 of 1']);
  const { hookName } = await import('./api.js');
  assert.deepEqual(['https://hook.eu1.make.com/a', 'https://hooks.zapier.com/x', 'https://me.app.n8n.cloud/w', 'https://hook.make.com.evil.test/', 'http://hooks.zapier.com/x', 'x'].map(hookName).map(x => x || 0), ['Make', 'Zapier', 'n8n', 0, 0, 0]); }
console.log('all passed');
