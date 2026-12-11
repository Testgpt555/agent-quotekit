/* QuoteKit calculation core — pure functions, no DOM, tested by tests/logic.test.js.
   Money is handled in integer cents so rounding is predictable. */

function toCents(value) {
  const text = String(value ?? '').replace(/[^0-9.,-]/g, '').replace(/,/g, '');
  const number = Number.parseFloat(text);
  if (!Number.isFinite(number)) return 0;
  return Math.round(number * 100);
}

function fromCents(cents) {
  return (Math.round(cents) / 100).toFixed(2);
}

function lineAmountCents(quantity, rateCents) {
  const qty = Number(quantity) || 0;
  if (qty <= 0) return 0;
  return Math.round(qty * rateCents);
}

function computeTotals(lines, options = {}) {
  const subtotal = (lines || []).reduce(
    (sum, line) => sum + lineAmountCents(line.quantity, toCents(line.rate)), 0);
  const discountPercent = Math.min(Math.max(Number(options.discountPercent) || 0, 0), 100);
  const taxPercent = Math.max(Number(options.taxPercent) || 0, 0);
  const discount = Math.round(subtotal * discountPercent / 100);
  const taxable = subtotal - discount;
  const tax = Math.round(taxable * taxPercent / 100);
  return {
    subtotalCents: subtotal,
    discountCents: discount,
    taxCents: tax,
    totalCents: taxable + tax,
  };
}

/* CSV: description,quantity,rate — a header row is optional and ignored. */
function parseCsv(text) {
  const rows = [];
  for (const raw of String(text || '').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const cells = line.match(/("([^"]|"")*"|[^,]*)(,|$)/g) || [];
    const clean = cells
      .map(cell => cell.replace(/,$/, '').trim())
      .map(cell => (cell.startsWith('"') && cell.endsWith('"')
        ? cell.slice(1, -1).replace(/""/g, '"') : cell));
    if (clean.length < 3) continue;
    const [description, quantity, rate] = clean;
    if (/^(description|item|name)$/i.test(description) && !Number.isFinite(Number(quantity))) continue;
    rows.push({
      description,
      quantity: Number(String(quantity).replace(',', '.')) || 0,
      rate: fromCents(toCents(rate)),
    });
  }
  return rows;
}

function formatMoney(cents, currency = 'USD') {
  const symbol = ({ USD: '$', EUR: '\u20ac', GBP: '\u00a3', ARS: '$' })[currency] || '';
  const value = (Math.round(cents) / 100).toLocaleString('en-US', {
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  });
  return symbol ? `${symbol}${value}` : `${value} ${currency}`;
}

if (typeof window !== 'undefined') {
  window.QuoteKitLogic = { toCents, fromCents, lineAmountCents, computeTotals, parseCsv, formatMoney };
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { toCents, fromCents, lineAmountCents, computeTotals, parseCsv, formatMoney };
}
