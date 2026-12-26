// Demo agents: one made-up customer followed through all six tools. Every result is computed by the same rules the tools use.
import { MATERIALS, PRODUCTS, COMPETITORS } from './data.js?v=5';
import * as L from './logic.js?v=5';

const n = v => Number(v).toLocaleString('en-US');
const LEAD = { id: 'demo-lead', name: 'Harbor Threads (sample)', contact: 'Maya', website: '', evidence: 'Buyer reviews mention orders arriving in plastic bags.', source: '', confidence: 'sample' };
const PACK = { company: 'Harbor Threads (sample)', contact: 'Maya', product: 'Folded clothing', w: '12', l: '14', h: '2', monthly: '3000', fragile: '', goal: '' };
const EMAIL = 'Hi, Maya from Harbor Threads here. We need 12,000 custom poly mailers, 14.5x19, with our logo. maya@harborthreads.example';
const EPR_IN = { revenue: '8000000', caSales: '1500000', states: ['CA', 'CO', 'OR'], tons: { CO: 2, OR: 0.4 } };
const customer = () => ({ id: 'demo-customer', name: PACK.company, email: 'maya@harborthreads.example', delivered: L.isoDay(Date.parse(L.today()) - 30 * L.DAY), qty: '12000', monthly: '3000', lead: '' });
const ANSWER = 'For recycled mailers, buyers often compare EcoEnclose and noissue. EcoPackables is another option for custom printed recycled and compostable mailers.';

export const AGENTS = [
  { id: 'leads', name: 'Lead agent', job: 'Finds a brand with a reason to switch, then writes the email, LinkedIn note and follow-ups.',
    value: 'Sales time goes to brands with public evidence that they ship in plastic, not to a cold list.',
    run: () => ({ steps: [['Search', 'Look for e-commerce brands in the streetwear niche.'], ['Check evidence', LEAD.evidence], ['Keep or drop', `Evidence found, so ${LEAD.name} stays on the list.`], ['Plan the sequence', L.TOUCHES.map(([t, d]) => d ? `${t} on day ${d}` : `${t} today`).join(', ') + '.']], label: 'Email and LinkedIn note it wrote', output: `${L.coldEmail(LEAD)}\n\nLinkedIn note, next day:\n${L.leadMessage(LEAD, 1)}` }),
    load: c => c.setLeads(x => [LEAD, ...x.filter(l => l.id !== LEAD.id)]) },
  { id: 'recommend', name: 'Packaging agent', job: 'Turns the size of a customer’s item into the right mailer and order size.',
    value: 'A buyer gets one clear answer from your own size list before a salesperson steps in.',
    run: () => { const r = L.recommend(PACK); return { steps: [['Read the customer’s item', `${PACK.product}, ${PACK.w} × ${PACK.l} × ${PACK.h} in, ${n(PACK.monthly)} orders a month.`], ['Work out the fit', `The mailer must be at least ${r.need.join(' × ')} in.`], ['Match your range', `${r.size} is the smallest listed size that fits.`]], label: 'Recommendation', output: `${MATERIALS[r.material].name}, ${r.size}\n${MATERIALS[r.material].why}\n\n${r.route}` }; },
    load: c => c.patch(PACK) },
  { id: 'quote', name: 'Quote agent', job: 'Reads a request, checks your minimum and asks for what is missing.',
    value: 'The first reply asks for every missing detail at once. Orders below the custom minimum are pointed to stock instead of being turned away.',
    run: () => { const b = { ...PACK, ...L.parseRequest(EMAIL) }, r = L.scoreQuote(b); return { steps: [['Read the email', `“${EMAIL}”`], ['Pull out the details', `${n(b.qty)} units, ${PRODUCTS[b.material].name.toLowerCase()}, ${b.size}, ${b.print} printed.`], ['Check your minimum', `${n(r.qty)} is ${r.qty >= r.moq ? 'above' : 'below'} the ${n(r.moq)} minimum. Score ${r.score} of 100.`], ['Find the gaps', `Missing: ${r.missing.join(', ')}.`]], label: 'Reply it wrote', output: L.quoteReply(b, r) }; },
    load: c => c.patch({ ...PACK, ...L.parseRequest(EMAIL) }) },
  { id: 'epr', name: 'EPR agent', job: 'Checks which state packaging laws a customer should look at.',
    value: 'You bring customers a useful answer on packaging law, with the official page to confirm it.',
    run: () => { const rows = L.checkEpr(EPR_IN.states, EPR_IN.revenue, EPR_IN.caSales, EPR_IN.tons); return { steps: [['Read the sales footprint', 'Sells in California, Colorado and Oregon. $8M revenue, $1.5M of it in California.'], ...rows.map(r => [`Check ${r.name}`, `${r.law}: ${r.verdict.toLowerCase()}.`]), ['Stop for a person', 'A reviewer must open each official source before the report can be shared.']], label: 'Checklist it built', output: rows.map(r => `${r.name}: ${r.verdict}\n${(r.verdict === 'Likely exempt' ? ['Confirm the exemption on the official page'] : r.duties).map(d => `- ${d}`).join('\n')}\nSource: ${r.url}`).join('\n\n') }; },
    load: c => { c.patch({ company: PACK.company, revenue: EPR_IN.revenue, caSales: EPR_IN.caSales, tons: EPR_IN.tons, eprOk: '' }); c.setStates(EPR_IN.states); } },
  { id: 'reorder', name: 'Reorder agent', job: 'Works out when a customer will run out and reminds them in time.',
    value: 'Custom orders take 8–10 weeks, so a customer who waits until they are low will run out. This asks for the repeat order early enough.',
    run: () => { const c = customer(), r = L.reorder(c); return { steps: [['Read the last order', `${n(c.qty)} units delivered on ${c.delivered}, using ${n(c.monthly)} a month.`], ['Find the run-out date', `Stock ends around ${r.runsOut}.`], ['Allow for lead time', `Taking off 70 days of lead time and 14 days of safety, reorder by ${r.by}. Status: ${r.status.toLowerCase()}.`]], label: 'Reminder it wrote', output: L.reorderEmail(c, r) }; },
    load: c => c.setCustomers(x => [customer(), ...x.filter(y => y.id !== 'demo-customer')]) },
  { id: 'visibility', name: 'AI visibility agent', job: 'Reads AI answers and shows who gets recommended.',
    value: 'You see which buyer questions bring up a competitor first, so you know what content to publish.',
    run: () => { const hits = L.mentions(ANSWER, ['EcoPackables', ...COMPETITORS]); return { steps: [['Ask a buyer question', '“Who sells custom recycled poly mailers?”'], ['Read the answer', `“${ANSWER}” (sample answer written for this demo)`], ['List the brands named', hits.join(', ') + '.']], label: 'Finding', output: `EcoPackables is named in position ${hits.indexOf('EcoPackables') + 1} of ${hits.length}.\nNamed first: ${hits[0]}.` }; },
    load: c => c.setLog(x => [{ id: 'demo-answer', date: L.today(), engine: 'Sample', prompt: 'Who sells custom recycled poly mailers?', text: ANSWER }, ...x.filter(y => y.id !== 'demo-answer')]) },
];
