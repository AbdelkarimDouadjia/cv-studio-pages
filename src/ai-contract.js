import {FONT_GROUPS} from './fonts.js';

export const PROVIDERS = {
  openai: {label:'OpenAI', baseUrl:'https://api.openai.com/v1', model:'gpt-4.1-mini'},
  deepseek: {label:'DeepSeek', baseUrl:'https://api.deepseek.com', model:'deepseek-flash'},
  gemini: {label:'Gemini', baseUrl:'https://generativelanguage.googleapis.com/v1beta/openai', model:'gemini-3.8-flash'},
  inception: {label:'Inception (Mercury)', baseUrl:'https://api.inceptionlabs.ai/v1', model:'mercury-2.5', reasoning_effort:'low'},
  nvidia: {label:'NVIDIA NIM', baseUrl:'https://integrate.api.nvidia.com/v1', model:'nvidia/nemotron-3.5-lightning-30b-a3b'},
  bbdevl: {label:'BBdevL FREE Ai', baseUrl:'https://darktrg.loc.cc/v1', model:'gpt-6.1-sol', jsonMode:false},
  custom: {label:'Other (OpenAI-compatible)', baseUrl:'', model:''},
};

const textFields = {
  resume: 'title name professionalTitle email phone location website linkedin github profile',
  letter: 'title heading name email phone location subject recipient address date body signature signaturePlace signatureDate',
};
const lists = ['education','experiences','projects','volunteering','skills'];
export const SETTING_OPTIONS = {
  language:['English (UK)','English (US)','French','Arabic'], dateFormat:['DD/MM/YYYY','MM/DD/YYYY','YYYY-MM-DD','Month YYYY'],
  pageFormat:['A4','US Letter'], bodyFont:Object.values(FONT_GROUPS).flat(), nameFont:['same',...Object.values(FONT_GROUPS).flat()],
  colorMode:['single','multi','image'], colorArea:['full','header','border'], backgroundPattern:['paper','lines','grid','wash'],
  headerPosition:['top','left','right'], headerAlign:['left','center'], detailsStyle:['icon','bullet','bar'],
  iconStyle:['solid','circle-filled','rounded-filled','square-filled','circle-outline','rounded-outline','square-outline'],
  dateStyle:['normal','bold','italic'],locationStyle:['normal','bold','italic'],detailsLayout:['row','grid'],nameStyle:['normal','bold'],titleStyle:['normal','bold','italic'],
  footerAlign:['left','center','right'],columns:['one','two','mix'],entryLayout:['classic','compact','date-left','split'],columnWidth:['auto','manual'],
  subtitleStyle:['normal','bold','italic'],subtitlePlacement:['same','next'],sectionStyle:['line','box','none','bar','caps','plain'],
  capitalisation:['capitalize','uppercase'],sectionIcons:['none','outline','filled'],datePosition:['left','right'],declarationPosition:['left','right'],listStyle:['bullet','hyphen'],
};
const ranges = {fontScale:[.7,1.6],nameScale:[.5,3],sectionScale:[.5,3],entryHeaderScale:[.5,2],lineHeight:[1,2],spacing:[.5,2],marginX:[5,40],marginY:[5,40],nameSize:[10,40],titleSize:[8,28],headingSize:[8,24],entryColumnWidth:[15,45]};
const booleans = 'headerLinkStyles footerCustom footerPageNumbers footerEmail footerName showPhoto linkUnderline linkBlue linkIcon declarationLine indentBody'.split(' ');
const object = x => x && typeof x === 'object' && !Array.isArray(x);
const text = x => typeof x === 'string' && x.length <= 60000;
const textMap = x => object(x) && Object.entries(x).every(([k,v])=>k.length < 120 && text(v));
function assert(ok, message) { if (!ok) throw new Error(message); }
export function safeJson(value) {
  return JSON.parse(value,(key,item)=>{
    assert(!['__proto__','prototype','constructor'].includes(key),'Unsafe data key.');
    return item;
  });
}
function validEntries(value) {
  return Array.isArray(value) && value.length <= 100 && value.every(entry=>object(entry) && Object.entries(entry).every(([key,v])=>
    key === 'visible' ? typeof v === 'boolean' : ['title','subtitle','description','date','location','url','level'].includes(key) && text(v)) && text(entry.title));
}
function validContent(kind,key,value) {
  if (textFields[kind].split(' ').includes(key)) return text(value);
  if (key === 'extraDetails' || (kind === 'resume' && key === 'sectionTitles')) return textMap(value);
  if (key === 'detailOrder' || (kind === 'resume' && key === 'sectionOrder')) return Array.isArray(value) && value.length <= 100 && value.every(x=>typeof x === 'string' && /^[\w :'-]{1,120}$/.test(x)) && new Set(value).size === value.length;
  if (kind === 'letter') return key === 'showSignature' ? typeof value === 'boolean' : key === 'bodyStyle' && object(value) && Object.keys(value).length === 1 && ['left','center','right','justify'].includes(value.align);
  if (lists.includes(key)) return validEntries(value);
  return key === 'customSections' && Array.isArray(value) && value.length <= 30 && value.every(s=>object(s) && /^[\w-]+$/.test(s.id) && text(s.title) && validEntries(s.entries) && Object.entries(s).every(([k,v])=>['id','title','kind','entries'].includes(k) || ['visible','pageBreak'].includes(k) && typeof v === 'boolean'));
}
function validSetting(key,value) {
  if (SETTING_OPTIONS[key]) return SETTING_OPTIONS[key].includes(value);
  if (ranges[key]) return typeof value === 'number' && Number.isFinite(value) && value >= ranges[key][0] && value <= ranges[key][1];
  if (booleans.includes(key)) return typeof value === 'boolean';
  if (['accent','textColor','backgroundColor'].includes(key)) return /^#[\da-f]{6}$/i.test(value);
  if (key === 'footerText') return text(value);
  if (['visible','applyAccent'].includes(key)) return object(value) && Object.entries(value).every(([k,v])=>(key === 'visible' ? ['profile',...lists] : ['name','jobTitle','headings','headingLines','dates','linkIcons']).includes(k) && typeof v === 'boolean');
  return key === 'sectionOverrides' && object(value) && Object.entries(value).every(([k,v])=>/^[\w:-]+$/.test(k) && object(v) && Object.entries(v).every(([field,item])=>field === 'columns' ? ['one','two'].includes(item) : field === 'hideHeading' ? typeof item === 'boolean' : field === 'levelStyle' ? ['text','dots','bar','none'].includes(item) : field === 'spacing' && typeof item === 'number' && item >= .5 && item <= 2));
}
export function acceptsChange(kind, root, key, value) {
  try { return Boolean(root === 'content' ? validContent(kind,key,value) : validSetting(key,value)); } catch { return false; }
}
export function clampRange(key, value) {
  return ranges[key] && Number.isFinite(value) ? Math.max(ranges[key][0],Math.min(ranges[key][1],value)) : value;
}
export function validateProposal(proposal, kind) {
  assert(['resume','letter'].includes(kind),'Invalid document kind.');
  assert(object(proposal) && text(proposal.message) && Array.isArray(proposal.changes) && proposal.changes.length <= 100,'The model returned an invalid proposal.');
  const seen = new Set();
  for (const change of proposal.changes) {
    assert(object(change) && typeof change.path === 'string','Invalid change.');
    const [root,key,...rest] = change.path.split('.');
    assert(!rest.length && !seen.has(change.path),'Duplicate or nested change path.');
    assert(root === 'content' ? validContent(kind,key,change.value) : root === 'settings' && validSetting(key,change.value),`Unsupported change: ${change.path}`);
    seen.add(change.path);
  }
  assert(proposal.warnings === undefined || Array.isArray(proposal.warnings) && proposal.warnings.length <= 30 && proposal.warnings.every(text),'Invalid warnings.');
  return {message:proposal.message,changes:proposal.changes,warnings:proposal.warnings || []};
}
export function applyProposal(document, proposal, kind) {
  const next = structuredClone(document);
  for (const {path,value} of validateProposal(proposal,kind).changes) {
    const [root,key] = path.split('.');
    next[root][key] = structuredClone(value);
  }
  return next;
}

export function normalizeProposal(proposal, kind, document) {
  assert(object(proposal) && Array.isArray(proposal.changes) && proposal.changes.length<=100,'The model returned an invalid proposal.');
  const grouped=new Map(),seen=new Set(),nestedGroups=new Set();
  for(const change of proposal.changes) {
    assert(object(change) && typeof change.path==='string','Invalid change.');
    const path=change.path.replace(/\[(\d+)\]/g,'.$1');
    assert(!seen.has(path),'Duplicate change path.');seen.add(path);
    const match=/^content\.(education|experiences|projects|volunteering|skills)\.(\d+)\.(title|subtitle|description|date|location|url|level|visible)$/.exec(path);
    if(!match) {
      assert(!nestedGroups.has(path),'Conflicting whole-field and nested changes.');
      grouped.set(path,{...change,path});continue;
    }
    assert(kind==='resume','Unsupported nested change.');
    const [,key,indexText,field]=match,wholePath='content.'+key,index=Number(indexText);
    assert(!seen.has(wholePath),'Conflicting whole-field and nested changes.');
    if(!grouped.has(wholePath)) grouped.set(wholePath,{path:wholePath,value:structuredClone(document.content[key])});
    const entries=grouped.get(wholePath).value;
    assert(Array.isArray(entries) && index<entries.length && object(entries[index]),'The model referenced an entry that does not exist.');
    entries[index][field]=structuredClone(change.value);nestedGroups.add(wholePath);
  }
  return validateProposal({...proposal,changes:[...grouped.values()]},kind);
}
export function aiDocument(document) {
  const {signatureImage,...content} = document.content;
  const {backgroundImage,...settings} = document.settings;
  return {content,settings};
}
