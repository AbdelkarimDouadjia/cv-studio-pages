import {PROVIDERS, safeJson, normalizeProposal} from './ai-contract.js';
import {requestPayload, connectionPayload} from './ai-payload.js';

export async function browserAssistant(data, signal) {
  const provider = PROVIDERS[data.provider];
  const base = data.provider === 'custom' ? data.baseUrl : provider?.baseUrl;
  let endpoint;
  try { endpoint = new URL(String(base).replace(/\/+$/, '') + '/chat/completions'); }
  catch { throw new Error('Enter a valid HTTPS API base URL.'); }
  if (endpoint.protocol !== 'https:' || endpoint.username || endpoint.password || endpoint.search || endpoint.hash) {
    throw new Error('Enter an HTTPS API base URL without credentials or query parameters.');
  }
  const testing = data.action === 'test';
  const payload = testing ? connectionPayload(data) : requestPayload(data);
  let response;
  try {
    response = await fetch(endpoint, {
      method:'POST', redirect:'error', credentials:'omit', signal,
      headers:{'Content-Type':'application/json', Authorization:`Bearer ${data.apiKey.trim()}`},
      body:JSON.stringify(payload)
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new Error('Could not reach this provider from GitHub Pages. Check the URL and whether the provider allows browser requests (CORS).');
  }
  if ([401,403].includes(response.status)) throw new Error('API authentication failed. Check your key and model access.');
  if (response.status === 429) throw new Error('The provider rate limit or quota was reached.');
  if (!response.ok) throw new Error(`The provider returned HTTP ${response.status}. Check the model ID and provider settings.`);
  const result = safeJson(await response.text());
  const choice = result.choices?.[0];
  if (choice?.finish_reason === 'length') throw new Error('The model response was truncated. Try a smaller edit.');
  const content = choice?.message?.content;
  if (typeof content !== 'string' || !content.trim()) throw new Error('The model returned an empty response.');
  if (testing) return {connected:true,message:`Connected to ${provider.label} using ${data.model}.`};
  let proposal;
  try { proposal = safeJson(content.trim().replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,'')); }
  catch { throw new Error('The model did not return valid JSON. Try again or select a different model.'); }
  return normalizeProposal(proposal, data.kind, data.document);
}
