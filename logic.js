import { TERMS, MATERIALS, SIZES, EPR } from './data.js';

export const DAY = 864e5;
const num = v => { const n = parseFloat(String(v ?? '').replace(/,/g, '')); return Number.isFinite(n) && n > 0 ? n : 0; };
const utc = iso => Date.parse(iso + 'T00:00:00Z');
export const isoDay = ms => new Date(ms).toISOString().slice(0, 10);
export const today = () => { const d = new Date(); return isoDay(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); };

export function parseRequest(text) {
  const out = {};
  const email = text.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/);
  if (email) out.email = email[0];
  const size = text.match(/(\d+(?:\.\d+)?)\s*(?:"|in(?:ches)?)?\s*[x×]\s*(\d+(?:\.\d+)?)/i);
  if (size) out.size = `${size[1]} × ${size[2]} in`;
  const qty = text.match(/(\d[\d,]*(?:\.\d+)?)\s*(k)?\s*(?:custom |recycled |compostable |kraft |poly |bubble |padded |printed |branded )*(?:units|pieces|pcs|mailers|bags)\b/i);
  if (qty) out.qty = String(num(qty[1]) * (qty[2] ? 1000 : 1));
  const m = [['compost', /compost/i], ['padded', /bubble|padded/i], ['kraft', /kraft|paper mailer/i], ['poly', /poly/i]].find(([, r]) => r.test(text));
  if (m) out.material = m[0];
  if (/\b(print(ed|ing)?|logo|branded|artwork|custom)\b/i.test(text)) out.print = 'custom';
  return out;
}

export function scoreQuote(b, now = today()) {
  const qty = num(b.qty), custom = b.print !== 'stock', moq = custom ? TERMS.customMoq : TERMS.stockMoq;
  const days = b.deadline ? Math.round((utc(b.deadline) - utc(now)) / DAY) : null;
  const missing = [
    [!qty, 'order quantity'], [!b.material, 'mailer material'], [!b.size, 'mailer size (width × length)'],
    [!b.print, 'stock or custom printed'], [!b.deadline, 'date you need them by'], [!b.shipTo, 'delivery location'], [!b.email, 'contact email'],
  ].filter(x => x[0]).map(x => x[1]);
  const timeOk = days !== null && (custom ? days >= TERMS.leadDays : days >= 0);
  const parts = [
    ['Minimum order', qty >= moq ? 40 : Math.floor(40 * qty / moq * 0.5), 40],
    ['Timeline', timeOk ? 15 : 0, 15],
    ['Material', b.material ? 10 : 0, 10], ['Size', b.size ? 10 : 0, 10], ['Print type', b.print ? 10 : 0, 10],
    ['Delivery location', b.shipTo ? 10 : 0, 10], ['Contact email', b.email ? 5 : 0, 5],
  ];
  const score = parts.reduce((s, p) => s + p[1], 0);
  const status = !qty ? 'Needs info' : qty < moq ? (custom && qty >= TERMS.stockMoq ? 'Offer stock' : 'Below minimum')
    : days !== null && !timeOk ? 'Timeline risk' : missing.length ? 'Needs info' : 'Qualified';
  return { score, status, parts, missing, moq, qty, days };
}

export function quoteReply(b, r) {
  const mat = b.material ? MATERIALS[b.material].name.toLowerCase() + 's' : 'mailers';
  const L = [`Hi ${b.contact || 'there'},`, '', `Thanks for asking EcoPackables about ${mat}${b.company ? ` for ${b.company}` : ''}.`, ''];
  if (r.status === 'Offer stock') L.push(`Custom printing starts at ${r.moq.toLocaleString('en-US')} units. For ${r.qty.toLocaleString('en-US')} units, our stock mailers are the better fit. Would you like stock options, or pricing at ${r.moq.toLocaleString('en-US')}?`, '');
  if (r.status === 'Below minimum') L.push(`Our minimum for this order is ${r.moq.toLocaleString('en-US')} units. Could you reach that quantity?`, '');
  if (r.status === 'Timeline risk') L.push(r.days < 0 ? 'The date you gave has already passed. When do you need them?' : `Custom orders usually take 8–10 weeks, and your date is ${r.days} days away. Can it move, or should we check a rush option?`, '');
  if (r.missing.length) L.push('To price this accurately, please send:', ...r.missing.map(m => `- ${m[0].toUpperCase() + m.slice(1)}`), '');
  if (r.status === 'Qualified') L.push(`Your order of ${r.qty.toLocaleString('en-US')} units meets our minimum. I will send pricing and a sample option next.`, '');
  return L.concat('Best,', '[Your name]', 'EcoPackables').join('\n');
}

export function recommend(b) {
  const [w, l, h] = [num(b.w), num(b.l), num(b.h)];
  if (!w || !l) return null;
  const material = b.fragile === 'yes' ? 'padded' : b.goal === 'compost' ? 'compost' : b.goal === 'paper' ? 'kraft' : 'poly';
  const pad = material === 'padded' ? 1 : 0.5;
  // Flat mailer must cover half the item's girth across, and its length plus depth down.
  const need = [Math.min(w, l) + h + pad, Math.max(w, l) + h + pad];
  const stock = SIZES[material].find(s => s[0] >= need[0] && s[1] >= need[1]);
  const custom = need.map(Math.ceil), size = stock || custom, monthly = num(b.monthly);
  const order = monthly ? Math.max(TERMS.customMoq, Math.ceil(monthly * 3 / 500) * 500) : 0;
  const months = monthly ? order / monthly : 0;
  const route = !monthly ? 'Add monthly volume to choose stock or custom.'
    : months > 12 ? `${TERMS.customMoq.toLocaleString('en-US')} custom units would last ${Math.round(months)} months. ${stock ? 'Start with stock.' : 'No listed stock size fits, so ask for sample sizes first.'}`
    : `Order ${order.toLocaleString('en-US')} custom units, about ${Math.round(months * 10) / 10} months of supply.`;
  return { material, size: `${size[0]} × ${size[1]} in`, isStock: !!stock, need, route, print: monthly && months <= 12 ? 'custom' : 'stock', qty: monthly ? (months > 12 ? Math.ceil(Math.max(TERMS.stockMoq, monthly * 2)) : order) : '' };
}

export function checkEpr(states, revenue, stateSales, tons) {
  const known = v => String(v ?? '').trim() !== '' && Number.isFinite(+v) && +v >= 0;
  return states.filter(s => EPR[s]).map(s => {
    const e = EPR[s], rev = s === 'CA' ? stateSales : revenue, t = tons?.[s];
    const light = e.tons && known(t) && +t < e.tons, small = known(rev) && +rev < e.rev;
    const unsure = !known(rev) || (e.revHigh && +rev < e.revHigh) || (e.tons && !known(t));
    return { code: s, ...e, verdict: light || small ? 'Likely exempt' : unsure ? 'Check threshold' : 'Likely obligated' };
  });
}

const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
export function mentions(answer, brands) {
  return brands.map(b => ({ b, i: answer.search(new RegExp(`(?<![\\p{L}\\p{N}])${esc(b)}(?![\\p{L}\\p{N}])`, 'iu')) }))
    .filter(x => x.i >= 0).sort((a, b) => a.i - b.i).map(x => x.b);
}

export function reorder(c, now = today()) {
  const qty = num(c.qty), use = num(c.monthly), start = utc(c.delivered);
  if (!qty || !use || Number.isNaN(start)) return null;
  const lead = String(c.lead ?? '').trim() === '' ? TERMS.leadDays : Math.max(0, +c.lead || 0);
  const runsOut = start + Math.floor(qty / (use / 30.4)) * DAY;
  const by = runsOut - (lead + 14) * DAY; // 14 = safety days
  const days = Math.round((by - utc(now)) / DAY);
  return { runsOut: isoDay(runsOut), by: isoDay(by), days, status: days < 0 ? 'Overdue' : days <= 21 ? 'Due soon' : 'OK' };
}

export function parseCsv(text) {
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { cell += c; i++; } else if (c === '"') q = false; else cell += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (c !== '\r') cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const [head, ...body] = rows.filter(r => r.some(x => x.trim()));
  if (!head) return [];
  const keys = head.map(h => h.replace(/^\uFEFF/, '').trim().toLowerCase());
  return body.map(r => Object.fromEntries(keys.map((k, i) => [k, (r[i] ?? '').trim()])));
}

export function parseJsonArray(text) {
  // Prose before the array can hold brackets such as [1], so try each one.
  const end = text.lastIndexOf(']');
  for (let i = text.indexOf('['); i >= 0 && i < end; i = text.indexOf('[', i + 1)) {
    try { const v = JSON.parse(text.slice(i, end + 1)); if (Array.isArray(v) && v.every(x => x && typeof x === 'object')) return v; } catch { /* next bracket */ }
  }
  throw new Error('The AI reply was not in the expected format. Try again.');
}

export const safeUrl = u => { try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x.href : ''; } catch { return ''; } };
