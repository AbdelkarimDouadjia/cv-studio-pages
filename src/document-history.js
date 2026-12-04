export function prepareDocument(doc) {
  doc.groupId ||= doc.id;
  doc.language ||= 'fr';
  doc.status ||= 'draft';
  doc.updatedAt ||= new Date().toISOString();
  doc.revisions ||= [];
  doc.chat ||= [];
  doc.jobPosting ||= '';
  doc.assistantDraft ||= '';
  return doc;
}

export function importLibrary(backup) {
  if(!backup?.documents || typeof backup.documents!=='object') throw new Error('Invalid backup.');
  const imported={resume:[],letter:[]};
  for(const kind of ['resume','letter']) {
    const list=backup.documents[kind]===undefined ? [] : backup.documents[kind];
    if(!Array.isArray(list)) throw new Error('Invalid backup.');
    const groups=new Map();
    for(const doc of list) {
      if(typeof doc?.content?.title!=='string' || !doc.settings || !doc.photo) throw new Error('Invalid document.');
      if(kind==='resume' && !['education','experiences','projects','volunteering','skills','customSections'].every(k=>Array.isArray(doc.content[k]))) throw new Error('Invalid resume.');
      if(kind==='letter' && (typeof doc.content.body!=='string' || !doc.content.bodyStyle)) throw new Error('Invalid letter.');
      const group=doc.groupId || doc.id;
      if(!groups.has(group)) groups.set(group,`${kind}-${crypto.randomUUID()}`);
      imported[kind].push(prepareDocument({...structuredClone(doc),id:`${kind}-${crypto.randomUUID()}`,groupId:groups.get(group)}));
    }
  }
  if(!imported.resume.length && !imported.letter.length) throw new Error('The backup contains no documents.');
  return imported;
}

export function checkpoint(doc, label) {
  prepareDocument(doc);
  doc.revisions.push({id:crypto.randomUUID(),date:new Date().toISOString(),label,content:structuredClone(doc.content),settings:structuredClone(doc.settings),needsTranslation:Boolean(doc.needsTranslation)});
  // ponytail: ten local checkpoints; use an indexed store if long-term revision history is needed.
  doc.revisions = doc.revisions.slice(-10);
}

export function restoreCheckpoint(doc, id) {
  const saved = doc.revisions.find(revision=>revision.id === id);
  if (!saved) throw new Error('Checkpoint no longer exists.');
  checkpoint(doc,'Before restoring checkpoint');
  doc.content = structuredClone(saved.content);
  doc.settings = structuredClone(saved.settings);
  doc.needsTranslation = Boolean(saved.needsTranslation);
  doc.updatedAt = new Date().toISOString();
}

export function languageVersion(source, language, id) {
  if (!['fr','en'].includes(language)) throw new Error('Unsupported version language.');
  const next = structuredClone(source);
  delete next.pendingProposal;
  delete next.pdfReference;
  Object.assign(next,{id,groupId:source.groupId || source.id,language,status:'draft',needsTranslation:language !== source.language,updatedAt:new Date().toISOString(),revisions:[],chat:[],assistantDraft:''});
  next.content.title = `${source.content.title.replace(/ \((?:French|English)\)$/,'')} (${language === 'fr' ? 'French' : 'English'})`;
  next.settings.language = language === 'fr' ? 'French' : 'English (UK)';
  return next;
}
