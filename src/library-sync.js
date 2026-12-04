const kinds = ['resume','letter'];
const empty = () => ({resume:[],letter:[]});
const encoder = new TextEncoder();

async function versions(library) {
  const pairs = await Promise.all(kinds.flatMap(kind => library[kind].map(async doc => {
    const {updatedAt,...draft} = doc;
    const bytes = await crypto.subtle.digest('SHA-256',encoder.encode(JSON.stringify(draft)));
    return [doc.id,Array.from(new Uint8Array(bytes),byte=>byte.toString(16).padStart(2,'0')).join('')];
  })));
  return Object.fromEntries(pairs);
}

export async function mergeLibraries(local,remote,base) {
  const [localVersions,remoteVersions] = await Promise.all([versions(local),versions(remote)]);
  const merged = empty();
  for (const kind of kinds) {
    const localDocs = new Map(local[kind].map(doc=>[doc.id,doc]));
    for (const cloudDoc of remote[kind]) {
      const id = cloudDoc.id;
      const localDoc = localDocs.get(id);
      localDocs.delete(id);
      if (!localDoc || localVersions[id] === remoteVersions[id] || localVersions[id] === base[id]) {
        merged[kind].push(cloudDoc);
      } else if (remoteVersions[id] === base[id]) {
        merged[kind].push(localDoc);
      } else {
        const copyId = kind + '-' + crypto.randomUUID();
        merged[kind].push(cloudDoc,{...localDoc,id:copyId,groupId:copyId,
          content:{...localDoc.content,title:localDoc.content.title+' (Conflict copy)'}});
      }
    }
    merged[kind].push(...localDocs.values());
  }
  return {merged,remoteVersions};
}

export function startLibrarySync({read,apply,status,storage}) {
  const key = 'cv-studio-cloud-state-v1';
  let remembered;
  try {remembered = JSON.parse(storage.getItem(key) || 'null');} catch {}
  let timer, busy = false, pending = false, signedOut = false;
  function schedule(delay = 700) {
    if (signedOut && delay !== 0) return;
    pending = true;
    clearTimeout(timer);
    timer = setTimeout(sync,delay);
  }
  function remember(account,base) {
    remembered = {account,base};
    try {storage.setItem(key,JSON.stringify(remembered));} catch {}
  }
  async function sync() {
    if (busy) return;
    busy = true;
    pending = false;
    let stage = 'read';
    try {
      const response = await fetch('/api/library',{cache:'no-store',signal:AbortSignal.timeout(15000)});
      signedOut = response.status === 401;
      if (signedOut) {status('Sign in to sync',true);return;}
      if (!response.ok) throw new Error();
      const {account,revision,documents:remote} = await response.json();
      if (!account) throw new Error();
      if (remembered?.account && remembered.account !== account) {
        status('Sign in with the account previously used in this browser',true);
        return;
      }
      stage = 'merge';
      const local = read();
      const localJson = JSON.stringify(local);
      const {merged,remoteVersions} = await mergeLibraries(local,remote,remembered?.base || {});
      if (localJson !== JSON.stringify(read())) {pending = true;return;}
      remember(account,remoteVersions);
      const mergedJson = JSON.stringify(merged);
      if (mergedJson !== localJson) apply(merged);
      if (mergedJson !== JSON.stringify(remote)) {
        stage = 'save';
        status('Saving online…');
        const saved = await writeLibrary(account,revision,merged,mergedJson);
        if (saved.status === 412) {pending = true;return;}
        if (saved.status === 413) {status('Library exceeds the online storage limit');return;}
        if (!saved.ok) {stage = 'save HTTP '+saved.status;throw new Error();}
        remember(account,await versions(merged));
      }
      status(pending ? 'Saving online…' : 'Saved online');
    } catch (error) {
      console.warn('Online library sync failed during '+stage+'.',error.name);
      status('Online sync paused. Retrying shortly.');
    } finally {
      busy = false;
      if (pending) schedule();
    }
  }
  window.addEventListener('focus',()=>schedule(0));
  window.addEventListener('online',()=>schedule(0));
  document.addEventListener('visibilitychange',()=>schedule(0));
  setInterval(()=>{if (!document.hidden && !busy) schedule(0);},15000);
  schedule(0);
  return () => schedule();
}

async function writeLibrary(account,revision,documents,json) {
  const post = data => fetch('/api/library',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify(data),signal:AbortSignal.timeout(30000)});
  const chunkSize = 128_000;
  if (json.length <= chunkSize) return post({account,revision,documents});
  const upload = crypto.randomUUID();
  const parts = Math.ceil(json.length/chunkSize);
  for (let start=0;start<parts;start+=4) {
    const writes = Array.from({length:Math.min(4,parts-start)},(_,offset)=>{
      const part = start+offset;
      return post({account,upload,part,chunk:json.slice(part*chunkSize,(part+1)*chunkSize)});
    });
    const responses = await Promise.all(writes);
    const failed = responses.find(response=>!response.ok);
    if (failed) return failed;
  }
  return post({account,revision,upload,parts});
}
