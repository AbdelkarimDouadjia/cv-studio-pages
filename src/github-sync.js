import {encryptBackup, decryptBackup} from './encrypted-backup.js';
import {folders, addImage, imageFor, isImagePath, coreOf, sameCore, applyCore, parseFile, writeFile, describePath, slugify} from './text-files.js';

const CONNECTION = 'cv-studio-github-v1';
const STATE = 'cv-studio-github-state-v1';
const keysFile = 'ai-keys.enc';
const kinds = ['resume','letter'];
const basePath = (kind,language) => `base/${folders[kind]}.${language}.json`;
const same = (a,b) => JSON.stringify(a) === JSON.stringify(b);

export function readConnection(storage) {
  try {
    const saved = JSON.parse(storage.getItem(CONNECTION) || 'null');
    return saved?.repository && saved.token ? saved : null;
  } catch { return null; }
}
export function saveConnection(storage,connection) {
  if (connection) {
    storage.setItem(CONNECTION,JSON.stringify(connection));
    // Read everything again once, so a new passphrase or repository takes effect.
    try { storage.setItem(STATE,JSON.stringify({...JSON.parse(storage.getItem(STATE)),commit:'',keysSha:''})); } catch {}
  }
  else { storage.removeItem(CONNECTION); storage.removeItem(STATE); }
}

class GithubError extends Error {
  constructor(code) {
    super(code === 401 ? 'GitHub token expired or invalid. Connect again.' : code === 403 || code === 404
      ? 'GitHub refused access. Check the token’s repository and Contents permission.' : `GitHub is unavailable (${code}).`);
    this.code = code;
  }
}

function toBase64(bytes) {
  let binary = '';
  for (let offset=0;offset<bytes.length;offset+=8192) binary += String.fromCharCode(...bytes.subarray(offset,offset+8192));
  return btoa(binary);
}

// read() returns the documents to sync; apply(library) replaces them. Both are synchronous, so an edit can't slip in between.
export function startGithubSync({connection,storage,read,apply,persist,status,defaults,readKeys,applyKeys,checkpoint}) {
  const root = `https://api.github.com/repos/${connection.repository}`;
  let state = {commit:'',files:{},baseline:{},keys:null,keysSha:''};
  try {
    const saved = JSON.parse(storage.getItem(STATE) || 'null');
    if (saved?.repository === connection.repository) state = saved;
  } catch {}
  let timer, busy = false, pending = false, stopped = false, branch = '';

  async function request(path,{raw = false,...options} = {}) {
    const response = await fetch(root + path,{cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(30000),...options,
      headers:{Accept:raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json',Authorization:`Bearer ${connection.token}`,...(options.body ? {'Content-Type':'application/json'} : {})}});
    if (!response.ok) throw new GithubError(response.status);
    return raw ? new Uint8Array(await response.arrayBuffer()) : response.json();
  }
  const send = (path,body,method = 'POST') => request(path,{method,body:JSON.stringify(body)});
  async function eachInBatches(items,task) {
    for (let start=0;start<items.length;start+=20) await Promise.all(items.slice(start,start+20).map(task));
  }

  async function pull() {
    if (!branch) {
      const repository = await request('');
      if (repository.private !== true) throw new Error('This repository is public. Choose a private one.');
      branch = repository.default_branch;
    }
    const commit = (await request(`/git/ref/heads/${branch}`)).object.sha;
    if (commit === state.commit) return loadImages();
    const {tree,truncated} = await request(`/git/trees/${commit}?recursive=1`);
    if (truncated) throw new Error('This repository is too large to sync.');
    const blobs = Object.fromEntries(tree.filter(item => item.type === 'blob').map(item => [item.path,item.sha]));
    const paths = Object.keys(blobs).filter(path => describePath(path) || /^base\/(cv|letter)\.(fr|en)\.json$/.test(path));
    if (!paths.some(describePath) && Object.keys(state.baseline).length) throw new Error('The GitHub repository no longer contains any documents. Nothing was changed here.');
    const files = {};
    await eachInBatches(paths,async path => {
      const known = state.files[path];
      files[path] = known?.sha === blobs[path] ? known : {sha:blobs[path],text:new TextDecoder().decode(await request(`/git/blobs/${blobs[path]}`,{raw:true}))};
    });
    if (connection.passphrase && blobs[keysFile] && blobs[keysFile] !== state.keysSha) {
      const text = new TextDecoder().decode(await request(`/git/blobs/${blobs[keysFile]}`,{raw:true}));
      let remote;
      try { remote = await decryptBackup(Uint8Array.from(atob(text.trim()),c => c.charCodeAt(0)),connection.passphrase); }
      catch { throw new Error('The passphrase does not match the AI keys saved on GitHub.'); }
      mergeKeys(remote);
      state.keysSha = blobs[keysFile];
    }
    state = {...state,commit,files,images:Object.fromEntries(Object.entries(blobs).filter(([path]) => isImagePath(path)))};
    await loadImages();
  }

  async function loadImages() {
    const text = Object.values(state.files).map(file => file.text).join('');
    await eachInBatches(Object.keys(state.images || {}).filter(path => !imageFor(path) && text.includes(path)),async path => {
      const type = path.split('.').pop().replace('jpg','jpeg');
      addImage(path,`data:image/${type};base64,${toBase64(await request(`/git/blobs/${state.images[path]}`,{raw:true}))}`);
    });
  }

  // Per provider: whichever side changed since the last sync wins; this device wins if both did.
  function mergeKeys(remote) {
    const local = readKeys(), before = state.keys || {}, merged = {};
    for (const provider of new Set([...Object.keys(local),...Object.keys(remote)])) {
      const changedHere = !same(local[provider],before[provider]) && (local[provider]?.apiKey || before[provider]);
      const value = changedHere ? local[provider] : remote[provider];
      if (value) merged[provider] = value;
    }
    state.keys = remote;
    if (!same(merged,local)) applyKeys(merged);
  }

  function resolveBases(problems) {
    const bases = {};
    for (const kind of kinds) for (const language of ['fr','en']) {
      const parent = coreOf(kind,{},defaults(kind,language)), path = basePath(kind,language);
      bases[kind+language] = parent;
      if (!state.files[path]) continue;
      try { bases[kind+language] = parseFile(kind,state.files[path].text,parent); }
      catch (error) { problems.push(`${path}: ${error.message}`); bases[kind+language] = null; }
    }
    return bases;
  }

  // Combines both sides field by field. Returns the files that GitHub still needs.
  function merge(problems) {
    const bases = resolveBases(problems), library = read(), result = {resume:[],letter:[]}, writes = [];
    const taken = new Set(), remote = new Map();
    let changed = false;
    for (const path of Object.keys(state.files).sort()) {
      const info = describePath(path);
      if (!info) continue;
      const parent = bases[info.kind+info.language];
      let core = null;
      if (parent) try {
        core = parseFile(info.kind,state.files[path].text,parent);
        const missing = Object.values(core).find(value => typeof value === 'string' && isImagePath(value) && !imageFor(value));
        if (missing) { core = null; throw new Error(`${missing} is missing`); }
      } catch (error) { problems.push(`${path}: ${error.message}`); }
      remote.set(path,{...info,core});
    }
    for (const kind of kinds) {
      const locals = library[kind].map(doc => ({doc,core:coreOf(kind,doc,defaults(kind,doc.language))}));
      for (const item of locals) {
        const path = item.doc.file, info = path && describePath(path);
        if (!info || info.kind !== kind || info.language !== item.doc.language || taken.has(path)) { delete item.doc.file; continue; }
        taken.add(path);
      }
      // First connection: a document already on GitHub is matched by its text instead of being duplicated.
      const text = core => JSON.stringify(Object.entries(core).filter(([key]) => key.startsWith('content.')).sort());
      for (const item of locals.filter(item => !item.doc.file)) {
        const match = [...remote].find(([path,other]) => !taken.has(path) && other.kind === kind && other.language === item.doc.language && other.core && text(other.core) === text(item.core));
        if (match) { item.doc.file = match[0]; taken.add(match[0]); }
      }
      for (const {doc,core} of locals) {
        const other = remote.get(doc.file), before = state.baseline[doc.file];
        if (doc.file && !other && before) {
          if (sameCore(core,before)) { delete state.baseline[doc.file]; changed = true; continue; } // deleted on GitHub
          delete state.baseline[doc.file];
        }
        if (other && !other.core) { result[kind].push(doc); continue; } // unreadable file: leave both sides alone
        if (!other) { result[kind].push(doc); writes.push({kind,doc,core}); continue; }
        const merged = {};
        let conflict = false;
        for (const key of Object.keys({...core,...other.core})) {
          if (same(core[key],other.core[key]) || same(core[key],before?.[key])) merged[key] = other.core[key];
          else if (before && same(other.core[key],before[key])) merged[key] = core[key];
          else { merged[key] = other.core[key]; conflict = true; }
        }
        state.baseline[doc.file] = other.core;
        if (!sameCore(merged,core)) {
          changed = true;
          checkpoint(doc,conflict ? 'Your version before a conflicting GitHub update' : 'Before GitHub update');
          result[kind].push({...applyCore(doc,merged),updatedAt:new Date().toISOString()});
        } else result[kind].push(doc);
        if (!sameCore(merged,other.core)) writes.push({kind,doc:result[kind].at(-1),core:merged});
      }
      for (const [path,other] of remote) {
        if (other.kind !== kind || taken.has(path) || !other.core) continue;
        const sibling = result[kind].find(doc => doc.file && describePath(doc.file).stem === other.stem);
        const id = `${kind}-${crypto.randomUUID()}`;
        state.baseline[path] = other.core;
        changed = true;
        result[kind].push(applyCore({id,groupId:sibling?.groupId || id,language:other.language,file:path,updatedAt:new Date().toISOString()},other.core));
      }
      for (const write of writes.filter(write => write.kind === kind && !write.doc.file)) {
        const sibling = result[kind].find(doc => doc.file && doc.groupId === write.doc.groupId && doc.language !== write.doc.language);
        const stem = sibling ? describePath(sibling.file).stem : slugify(write.core['content.title']);
        const path = number => `${folders[kind]}/${stem}${number > 1 ? '-'+number : ''}.${write.doc.language}.json`;
        let number = 1;
        while (remote.has(path(number)) || taken.has(path(number))) number++;
        write.doc.file = path(number); taken.add(write.doc.file);
      }
    }
    if (changed) apply(result); else persist();
    return writes.filter(write => bases[write.kind+write.doc.language])
      .map(write => ({path:write.doc.file,core:write.core,text:writeFile(write.core,bases[write.kind+write.doc.language])}));
  }

  async function push(writes) {
    const tree = writes.map(({path,text}) => ({path,mode:'100644',type:'blob',content:text}));
    const refs = new Set(writes.flatMap(({core}) => Object.values(core).filter(value => typeof value === 'string' && isImagePath(value))));
    const newImages = [...refs].filter(path => !state.images?.[path] && imageFor(path));
    for (const path of newImages) {
      const {sha} = await send('/git/blobs',{content:imageFor(path).split(',')[1],encoding:'base64'});
      tree.push({path,mode:'100644',type:'blob',sha});
      state.images = {...state.images,[path]:sha};
    }
    const keys = readKeys();
    const keysChanged = Boolean(connection.passphrase) && !same(keys,state.keys || {});
    if (keysChanged) tree.push({path:keysFile,mode:'100644',type:'blob',content:toBase64(await encryptBackup(keys,connection.passphrase))});
    if (!tree.length) return;
    status('Saving to GitHub…');
    const next = await send('/git/trees',{base_tree:state.commit,tree});
    const message = writes.length === 1 ? `Update ${writes[0].path}` : writes.length ? `Update ${writes.length} documents` : 'Update AI keys (encrypted)';
    const commit = await send('/git/commits',{message,tree:next.sha,parents:[state.commit]});
    await send(`/git/refs/heads/${branch}`,{sha:commit.sha,force:false},'PATCH');
    state.commit = commit.sha;
    for (const {path,core,text} of writes) { state.files[path] = {sha:'',text}; state.baseline[path] = core; }
    if (keysChanged) { state.keys = keys; state.keysSha = ''; }
  }

  function remember() {
    try { storage.setItem(STATE,JSON.stringify({...state,repository:connection.repository})); } catch { storage.removeItem(STATE); }
  }

  async function sync() {
    if (busy || stopped) { pending = !stopped; return; }
    busy = true; pending = false;
    try {
      for (let attempt=0;;attempt++) {
        const problems = [];
        await pull();
        if (stopped) return;
        const writes = merge(problems);
        remember();
        try { await push(writes); }
        catch (error) {
          // Someone else committed first: read their version, merge, and try again.
          if (![409,422].includes(error.code) || attempt >= 3) throw error;
          state.commit = '';
          continue;
        }
        remember();
        if (stopped) return;
        status(problems.length ? `Not loaded: ${problems[0]}${problems.length > 1 ? ` (+${problems.length-1} more)` : ''}`
          : `Synced with GitHub at ${new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}`,problems.length > 0);
        return;
      }
    } catch (error) {
      if (!stopped) status(error.name === 'TypeError' || error.name === 'TimeoutError' ? 'Offline. Your changes are saved on this device.' : error.message,true);
    } finally {
      busy = false;
      if (pending) schedule(0);
    }
  }
  function schedule(delay = 4000) {
    if (stopped) return;
    clearTimeout(timer);
    timer = setTimeout(sync,delay);
  }
  const wake = () => { if (!document.hidden) schedule(0); };
  const poll = setInterval(() => { if (!document.hidden && !busy) sync(); },20000);
  window.addEventListener('focus',wake);
  window.addEventListener('online',wake);
  document.addEventListener('visibilitychange',wake);
  const first = sync();
  return {changed:() => schedule(),now:sync,first,stop() {
    stopped = true; clearTimeout(timer); clearInterval(poll);
    window.removeEventListener('focus',wake); window.removeEventListener('online',wake); document.removeEventListener('visibilitychange',wake);
  }};
}
