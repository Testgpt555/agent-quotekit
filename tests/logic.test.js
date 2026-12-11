/* node tests/logic.test.js — no dependencies. */
const assert = require('assert');
const { toCents, fromCents, lineAmountCents, computeTotals, parseCsv, formatMoney } = require('../assets/logic.js');

let checks = 0;
function test(name, fn) {
  try { fn(); checks += 1; }
  catch (error) { console.error('FAIL', name, '\n ', error.message); process.exitCode = 1; }
}

test('toCents parses money strings', () => {
  assert.strictEqual(toCents('12.34'), 1234);
  assert.strictEqual(toCents('$1,200.50'), 120050);
  assert.strictEqual(toCents('abc'), 0);
  assert.strictEqual(toCents(19.99), 1999);
});

test('fromCents rounds to two places', () => {
  assert.strictEqual(fromCents(1000), '10.00');
  assert.strictEqual(fromCents(1005), '10.05');
});

test('line amounts use quantity times rate', () => {
  assert.strictEqual(lineAmountCents(3, 2500), 7500);
  assert.strictEqual(lineAmountCents(0, 2500), 0);
  assert.strictEqual(lineAmountCents(-2, 2500), 0);
});

test('totals apply discount before tax', () => {
  const lines = [{ quantity: 2, rate: '100.00' }, { quantity: 1, rate: '50' }];
  const t = computeTotals(lines, { discountPercent: 10, taxPercent: 21 });
  assert.strictEqual(t.subtotalCents, 25000);
  assert.strictEqual(t.discountCents, 2500);
  assert.strictEqual(t.taxCents, 4725);   // 21% of 225.00
  assert.strictEqual(t.totalCents, 27225);
});

test('discount is clamped to 0..100', () => {
  const lines = [{ quantity: 1, rate: '100' }];
  assert.strictEqual(computeTotals(lines, { discountPercent: 500 }).discountCents, 10000);
  assert.strictEqual(computeTotals(lines, { discountPercent: -5 }).discountCents, 0);
});

test('csv parses quoted fields and skips the header', () => {
  const rows = parseCsv('description,quantity,rate\n"Deep clean, kitchen",2,45.5\nOffice,1,120\n');
  assert.strictEqual(rows.length, 2);
  assert.strictEqual(rows[0].description, 'Deep clean, kitchen');
  assert.strictEqual(rows[0].quantity, 2);
  assert.strictEqual(rows[0].rate, '45.50');
  assert.strictEqual(rows[1].rate, '120.00');
});

test('csv ignores junk lines', () => {
  assert.deepStrictEqual(parseCsv('\n\nnonsense\n'), []);
});

test('money formatting', () => {
  assert.strictEqual(formatMoney(123456), '$1,234.56');
  assert.strictEqual(formatMoney(1000, 'EUR'), '\u20ac10.00');
});

if (!process.exitCode) console.log(`ok — ${checks} checks passed`);
