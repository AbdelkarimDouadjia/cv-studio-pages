import {PROVIDERS} from './ai-contract.js';

const KEY = 'cv-assistant-providers-v1';
export function providerForKey(key) {
  if(key.startsWith('sk-bbdev1-')) return 'bbdevl';
  if(key.startsWith('nvapi-')) return 'nvidia';
  if(key.startsWith('AIza')) return 'gemini';
  if(key.startsWith('sk_')) return 'inception';
  if(key.startsWith('sk-proj-') || key.startsWith('sk-svcacct-')) return 'openai';
  return null;
}
export function readProvider(storage, provider) {
  let saved;
  try { saved = JSON.parse(storage.getItem(KEY) || '{}')[provider]; } catch {}
  const defaults = PROVIDERS[provider] || PROVIDERS.openai;
  return {provider, baseUrl: String(saved?.baseUrl || defaults.baseUrl),
    model: String(saved?.model || defaults.model), apiKey: String(saved?.apiKey || '')};
}

export function saveProvider(storage, config, apiKey) {
  let all = {};
  try { all = JSON.parse(storage.getItem(KEY) || '{}'); } catch {}
  if (!all || typeof all !== 'object' || Array.isArray(all)) all = {};
  all[config.provider] = {baseUrl: config.baseUrl, model: config.model, apiKey};
  storage.setItem(KEY, JSON.stringify(all));
}
