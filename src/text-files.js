// Each document is one small JSON file (cv/<name>.<fr|en>.json). It lists only what differs from
// base/<kind>.<lang>.json, so an AI or a person can edit a CV by reading a few hundred words.
import {acceptsChange, clampRange, safeJson} from './ai-contract.js?v=2';

export const folders = {resume:'cv',letter:'letter'};
const filePattern = /^(cv|letter)\/([\w-]+)\.(fr|en)\.json$/;
const imagePattern = /^images\/[\w-]+\.(png|jpg|jpeg|webp|gif)$/;
const imageData = /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/;
const entryLists = ['education','experiences','projects','volunteering','skills'];
const entryKeys = ['title','subtitle','date','location','url','level','description'];
const photoKeys = {zoom:'number',x:'number',y:'number',docSize:'number',rotate:'number',border:'number',grayscale:'boolean',shape:'string',position:'string'};
const same = (a,b) => JSON.stringify(a) === JSON.stringify(b);

// Images are stored once and referred to by path, in GitHub and in browser storage.
const images = new Map(), imagePaths = new Map();
export function addImage(path,data) {
  if (!imagePattern.test(path) || !imageData.test(data)) throw new Error(`Unsupported image: ${path}`);
  images.set(path,data);
  if (!imagePaths.has(data)) imagePaths.set(data,path);
}
export const imageFor = path => images.get(path);
export const isImagePath = path => imagePattern.test(path);
export function imagePath(data) {
  if (!imageData.test(data)) return '';
  if (!imagePaths.has(data)) {
    let a = 0x811c9dc5, b = 0x1000193;
    for (let i=0;i<data.length;i++) {
      const code = data.charCodeAt(i);
      a = Math.imul(a ^ code,0x01000193);
      b = Math.imul(b ^ code,0x5bd1e995) ^ (b >>> 13);
    }
    const name = (a>>>0).toString(16).padStart(8,'0') + (b>>>0).toString(16).padStart(8,'0');
    addImage(`images/${name}.${data.slice(11,data.indexOf(';')).replace('jpeg','jpg')}`,data);
  }
  return imagePaths.get(data);
}

export function packLibrary(library) {
  const used = {};
  const json = JSON.stringify(library,(key,value) => {
    if (typeof value !== 'string' || !value.startsWith('data:image/')) return value;
    const path = imagePath(value);
    if (path) used[path] = value;
    return path || value;
  });
  return `{"images":${JSON.stringify(used)},"library":${json}}`;
}
export function unpackLibrary(source) {
  const saved = JSON.parse(source || 'null');
  if (!saved?.library) return saved;
  for (const [path,data] of Object.entries(saved.images || {})) addImage(path,data);
  const restore = value => {
    if (typeof value === 'string') return images.get(value) || value;
    if (value && typeof value === 'object') for (const key of Object.keys(value)) value[key] = restore(value[key]);
    return value;
  };
  return restore(saved.library);
}

function cleanEntry(entry) {
  const clean = {};
  for (const key of entryKeys) if (entry[key]) clean[key] = entry[key];
  clean.title ??= '';
  if (entry.visible === false) clean.visible = false;
  return clean;
}
function cleanContent(key,value) {
  if (entryLists.includes(key) && Array.isArray(value)) return value.map(cleanEntry);
  if (key === 'customSections' && Array.isArray(value)) return value.map(section => ({id:section.id,title:section.title,
    ...(section.kind ? {kind:section.kind} : {}),...(section.visible === false ? {visible:false} : {}),...(section.pageBreak ? {pageBreak:true} : {}),
    entries:(section.entries || []).map(cleanEntry)}));
  return value;
}
const imageRef = value => !value ? '' : imagePattern.test(value) ? value : imagePath(value);

// The synced part of a document as a flat map. Chat, checkpoints and long job postings stay on the device.
export function coreOf(kind,doc,defaults) {
  const core = {status:doc.status || 'draft',job:/^https?:\/\/\S+$/.test(doc.jobPosting || '') ? doc.jobPosting : ''};
  for (const [key,raw] of Object.entries({...defaults.content,...doc.content})) {
    if (key === 'signatureImage') { core['content.signatureImage'] = imageRef(raw); continue; }
    const value = cleanContent(key,raw);
    if (acceptsChange(kind,'content',key,value)) core[`content.${key}`] = value;
  }
  for (const [key,raw] of Object.entries({...defaults.settings,...doc.settings})) {
    if (key === 'backgroundImage') { core['settings.backgroundImage'] = imageRef(raw); continue; }
    const value = clampRange(key,raw);
    if (acceptsChange(kind,'settings',key,value)) core[`settings.${key}`] = value;
  }
  const photo = {...defaults.photo,...doc.photo};
  core['photo.dataUrl'] = imageRef(photo.dataUrl);
  for (const [key,type] of Object.entries(photoKeys)) if (typeof photo[key] === type) core[`photo.${key}`] = photo[key];
  return core;
}

export function sameCore(a,b) {
  return Object.keys({...a,...b}).every(key => same(a?.[key],b?.[key]));
}

export function applyCore(doc,core) {
  const next = {...doc,status:core.status,jobPosting:core.job || (/^https?:\/\/\S+$/.test(doc.jobPosting || '') ? '' : doc.jobPosting || ''),
    content:{},settings:{},photo:{name:doc.photo?.name || 'Photo'}};
  for (const [path,value] of Object.entries(core)) {
    const [root,key] = path.split('.');
    if (key) next[root][key] = typeof value === 'string' && imagePattern.test(value) ? images.get(value) || '' : structuredClone(value);
  }
  return next;
}

// `parent` is the resolved base file; `defaults` when reading a base file itself.
export function parseFile(kind,source,parent) {
  let data;
  try { data = safeJson(source); } catch (error) { throw new Error(`not valid JSON (${error.message})`); }
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('not a JSON object');
  const core = {...parent};
  const set = (root,key,value) => {
    const image = `${root}.${key}`;
    if (['content.signatureImage','settings.backgroundImage','photo.dataUrl'].includes(image)) {
      if (value !== '' && !(typeof value === 'string' && imagePattern.test(value))) throw new Error(`"${key}" must be a path such as images/portrait.jpg`);
    } else if (root === 'photo' ? typeof value !== photoKeys[key] : !acceptsChange(kind,root,key,value)) {
      throw new Error(`"${root === 'content' ? '' : root + '.'}${key}" is unknown or has an invalid value`);
    }
    core[image] = root === 'content' ? cleanContent(key,value) : value;
  };
  for (const [key,value] of Object.entries(data)) {
    if (key === 'settings' || key === 'photo') for (const [name,item] of Object.entries(value || {})) set(key,name,item);
    else if (key === 'status') { if (!['draft','ready','submitted'].includes(value)) throw new Error('"status" must be draft, ready or submitted'); core.status = value; }
    else if (key === 'job') { if (value && !/^https?:\/\/\S+$/.test(value)) throw new Error('"job" must be a link'); core.job = value || ''; }
    else set('content',key,value);
  }
  return core;
}

export function writeFile(core,parent) {
  const data = {title:core['content.title']};
  for (const [path,value] of Object.entries(core)) {
    if (path === 'content.title' || same(value,parent[path])) continue;
    const [root,key] = path.split('.');
    if (!key) data[root] = value;
    else if (root === 'content') data[key] = value;
    else (data[root] ||= {})[key] = value;
  }
  // One field per line and one entry per line: easy to find, and to change with a one-line edit.
  const lines = Object.entries(data).map(([key,value]) => ` ${JSON.stringify(key)}: ` + (Array.isArray(value) && value.some(item => typeof item === 'object')
    ? `[\n${value.map(item => '  ' + JSON.stringify(item)).join(',\n')}\n ]` : JSON.stringify(value)));
  return `{\n${lines.join(',\n')}\n}\n`;
}

export function describePath(path) {
  const match = filePattern.exec(path);
  return match && {kind:match[1] === 'cv' ? 'resume' : 'letter',stem:match[2],language:match[3]};
}
export function slugify(title) {
  return title.replace(/ \((?:French|English)\)/g,'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
    .replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,60).replace(/-$/,'') || 'document';
}
