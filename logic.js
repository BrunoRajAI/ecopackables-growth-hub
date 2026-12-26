import { TERMS, PRODUCTS, SIZES, EPR } from './data.js?v=5';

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
  const qty = text.match(/(\d[\d,]*(?:\.\d+)?)\s*(k)?\s*(?:custom |recycled |compostable |kraft |paper |poly |bubble |honeycomb |padded |printed |branded |garment |clothing |stand-up |flat |coffee |mailing |mailer |shipping |retail |paperboard |shopping |premium |cotton |(?:euro)?tote |take ?out |die ?cut |handle )*(?:units|pieces|pcs|mailers|bags|polybags|pouches|sachets|boxes|totes|eurototes|labels|stickers)\b/i);
  if (qty) out.qty = String(num(qty[1]) * (qty[2] ? 1000 : 1));
  const m = [['eurotote', /euro ?tote/i], ['tote', /\btotes?\b/i], ['takeout', /take.?out/i], ['diecut', /die.?cut/i], ['shopping', /shopping bag/i], ['label', /\b(label|sticker)s?\b/i], ['pouch', /pouch|sachet/i], ['retailbox', /paperboard|retail box/i], ['box', /\bbox(es)?\b/i], ['bag', /poly ?bag|garment bag|clothing bag/i], ['bubble', /bubble/i], ['padded', /padded|honeycomb/i], ['compost', /compost/i], ['kraft', /kraft|paper mailer/i], ['poly', /poly/i]].find(([, r]) => r.test(text));
  if (m) out.material = m[0];
  if (/\b(print(ed|ing)?|logo|branded|artwork|custom)\b/i.test(text)) out.print = 'custom';
  return out;
}

export function scoreQuote(b, now = today()) {
  const qty = num(b.qty), p = PRODUCTS[b.material] || {}, custom = b.print !== 'stock' || p.stock === false, moq = custom ? p.moq || TERMS.customMoq : p.stockMoq || TERMS.stockMoq;
  const days = b.deadline ? Math.round((utc(b.deadline) - utc(now)) / DAY) : null;
  const missing = [
    [!qty, 'order quantity'], [!b.material, 'packaging type'], [!b.size, 'size (width × length)'],
    [!b.print, 'stock or custom printed'], [!b.deadline, 'date you need them by'], [!b.shipTo, 'delivery location'], [!b.email, 'contact email'],
  ].filter(x => x[0]).map(x => x[1]);
  const timeOk = days !== null && (custom ? days >= TERMS.leadDays : days >= 0);
  const parts = [
    ['Minimum order', qty >= moq ? 40 : Math.floor(40 * qty / moq * 0.5), 40],
    ['Timeline', timeOk ? 15 : 0, 15],
    ['Packaging type', b.material ? 10 : 0, 10], ['Size', b.size ? 10 : 0, 10], ['Print type', b.print ? 10 : 0, 10],
    ['Delivery location', b.shipTo ? 10 : 0, 10], ['Contact email', b.email ? 5 : 0, 5],
  ];
  const score = parts.reduce((s, p) => s + p[1], 0);
  const status = !qty ? 'Needs info' : qty < moq ? (custom && p.stock !== false && qty >= (p.stockMoq || TERMS.stockMoq) ? 'Offer stock' : 'Below minimum')
    : days !== null && !timeOk ? 'Timeline risk' : missing.length ? 'Needs info' : 'Qualified';
  return { score, status, parts, missing, moq, qty, days };
}

export function quoteReply(b, r) {
  const mat = PRODUCTS[b.material] ? `the ${PRODUCTS[b.material].name.toLowerCase()}` : 'packaging';
  const L = [`Hi ${b.contact || 'there'},`, '', `Thanks for asking EcoPackables about ${mat}${b.company ? ` for ${b.company}` : ''}.`, ''];
  if (r.status === 'Offer stock') L.push(`Custom printing starts at ${r.moq.toLocaleString('en-US')} units. For ${r.qty.toLocaleString('en-US')} units, our stock range is the better fit. Would you like stock options, or pricing at ${r.moq.toLocaleString('en-US')}?`, '');
  if (r.status === 'Below minimum') L.push(`Our minimum for this order is ${r.moq.toLocaleString('en-US')} units. Could you reach that quantity?`, '');
  if (r.status === 'Timeline risk') L.push(r.days < 0 ? 'The date you gave has already passed. When do you need them?' : `Custom orders usually take 8–10 weeks, and your date is ${r.days} days away. Can it move, or should we check a rush option?`, '');
  if (r.missing.length) L.push('To price this accurately, please send:', ...r.missing.map(m => `- ${m[0].toUpperCase() + m.slice(1)}`), '');
  if (r.status === 'Qualified') L.push(`Your order of ${r.qty.toLocaleString('en-US')} units meets our minimum. I will confirm pricing within one business day. You also get a free digital proof before production.`, '');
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
  const order = monthly ? Math.max(TERMS.customMoq, Math.ceil(monthly * 4 / 500) * 500) : 0;
  // Four months of stock leaves time to reorder within the 8–10 week lead time.
  const months = monthly ? order / monthly : 0;
  const cased = stock ? Math.ceil(Math.max(TERMS.stockMoq, monthly * 2) / stock[2]) * stock[2] : TERMS.customMoq;
  const route = !monthly ? 'Add monthly volume to choose stock or custom.'
    : months > 12 ? `${TERMS.customMoq.toLocaleString('en-US')} custom units would last ${Math.round(months)} months. ${stock ? `Start with ${cased.toLocaleString('en-US')} stock units (${cased / stock[2]} × case of ${stock[2].toLocaleString('en-US')}).` : 'No listed stock size fits, so ask for samples first.'}`
    : `Order ${order.toLocaleString('en-US')} custom units, about ${Math.round(months * 10) / 10} months of supply.`;
  return { material, size: `${size[0]} × ${size[1]} in`, isStock: !!stock, need, route, print: stock && !(monthly && months <= 12) ? 'stock' : 'custom', qty: monthly ? (months > 12 ? cased : order) : '' };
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

// Every commercial email needs a postal address and a way to opt out.
const SIGN = `[Your name]
EcoPackables
[Business postal address]

Not relevant? Reply "no thanks" and I won’t write again.`;
export const coldEmail = l => `Hi ${l.contact || 'there'},

${l.evidence ? `I saw this about ${l.name}’s shipping: ${l.evidence}` : `I was looking at how ${l.name} ships its orders.`}

EcoPackables makes recycled and compostable packaging for e-commerce brands. Custom printing starts at ${TERMS.customMoq.toLocaleString('en-US')} units, with stock sizes for smaller runs.

Would it help to see which mailer fits your best seller? Send me its packed size and I will reply with a recommendation.

Best,
${SIGN}`;

export const reorderEmail = (c, r) => `Hi there,

At your usual pace of ${num(c.monthly).toLocaleString('en-US')} units a month, your last ${num(c.qty).toLocaleString('en-US')} should run out around ${r.runsOut}.

${r.days < 0 ? 'Allowing for production and shipping, now is the time to reorder.' : `To allow for production and shipping, please reorder by ${r.by}.`}

Shall I set up the same order, or has anything changed in size, quantity or artwork?

Best,
[Your name]
EcoPackables`;

// Outreach sequence: [name, days after the first message].
export const TOUCHES = [['Cold email', 0], ['LinkedIn note', 1], ['Follow-up email', 3], ['Last email', 7]];
export function nextTouch(l, now = today()) {
  const i = (l.sent || []).length;
  if (l.replied || i >= TOUCHES.length) return null;
  const due = i ? isoDay(Date.parse(l.sent[i - 1]) + (TOUCHES[i][1] - TOUCHES[i - 1][1]) * DAY) : now;
  return { i, name: TOUCHES[i][0], due, ready: due <= now };
}
export function leadMessage(l, i) {
  const hi = `Hi ${l.contact || 'there'},`;
  if (i === 1) return `${hi} I work with EcoPackables on recycled and compostable mailers and would like to connect with the team at ${l.name}.`;
  if (i === 2) return `${hi}\n\nA quick follow-up on my note about mailers for ${l.name}. If you tell me the size you ship most and roughly how many a month, I can suggest a mailer and a minimum order.\n\nWould that be useful?\n\n${SIGN}`;
  if (i === 3) return `${hi}\n\nThis is my last email about this. If packaging is not a priority now, no problem. If someone else at ${l.name} looks after it, could you point me to them?\n\n${SIGN}`;
  return coldEmail(l);
}
const real = xs => xs.filter(x => !/sample/i.test(x.name || x.engine || ''));
// What the founder should act on today. Late reorders come first because stock-outs cost an existing customer.
export function todayList({ leads, customers, log, brief }, now = today()) {
  const list = customers.map(c => [c, reorder(c, now)]).filter(([, r]) => r && r.status !== 'OK').sort((a, b) => a[1].days - b[1].days)
    .map(([c, r]) => ({ page: 'reorder', text: `Remind ${c.name || 'a customer'} to reorder`, why: `${r.status}. Reorder by ${r.by}.` }));
  if (Object.values(brief).some(Boolean)) { const q = scoreQuote(brief); if (q.missing.length) list.push({ page: 'quote', text: `Finish the quote for ${brief.company || 'the open request'}`, why: `Missing: ${q.missing.join(', ')}.` }); }
  for (const l of leads) { const t = nextTouch(l, now); if (t?.ready) list.push({ page: 'leads', text: `${t.name} to ${l.name}`, why: t.i ? `Due ${t.due}.` : 'New brand, not contacted yet.' }); }
  const last = log.map(r => r.date).sort().pop();
  if (last && Date.parse(now) - Date.parse(last) >= 30 * DAY) list.push({ page: 'visibility', text: 'Check AI answers again', why: `Last checked ${last}.` });
  return list;
}
// Counted from saved records only. Sample records are left out.
export function results({ leads, customers, log }) {
  const sent = real(leads).filter(l => l.sent?.length), replied = sent.filter(l => l.replied).length, answers = real(log);
  return [['Brands contacted', sent.length], ['Replies', sent.length ? `${replied} (${Math.round(100 * replied / sent.length)}%)` : 0], ['Customers tracked', real(customers).length],
    ['AI answers naming you', answers.length ? `${answers.filter(r => mentions(r.text, ['EcoPackables']).length).length} of ${answers.length}` : 0]];
}
