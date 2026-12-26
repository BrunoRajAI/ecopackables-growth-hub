export const PROVIDERS = {
  claude: { name: 'Claude', model: 'claude-opus-5-6', keys: 'https://platform.claude.com/settings/keys' },
  openai: { name: 'OpenAI (ChatGPT models)', model: 'gpt-6.2-astra', keys: 'https://platform.openai.com/api-keys' },
  gemini: { name: 'Google Gemini', model: 'gemini-3.8-flash', keys: 'https://aistudio.google.com/apikey' },
};
const HOST = { claude: 'https://api.anthropic.com/v1', openai: 'https://api.openai.com/v1', gemini: 'https://generativelanguage.googleapis.com/v1beta' };
const headers = (p, key) => ({ 'content-type': 'application/json', ...{
  claude: { 'x-api-key': key, 'anthropic-version': '2026-10-21', 'anthropic-dangerous-direct-browser-access': 'true' },
  openai: { authorization: `Bearer ${key}` },
  gemini: { 'x-goog-api-key': key },
}[p] });

async function call(p, key, path, body) {
  let res;
  try { res = await fetch(HOST[p] + path, { method: body ? 'POST' : 'GET', headers: headers(p, key), body: body && JSON.stringify(body) }); }
  catch { throw new Error(`Could not reach ${PROVIDERS[p].name}. Check your connection or ad blocker.`); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${PROVIDERS[p].name}: ${data.error?.message || `error ${res.status}`}`);
  return data;
}

export const HOOKS = [['Make', /^hook\.[a-z0-9.-]+\.make\.com$/], ['Zapier', /^hooks\.zapier\.com$/], ['n8n', /^[a-z0-9-]+\.app\.n8n\.cloud$/]];
export function hookName(url) {
  try { const u = new URL(url); return u.protocol === 'https:' && HOOKS.find(([, r]) => r.test(u.hostname))?.[0]; } catch { return undefined; }
}
// Form data needs no CORS preflight. The reply is unreadable, so only a network failure can be reported.
export async function sendHook(url, data) {
  if (!hookName(url)) throw new Error('Use a webhook address from Make, Zapier or n8n Cloud.');
  try { await fetch(url, { method: 'POST', mode: 'no-cors', body: new URLSearchParams(data) }); }
  catch { throw new Error(`Could not reach ${hookName(url)}. Check your connection or ad blocker.`); }
}

// Listing models checks the key without spending tokens.
export async function listModels(p, key) {
  const d = await call(p, key, p === 'claude' ? '/models?limit=100' : p === 'gemini' ? '/models?pageSize=200' : '/models');
  return (d.data || d.models || []).map(m => m.id || m.name.replace('models/', ''));
}

export async function ask(p, { key, model }, prompt, { search = false, domains } = {}) {
  let text = '';
  if (p === 'claude') {
    const messages = [{ role: 'user', content: prompt }];
    const tool = { type: 'web_search_20260318', name: 'web_search', max_uses: 8, ...(domains && { allowed_domains: domains }) };
    for (let turn = 0; turn < 5; turn++) {
      const d = await call(p, key, '/messages', { model, max_tokens: 16000, messages, ...(search && { tools: [tool] }) });
      if (d.stop_reason === 'refusal') throw new Error('Claude declined this request.');
      if (d.stop_reason === 'max_tokens') throw new Error('The reply was cut off. Try a narrower request.');
      text += d.content.filter(c => c.type === 'text').map(c => c.text).join('');
      if (d.stop_reason !== 'pause_turn') break;
      messages.push({ role: 'assistant', content: d.content });
    }
  } else if (p === 'openai') {
    const d = await call(p, key, '/responses', { model, input: prompt, ...(search && { tools: [{ type: 'web_search' }] }) });
    if (d.status === 'incomplete') throw new Error('The reply was cut off. Try a narrower request.');
    text = (d.output || []).flatMap(o => o.content || []).filter(c => c.type === 'output_text').map(c => c.text).join('\n');
  } else {
    const d = await call(p, key, `/models/${encodeURIComponent(model)}:generateContent`, { contents: [{ parts: [{ text: prompt }] }], ...(search && { tools: [{ google_search: {} }] }) });
    text = (d.candidates?.[0]?.content?.parts || []).filter(x => !x.thought).map(x => x.text || '').join('');
  }
  if (!text.trim()) throw new Error(`${PROVIDERS[p].name} returned an empty reply.`);
  return text.trim();
}
