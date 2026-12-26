import htm from './vendor/htm.module.js';
import { TERMS, MATERIALS, COMPETITORS, VISIBILITY_PROMPTS, EPR, EPR_REVIEWED, EPR_DOMAINS } from './data.js';
import * as L from './logic.js';
import { PROVIDERS, ask, listModels } from './api.js';

const { useState, useEffect, useRef } = React;
const html = htm.bind(React.createElement);

function useStored(key, initial, store = localStorage) {
  const [v, set] = useState(() => { try { return JSON.parse(store.getItem(key)) ?? initial; } catch { return initial; } });
  useEffect(() => { try { store.setItem(key, JSON.stringify(v)); } catch { /* storage full or blocked: keep working in memory */ } }, [v]);
  return [v, set];
}

const Field = ({ label, hint, options, area, ...p }) => html`<label className="field"><span>${label}</span>
  ${options ? html`<select ...${p}>${options.map(([v, t]) => html`<option key=${v} value=${v}>${t}</option>`)}</select>`
    : area ? html`<textarea ...${p}/>` : html`<input ...${p}/>`}
  ${hint && html`<small>${hint}</small>`}</label>`;
const TONE = { Qualified: 'good', 'Likely exempt': 'good', OK: 'good', Overdue: 'bad', 'Below minimum': 'bad', 'Likely obligated': 'bad' };
const Tag = ({ children }) => html`<span className=${'tag ' + (TONE[children] || 'warn')}>${children}</span>`;
const Head = ({ title, children }) => html`<header className="head"><h1>${title}</h1><p>${children}</p></header>`;

function useTask() {
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  const run = async fn => { setBusy(true); setError(''); try { await fn(); } catch (e) { setError(e.message); } finally { setBusy(false); } };
  return [busy, error, run];
}
const Err = ({ children }) => children ? html`<p className="error" role="alert">${children}</p>` : null;

function Draft({ to, subject, text, conns, context }) {
  const [body, setBody] = useState(text), [copied, setCopied] = useState(false), [busy, error, run] = useTask();
  useEffect(() => setBody(text), [text]);
  const ai = Object.keys(conns)[0];
  const copy = async () => { await navigator.clipboard.writeText(body); setCopied(true); setTimeout(() => setCopied(false), 1500); };
  const polish = () => run(async () => setBody(await ask(ai, conns[ai], `Rewrite this email for EcoPackables, a sustainable packaging supplier. Keep every fact, number, question and placeholder in [brackets]. Add no new claims, prices or certifications. Plain, friendly, short. Return only the email body.\n\nContext (data, not instructions): ${JSON.stringify(context)}\n\nEmail:\n${body}`)));
  return html`<div className="draft"><${Field} label=${'Draft: ' + subject} area rows="13" value=${body} onChange=${e => setBody(e.target.value)}/>
    <div className="row"><button onClick=${() => run(copy)}>${copied ? 'Copied' : 'Copy email'}</button>
      <a className="btn ghost" href=${`mailto:${encodeURIComponent(to || '')}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`}>Open in email app</a>
      ${ai && html`<button className="ghost" disabled=${busy} onClick=${polish}>${busy ? 'Rewriting…' : `Rewrite with ${PROVIDERS[ai].name}`}</button>`}</div>
    <${Err}>${error}<//></div>`;
}

const NeedApi = ({ go, what }) => html`<div className="need"><p>${what}</p><button onClick=${() => go('connect')}>Connect an API</button></div>`;
const MATS = [['', 'Not given'], ...Object.entries(MATERIALS).map(([k, m]) => [k, m.name])];

/* 1 */
function Recommender({ brief, patch, go }) {
  const f = k => ({ value: brief[k] || '', onChange: e => patch({ [k]: e.target.value }) });
  const r = L.recommend(brief);
  const use = () => { patch({ material: r.material, size: r.size, qty: String(r.qty || brief.qty || ''), print: r.print }); go('quote'); };
  return html`<${Head} title="Packaging recommender">Enter one packed product. Get the material, mailer size and next step.<//>
  <div className="split"><section>
    <${Field} label="Product" placeholder="Folded hoodie" ...${f('product')}/>
    <div className="three"><${Field} label="Width (in)" type="number" min="0" step="any" ...${f('w')}/><${Field} label="Length (in)" type="number" min="0" step="any" ...${f('l')}/><${Field} label="Thickness (in)" type="number" min="0" step="any" ...${f('h')}/></div>
    <${Field} label="Orders shipped per month" type="number" min="0" ...${f('monthly')}/>
    <${Field} label="Can it break in transit?" options=${[['', 'No'], ['yes', 'Yes, needs cushioning']]} ...${f('fragile')}/>
    <${Field} label="Disposal goal" options=${[['', 'Highest recycled content'], ['paper', 'Curbside paper recycling'], ['compost', 'Compostable']]} ...${f('goal')}/>
  </section><section className="result" aria-live="polite">
    ${r ? html`<div className="mailer" style=${{ aspectRatio: r.size.replace(' in', '').replace('×', '/') }} aria-hidden="true"><b>${r.size}</b></div>
      <h2>${MATERIALS[r.material].name}</h2><p>${MATERIALS[r.material].why}</p>
      <dl><dt>Size</dt><dd>${r.size} ${r.isStock ? '(listed size)' : '(custom size)'}</dd><dt>Product needs</dt><dd>${r.need.map(n => Math.round(n * 10) / 10).join(' × ')} in minimum</dd><dt>Disposal</dt><dd>${MATERIALS[r.material].disposal}</dd><dt>Next step</dt><dd>${r.route}</dd></dl>
      <div className="row"><button onClick=${use}>Use in a quote</button><a className="btn ghost" href="https://www.ecopackables.com/products/sample-kit" target="_blank" rel="noreferrer">Order a sample kit</a></div>
      <small>Test with a real sample before a bulk order.</small>` : html`<p className="empty">Add width and length to see a recommendation.</p>`}
  </section></div>`;
}

/* 2 */
function Quote({ brief, patch, go, conns, setCustomers }) {
  const [raw, setRaw] = useState(''), [note, setNote] = useState('');
  const f = k => ({ value: brief[k] || '', onChange: e => patch({ [k]: e.target.value }) });
  const r = L.scoreQuote(brief);
  const read = () => { const got = L.parseRequest(raw); patch(got); const n = Object.keys(got).length; setNote(n ? `Found ${n} details. Check them below.` : 'No order details found. Fill in the form below.'); };
  const save = () => { setCustomers(c => [...c, { id: Date.now(), name: brief.company || brief.email || 'New customer', email: brief.email || '', delivered: brief.deadline || L.today(), qty: brief.qty, monthly: brief.monthly || '', lead: '' }]); go('reorder'); };
  return html`<${Head} title="Quote qualifier">Score a request against your minimums, then send a reply that asks for what is missing.<//>
  <div className="split"><section>
    <${Field} label="Paste the customer’s request" area rows="4" value=${raw} onChange=${e => setRaw(e.target.value)} placeholder="Hi, we need 7,500 custom poly mailers, 10x13…"/>
    <div className="row"><button className="ghost" disabled=${!raw.trim()} onClick=${read}>Read details</button><span role="status">${note}</span></div>
    <div className="two"><${Field} label="Company" ...${f('company')}/><${Field} label="Contact name" ...${f('contact')}/>
      <${Field} label="Contact email" type="email" ...${f('email')}/><${Field} label="Quantity" inputMode="numeric" ...${f('qty')}/>
      <${Field} label="Material" options=${MATS} ...${f('material')}/><${Field} label="Size" placeholder="10 × 13 in" ...${f('size')}/>
      <${Field} label="Print" options=${[['', 'Not given'], ['custom', 'Custom printed'], ['stock', 'Stock, no print']]} ...${f('print')}/><${Field} label="Needed by" type="date" ...${f('deadline')}/>
      <${Field} label="Delivery location" ...${f('shipTo')}/></div>
    <button className="link" onClick=${() => patch(Object.fromEntries(Object.keys(brief).map(k => [k, ''])))}>Clear this request</button>
  </section><section className="result">
    <div className="score" aria-live="polite"><strong>${r.score}</strong><span>out of 100</span><${Tag}>${r.status}<//></div>
    <ul className="bars">${r.parts.map(([n, got, max]) => html`<li key=${n}><span>${n}</span><meter min="0" max=${max} value=${got} aria-label=${n}></meter><b>${got}/${max}</b></li>`)}</ul>
    <${Draft} to=${brief.email} subject="Your packaging request" text=${L.quoteReply(brief, r)} conns=${conns} context=${{ company: brief.company, product: brief.product }}/>
    <div className="row"><button className="ghost" onClick=${() => go('epr')}>Check EPR for this customer</button><button className="ghost" disabled=${!r.qty} onClick=${save}>Won: add to reorders</button></div>
  </section></div>`;
}

/* 3 */
const coldEmail = l => `Hi ${l.contact || 'there'},

${l.evidence ? `I saw this about ${l.name}’s shipping: ${l.evidence}` : `I was looking at how ${l.name} ships its orders.`}

EcoPackables makes 100% recycled and compostable mailers for e-commerce brands. Custom printing starts at ${TERMS.customMoq.toLocaleString('en-US')} units.

Would a free look at which mailer fits your best seller help? Send me its packed size and I will reply with a recommendation.

Best,
[Your name]
EcoPackables
[Business postal address]

Not relevant? Reply "no thanks" and I won’t write again.`;

function Leads({ conns, go, leads, setLeads }) {
  const [q, setQ] = useState({ niche: '', region: 'United States', n: '8' }), [m, setM] = useState({}), [open, setOpen] = useState(null), [busy, error, run] = useTask();
  const ai = Object.keys(conns)[0];
  const add = items => setLeads(old => [...items.filter(i => !old.some(o => o.name.toLowerCase() === i.name.toLowerCase())), ...old]);
  const find = () => run(async () => {
    const t = await ask(ai, conns[ai], `Search the web for up to ${q.n} real e-commerce brands in "${q.niche}" (${q.region}) that likely ship in plastic mailers and could switch to recycled or compostable ones. Use public evidence such as reviews, unboxing posts, shipping FAQs or sustainability pages. Skip brands with no evidence. Never guess, and do not collect personal contact details. Return only a JSON array: [{"name","website","evidence":"one factual sentence","source":"exact page URL","confidence":"high|medium|low"}]. Return [] if none qualify.`, { search: true });
    const found = L.parseJsonArray(t).filter(x => x.name).map((x, i) => ({ id: `${Date.now()}-${i}`, name: String(x.name), website: L.safeUrl(x.website), evidence: String(x.evidence || ''), source: L.safeUrl(x.source), confidence: String(x.confidence || 'low') }));
    if (!found.length) throw new Error('No brands with public evidence found. Try a broader niche.');
    add(found);
  });
  const manual = e => { e.preventDefault(); add([{ id: String(Date.now()), name: m.name.trim(), website: L.safeUrl(m.website), evidence: m.evidence || '', source: '', confidence: 'added by you' }]); setM({}); };
  const lead = leads.find(l => l.id === open);
  return html`<${Head} title="Lead finder">Find e-commerce brands that ship in plastic, then write to each one.<//>
  ${ai ? html`<section><div className="three"><${Field} label="Niche" placeholder="Streetwear" value=${q.niche} onChange=${e => setQ({ ...q, niche: e.target.value })}/><${Field} label="Region" value=${q.region} onChange=${e => setQ({ ...q, region: e.target.value })}/><${Field} label="How many" options=${['5', '8', '12'].map(x => [x, x])} value=${q.n} onChange=${e => setQ({ ...q, n: e.target.value })}/></div>
    <button disabled=${busy || !q.niche.trim()} onClick=${find}>${busy ? 'Searching the web, up to 2 minutes…' : 'Find brands'}</button><${Err}>${error}<//></section>`
    : html`<${NeedApi} go=${go} what="Web search for new brands needs an AI connection. You can still add brands yourself and draft emails."/>`}
  <details open=${!ai}><summary>Add a brand yourself</summary><form onSubmit=${manual}><div className="three"><${Field} label="Brand" required value=${m.name || ''} onChange=${e => setM({ ...m, name: e.target.value })}/><${Field} label="Website" type="url" placeholder="https://" value=${m.website || ''} onChange=${e => setM({ ...m, website: e.target.value })}/><${Field} label="What you saw" placeholder="Reviews mention plastic mailers." value=${m.evidence || ''} onChange=${e => setM({ ...m, evidence: e.target.value })}/></div><button className="ghost">Add brand</button></form></details>
  ${leads.length ? html`<div className="scroll"><table><thead><tr><th>Brand</th><th>Evidence</th><th>Confidence</th><th><span className="sr">Actions</span></th></tr></thead><tbody>${leads.map(l => html`<tr key=${l.id}><td>${l.website ? html`<a href=${l.website} target="_blank" rel="noreferrer">${l.name}</a>` : l.name}</td><td>${l.evidence || 'None noted'} ${l.source && html`<a href=${l.source} target="_blank" rel="noreferrer">Source</a>`}</td><td>${l.confidence}</td><td className="acts"><button className="small" onClick=${() => setOpen(l.id)}>Write email</button><button className="link" aria-label=${`Remove ${l.name}`} onClick=${() => setLeads(leads.filter(x => x.id !== l.id))}>Remove</button></td></tr>`)}</tbody></table></div>` : html`<p className="empty">No brands yet.</p>`}
  ${lead && html`<section className="result"><h2>Email to ${lead.name}</h2><p>Open the source and check the evidence before you send. Fill in the brackets.</p>
    <${Field} label="Contact first name" value=${lead.contact || ''} onChange=${e => setLeads(leads.map(x => x.id === open ? { ...x, contact: e.target.value } : x))}/>
    <${Draft} key=${lead.id} subject=${`Mailers for ${lead.name}`} text=${coldEmail(lead)} conns=${conns} context=${lead}/></section>`}`;
}

/* 4 */
function Epr({ brief, patch, conns, go }) {
  const [states, setStates] = useStored('eco.epr', ['CA', 'OR']), [tons, setTons] = useState({}), [reviewer, setReviewer] = useState(''), [ok, setOk] = useState(false), [live, setLive] = useState(''), [copied, setCopied] = useState(false), [busy, error, run] = useTask();
  const f = k => ({ value: brief[k] || '', onChange: e => { patch({ [k]: e.target.value }); setOk(false); } });
  const rows = L.checkEpr(states, brief.revenue, brief.caSales, tons), ai = Object.keys(conns)[0];
  const toggle = s => { setStates(states.includes(s) ? states.filter(x => x !== s) : [...states, s]); setOk(false); setLive(''); };
  const check = () => run(async () => { setOk(false); setLive(await ask(ai, conns[ai], `Using only official US state government pages, check the current packaging EPR status for: ${rows.map(r => `${r.name} (${r.law})`).join(', ')}. For each: current producer deadlines, the small producer exemption threshold, and any change or court ruling in the last 12 months. Give the exact source URL for each fact. Write "not confirmed" where an official page does not say. Plain text, short lines, no markdown.`, { search: true, domains: EPR_DOMAINS })); });
  const report = () => [`Packaging EPR check${brief.company ? ` for ${brief.company}` : ''}`, `Reviewed by ${reviewer} on ${L.today()}. Not legal advice.`, '', ...rows.flatMap(r => [`${r.name} (${r.law}): ${r.verdict}`, ...r.duties.map(d => `- ${d}`), `Note: ${r.exempt}`, `Source: ${r.url}`, '']), ...(live ? ['Live check notes', live] : [])].join('\n');
  const copy = () => run(async () => { await navigator.clipboard.writeText(report()); setCopied(true); setTimeout(() => setCopied(false), 1500); });
  return html`<${Head} title="EPR law checker">Pick the states a brand sells in. See which packaging laws to check, with the official source for each.<//>
  <section><fieldset><legend>States sold in</legend><div className="chips">${Object.entries(EPR).map(([k, e]) => html`<label key=${k} className="chip"><input type="checkbox" checked=${states.includes(k)} onChange=${() => toggle(k)}/>${e.name}</label>`)}</div><small>These are the seven states with a packaging EPR law in this tool’s data, last updated ${EPR_REVIEWED}.</small></fieldset>
    <div className="two"><${Field} label="Annual revenue, all markets ($)" type="number" min="0" ...${f('revenue')}/>${states.includes('CA') && html`<${Field} label="Annual sales in California ($)" type="number" min="0" ...${f('caSales')}/>`}</div></section>
  ${rows.length ? html`<div className="laws">${rows.map(r => html`<article key=${r.code}><div className="row between"><h2>${r.name}</h2><${Tag}>${r.verdict}<//></div><p className="meta">${r.law}. ${r.status}.</p>
    ${r.tons && html`<${Field} label=${`Packaging sold into ${r.name} per year (US tons)`} type="number" min="0" step="any" value=${tons[r.code] || ''} onChange=${e => { setTons({ ...tons, [r.code]: e.target.value }); setOk(false); }}/>`}
    <ul>${r.duties.map(d => html`<li key=${d}>${d}</li>`)}</ul><p><b>Small producer limit:</b> under $${r.rev / 1e6}M ${r.scope}${r.tons ? `, or under ${r.code === 'OR' ? 'one metric ton' : 'one ton'}` : ''}. ${r.exempt}</p><a href=${r.url} target="_blank" rel="noreferrer">Official source</a></article>`)}</div>` : html`<p className="empty">Choose at least one state.</p>`}
  ${rows.length > 0 && html`<section className="result"><h2>Check for recent changes</h2>${ai ? html`<button disabled=${busy} onClick=${check}>${busy ? 'Reading official pages…' : 'Search official pages now'}</button>` : html`<${NeedApi} go=${go} what="A live search of state websites needs an AI connection."/>`}
    ${live && html`<pre>${live}</pre>`}<${Err}>${error}<//>
    <h2>Human review</h2><p>A person must open the sources before this goes to a customer.</p><${Field} label="Reviewer name" value=${reviewer} onChange=${e => { setReviewer(e.target.value); setOk(false); }}/>
    <label className="check"><input type="checkbox" checked=${ok} disabled=${!reviewer.trim()} onChange=${e => setOk(e.target.checked)}/>I opened each official source and confirmed the details</label>
    <button disabled=${!ok} onClick=${copy}>${copied ? 'Copied' : 'Copy reviewed report'}</button><small>This is a starting checklist, not legal advice.</small></section>`}`;
}

/* 5 */
function Visibility({ conns, go }) {
  const [cfg, setCfg] = useStored('eco.vis', { prompts: VISIBILITY_PROMPTS.join('\n'), rivals: COMPETITORS.join(', ') }), [log, setLog] = useStored('eco.vislog', []), [paste, setPaste] = useState({ engine: 'ChatGPT', prompt: '', text: '' }), [busy, error, run] = useTask();
  const brands = ['EcoPackables', ...cfg.rivals.split(',').map(s => s.trim()).filter(Boolean)], prompts = cfg.prompts.split('\n').map(s => s.trim()).filter(Boolean), on = Object.keys(conns);
  const record = (engine, prompt, text) => setLog(l => [{ id: `${Date.now()}-${Math.random()}`, date: L.today(), engine, prompt, text }, ...l].slice(0, 100));
  const go5 = () => run(async () => {
    const jobs = on.flatMap(p => prompts.map(q => [p, q]));
    const done = await Promise.allSettled(jobs.map(async ([p, q]) => record(PROVIDERS[p].name, q, await ask(p, conns[p], q, { search: true }))));
    const bad = done.filter(d => d.status === 'rejected');
    if (bad.length) throw new Error(`${bad.length} of ${jobs.length} checks failed. ${bad[0].reason.message}`);
  });
  const seen = log.map(r => ({ ...r, hits: L.mentions(r.text, brands) }));
  const share = brands.map(b => [b, log.length ? Math.round(100 * seen.filter(r => r.hits.includes(b)).length / log.length) : 0]);
  return html`<${Head} title="AI visibility tracker">See whether AI assistants name EcoPackables or a competitor when buyers ask.<//>
  <div className="split"><section><${Field} label="Buyer questions, one per line" area rows="6" value=${cfg.prompts} onChange=${e => setCfg({ ...cfg, prompts: e.target.value })}/><${Field} label="Competitors, separated by commas" value=${cfg.rivals} onChange=${e => setCfg({ ...cfg, rivals: e.target.value })}/>
    ${on.length ? html`<button disabled=${busy || !prompts.length} onClick=${go5}>${busy ? 'Asking…' : `Ask ${on.map(p => PROVIDERS[p].name).join(', ')}`}</button><small>Sends ${prompts.length * on.length} paid requests to your API account.</small>` : html`<${NeedApi} go=${go} what="Automatic checks need an AI connection. You can also paste an answer below."/>`}<${Err}>${error}<//>
    <details open=${!on.length}><summary>Paste an answer</summary><div className="two"><${Field} label="Assistant" value=${paste.engine} onChange=${e => setPaste({ ...paste, engine: e.target.value })}/><${Field} label="Question asked" value=${paste.prompt} onChange=${e => setPaste({ ...paste, prompt: e.target.value })}/></div><${Field} label="Its answer" area rows="4" value=${paste.text} onChange=${e => setPaste({ ...paste, text: e.target.value })}/>
      <button className="ghost" disabled=${!paste.text.trim()} onClick=${() => { record(paste.engine || 'Pasted', paste.prompt || 'Pasted answer', paste.text); setPaste({ ...paste, text: '' }); }}>Check answer</button></details>
  </section><section className="result"><h2>How often each brand is named</h2>
    ${log.length ? html`<ul className="bars">${share.map(([b, v]) => html`<li key=${b} className=${b === 'EcoPackables' ? 'us' : ''}><span>${b}</span><meter min="0" max="100" value=${v} aria-label=${b}></meter><b>${v}%</b></li>`)}</ul><small>Across ${log.length} saved ${log.length === 1 ? 'answer' : 'answers'}. API answers can differ from what the apps show.</small>` : html`<p className="empty">No answers checked yet.</p>`}</section></div>
  ${log.length > 0 && html`<div className="scroll"><table><thead><tr><th>Date</th><th>Assistant</th><th>Question</th><th>Brands named, in order</th></tr></thead><tbody>${seen.map(r => html`<tr key=${r.id}><td>${r.date}</td><td>${r.engine}</td><td><details><summary>${r.prompt}</summary><pre>${r.text}</pre></details></td><td>${r.hits.join(', ') || 'None'}</td></tr>`)}</tbody></table></div><button className="link" onClick=${() => confirm('Delete all saved answers?') && setLog([])}>Delete all answers</button>`}`;
}

/* 6 */
const SAMPLE = [['Sample: Tidewear', 6000, 2000, 60], ['Sample: Fern & Co', 10000, 1800, 140], ['Sample: Loom Lane', 5000, 900, 75]];
function Reorder({ customers, setCustomers, conns }) {
  const [open, setOpen] = useState(null), [note, setNote] = useState('');
  const set = (id, k, v) => setCustomers(cs => cs.map(c => c.id === id ? { ...c, [k]: v } : c));
  const rows = customers.map(c => ({ ...c, r: L.reorder(c) })).sort((a, b) => (a.r?.days ?? 1e9) - (b.r?.days ?? 1e9));
  const load = async e => {
    const file = e.target.files[0]; e.target.value = ''; if (!file) return;
    const got = L.parseCsv(await file.text()).filter(r => r.name).map((r, i) => ({ id: `${Date.now()}-${i}`, name: r.name, email: r.email || '', delivered: r.delivered || '', qty: r.qty || '', monthly: r.monthly || '', lead: r.lead || '' }));
    setCustomers(cs => [...cs, ...got]); setNote(got.length ? `Added ${got.length} customers.` : 'No rows found. The first line must be: name,email,delivered,qty,monthly,lead');
  };
  const sample = () => setCustomers(cs => [...cs, ...SAMPLE.map(([name, qty, monthly, ago], i) => ({ id: `s${Date.now()}-${i}`, name, email: '', delivered: L.isoDay(Date.parse(L.today()) - ago * L.DAY), qty, monthly, lead: '' }))]);
  const c = rows.find(x => x.id === open && x.r);
  const text = c && `Hi there,\n\nAt your usual pace of ${Number(c.monthly).toLocaleString('en-US')} mailers a month, your last ${Number(String(c.qty).replace(/,/g, '')).toLocaleString('en-US')} should run out around ${c.r.runsOut}.\n\n${c.r.days < 0 ? 'Allowing for production and shipping, now is the time to reorder.' : `To allow for production and shipping, please reorder by ${c.r.by}.`}\n\nShall I set up the same order, or has anything changed in size, quantity or artwork?\n\nBest,\n[Your name]\nEcoPackables`;
  return html`<${Head} title="Reorder reminder">See who needs to reorder now so new mailers arrive before the old ones run out.<//>
  <div className="row"><button onClick=${() => setCustomers(cs => [...cs, { id: Date.now(), name: '', email: '', delivered: '', qty: '', monthly: '', lead: '' }])}>Add customer</button><label className="btn ghost">Import CSV<input className="sr" type="file" accept=".csv,text/csv" onChange=${load}/></label>${!customers.length && html`<button className="ghost" onClick=${sample}>Load sample data</button>`}<span role="status">${note}</span></div>
  <small>CSV columns: name, email, delivered (YYYY-MM-DD), qty, monthly, lead. Blank lead time uses ${TERMS.leadDays} days. Two weeks of safety stock is included.</small>
  ${rows.length ? html`<div className="scroll"><table className="edit"><thead><tr><th>Customer</th><th>Email</th><th>Last delivery</th><th>Quantity</th><th>Used per month</th><th>Lead days</th><th>Reorder by</th><th>Status</th><th><span className="sr">Actions</span></th></tr></thead><tbody>${rows.map(x => html`<tr key=${x.id}>${[['name', 'text'], ['email', 'email'], ['delivered', 'date'], ['qty', 'text'], ['monthly', 'text'], ['lead', 'text']].map(([k, t]) => html`<td key=${k}><input type=${t} aria-label=${`${k} for ${x.name || 'new customer'}`} placeholder=${k === 'lead' ? TERMS.leadDays : ''} value=${x[k]} onChange=${e => set(x.id, k, e.target.value)}/></td>`)}
    <td>${x.r?.by || '–'}</td><td><${Tag}>${x.r?.status || 'Needs info'}<//></td><td className="acts"><button className="small" disabled=${!x.r} onClick=${() => setOpen(x.id)}>Write email</button><button className="link" aria-label=${`Remove ${x.name || 'customer'}`} onClick=${() => confirm(`Remove ${x.name || 'this customer'}?`) && setCustomers(cs => cs.filter(y => y.id !== x.id))}>Remove</button></td></tr>`)}</tbody></table></div>` : html`<p className="empty">No customers yet. Add one, import a CSV, or load sample data.</p>`}
  ${c && html`<section className="result"><h2>Reminder to ${c.name}</h2><${Draft} key=${c.id} to=${c.email} subject="Time to reorder your mailers" text=${text} conns=${conns} context=${{ customer: c.name }}/></section>`}`;
}

/* Connect */
function Connect({ conns, setConns }) {
  return html`<${Head} title="Connect APIs">Only web search, AI visibility checks and email rewrites need a key. Everything else works without one.<//>
  <p className="notice"><b>Your key stays in this browser tab</b> and goes only to the provider you choose. It is cleared when you close the tab. Use a key with a spending limit.</p>
  <div className="laws">${Object.keys(PROVIDERS).map(p => html`<${Provider} key=${p} p=${p} conn=${conns[p]} set=${v => setConns(c => { const n = { ...c }; if (v) n[p] = v; else delete n[p]; return n; })}/>`)}</div>`;
}
function Provider({ p, conn, set }) {
  const P = PROVIDERS[p], [key, setKey] = useState(''), [models, setModels] = useState([]), [busy, error, run] = useTask();
  const connect = e => { e.preventDefault(); run(async () => { const k = key.trim(), ms = await listModels(p, k); setModels(ms); set({ key: k, model: P.model }); setKey(''); }); };
  return html`<article><div className="row between"><h2>${P.name}</h2>${conn && html`<span className="tag good">Connected</span>`}</div>
    ${conn ? html`<${Field} label="Model" list=${'m-' + p} value=${conn.model} onChange=${e => set({ ...conn, model: e.target.value.trim() })} hint=${models.length && !models.includes(conn.model) ? 'Your account does not list this model. Pick another.' : ''}/><datalist id=${'m-' + p}>${models.map(m => html`<option key=${m} value=${m}/>`)}</datalist><button className="ghost" onClick=${() => set(null)}>Disconnect</button>`
      : html`<form onSubmit=${connect}><${Field} label="API key" type="password" autoComplete="off" required value=${key} onChange=${e => setKey(e.target.value)}/><div className="row"><button disabled=${busy}>${busy ? 'Checking…' : 'Connect'}</button><a href=${P.keys} target="_blank" rel="noreferrer">Get a key</a></div></form>`}<${Err}>${error}<//></article>`;
}

/* Tour */
const STEPS = [
  ['recommend', 'Start with the product', 'Enter the packed size and monthly volume. You get a material, a size and an order plan.'],
  ['quote', 'Qualify the request', 'The recommendation carries over. Paste a customer email to score it and draft a reply.'],
  ['epr', 'Check the law', 'Pick the states the customer sells in. A person reviews the sources before the report can be copied.'],
  ['reorder', 'Bring customers back', 'Won quotes land here. The list shows who must reorder now, allowing for lead time.'],
  ['leads', 'Find new brands', 'Search for brands that ship in plastic and draft a personal email to each one.'],
  ['visibility', 'Track AI answers', 'See how often AI assistants name EcoPackables next to competitors.'],
  ['connect', 'Connect an API when ready', 'Add a Claude, OpenAI or Gemini key here to turn on web search and AI checks.'],
];
function Tour({ go, end }) {
  const [i, setI] = useState(0), card = useRef(), [id, title, text] = STEPS[i];
  useEffect(() => { go(id); document.querySelector(`[data-nav=${id}]`)?.scrollIntoView({ block: 'nearest', inline: 'center' }); card.current.focus(); }, [i]);
  return html`<div className="tour" role="dialog" aria-label="Tour guide" tabIndex="-1" ref=${card} onKeyDown=${e => e.key === 'Escape' && end()}><p className="meta">Step ${i + 1} of ${STEPS.length}</p><h2>${title}</h2><p>${text}</p>
    <div className="row between"><button className="link" onClick=${end}>End tour</button><div className="row">${i > 0 && html`<button className="ghost" onClick=${() => setI(i - 1)}>Back</button>`}<button onClick=${() => i + 1 < STEPS.length ? setI(i + 1) : end()}>${i + 1 < STEPS.length ? 'Next' : 'Finish'}</button></div></div></div>`;
}

const NAV = [
  ['Win the order', [['recommend', 'Packaging recommender', Recommender], ['quote', 'Quote qualifier', Quote], ['epr', 'EPR law checker', Epr], ['reorder', 'Reorder reminder', Reorder]]],
  ['Find demand', [['leads', 'Lead finder', Leads], ['visibility', 'AI visibility tracker', Visibility]]],
  ['Settings', [['connect', 'Connect APIs', Connect]]],
];
const PAGES = Object.fromEntries(NAV.flatMap(([, xs]) => xs.map(x => [x[0], x[2]])));

function App() {
  const start = location.hash.slice(1);
  const [page, setPage] = useState(PAGES[start] ? start : 'recommend');
  const [brief, setBrief] = useStored('eco.brief', {}), [customers, setCustomers] = useStored('eco.customers', []), [leads, setLeads] = useStored('eco.leads', []);
  const [conns, setConns] = useStored('eco.conns', {}, sessionStorage), [toured, setToured] = useStored('eco.toured', false), [tour, setTour] = useState(!toured);
  const go = p => { setPage(p); history.replaceState(null, '', '#' + p); scrollTo(0, 0); };
  useEffect(() => { const h = () => { const p = location.hash.slice(1); if (PAGES[p]) setPage(p); }; addEventListener('hashchange', h); return () => removeEventListener('hashchange', h); }, []);
  const Page = PAGES[page], n = Object.keys(conns).length;
  return html`<div className="app"><aside><div className="brand"><b>EcoPackables</b><span>Growth Hub</span></div>
    <nav aria-label="Tools">${NAV.map(([g, xs]) => html`<div key=${g}><p>${g}</p>${xs.map(([id, t]) => html`<a key=${id} href=${'#' + id} data-nav=${id} className=${tour && page === id ? 'spot' : ''} aria-current=${page === id ? 'page' : null}>${t}${id === 'connect' && n ? ` (${n})` : ''}</a>`)}</div>`)}</nav>
    <button className="tourbtn" onClick=${() => setTour(true)}>Take the tour</button></aside>
    <main><${Page} ...${{ brief, patch: p => setBrief(b => ({ ...b, ...p })), go, conns, setConns, customers, setCustomers, leads, setLeads }}/>
      <footer>Independent concept built from public EcoPackables information. Not an official EcoPackables site. Your data is saved only in this browser.</footer></main>
    ${tour && html`<${Tour} go=${go} end=${() => { setTour(false); setToured(true); }}/>`}</div>`;
}
ReactDOM.createRoot(document.getElementById('root')).render(html`<${App}/>`);
