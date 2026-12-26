import { FONT_GROUPS, ensureFont } from './fonts.js';
import {PROVIDERS, aiDocument, applyProposal, validateProposal} from './ai-contract.js';
import {browserAssistant} from './browser-assistant.js';
import {prepareDocument, checkpoint, restoreCheckpoint, languageVersion, importLibrary} from './document-history.js';
import {readProvider, saveProvider, providerForKey} from './provider-storage.js';
import {backupLimit, encryptBackup, decryptBackup} from './encrypted-backup.js';
import {startLibrarySync} from './library-sync.js?v=3';
import {startGithubSync, readConnection, saveConnection} from './github-sync.js';
import {packLibrary, unpackLibrary} from './text-files.js';

const ASSETS = {
  resume: "public/assets/cv-page-1.png",
  letter: "public/assets/letter-page-1.png",
  signature: "",
};

const FONT_OPTIONS = [
  "Alegreya",
  "Lora",
  "Merriweather",
  "Libre Baskerville",
  "EB Garamond",
  "Crimson Text",
  "Cormorant Garamond",
  "Spectral",
  "Noto Serif",
  "PT Serif",
  "Playfair Display",
  "Roboto",
  "Open Sans",
  "Source Sans 3",
  "Montserrat",
  "Poppins",
  "Inter",
  "Nunito Sans",
  "Raleway",
  "Work Sans",
  "Fira Sans",
  "Georgia",
  "Times New Roman",
  "Arial",
];

const icon = {
  grid: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5h2v2H5V5Zm6 0h2v2h-2V5Zm6 0h2v2h-2V5ZM5 11h2v2H5v-2Zm6 0h2v2h-2v-2Zm6 0h2v2h-2v-2ZM5 17h2v2H5v-2Zm6 0h2v2h-2v-2Zm6 0h2v2h-2v-2Z" fill="currentColor"/></svg>`,
  doc: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h7l4 4v14H7V3Zm7 1.8V8h3.2L14 4.8ZM9 11h6v1.6H9V11Zm0 4h6v1.6H9V15Z" fill="currentColor"/></svg>`,
  palette: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 0 0-9 8.7c0 3.1 2.2 5.7 5.1 5.7h1.3c.9 0 1.4.8 1.1 1.6-.3.9.3 2 1.4 2h.2A8.9 8.9 0 0 0 21 12c0-5-4-9-9-9Zm-4.1 8.2a1.4 1.4 0 1 1 0-2.8 1.4 1.4 0 0 1 0 2.8Zm3.1-3a1.4 1.4 0 1 1 0-2.8 1.4 1.4 0 0 1 0 2.8Zm4 0a1.4 1.4 0 1 1 0-2.8 1.4 1.4 0 0 1 0 2.8Zm2.2 3.7a1.4 1.4 0 1 1 0-2.8 1.4 1.4 0 0 1 0 2.8Z" fill="currentColor"/></svg>`,
  magic: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4.7 20.7 8.6-8.6-1.4-1.4-8.6 8.6 1.4 1.4Zm10-10.1-1.3-1.3 1.5-1.5 1.3 1.3-1.5 1.5Zm2.7-3.8-1.2-1.2 2-2 .4 1.8 1.8.4-2 2-1-1Zm-7.6.8L9.4 5.8l-1.8-.4 2-2 1.2 1.2 1.8.4-2.8 2.6Zm8.6 8.8-.4-1.8-1.8-.4 2-2 1.2 1.2 1.8.4-2.8 2.6Z" fill="currentColor"/></svg>`,
  download: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 4h2v9.1l3.1-3.1 1.4 1.4L12 17l-5.5-5.6L7.9 10l3.1 3.1V4Zm-5 15h12v2H6v-2Z" fill="currentColor"/></svg>`,
  dots: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 7a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm0 7a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm0 7a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z" fill="currentColor"/></svg>`,
  mail: `<svg viewBox="0 0 512 512" aria-hidden="true"><path d="M48 64C21.5 64 0 85.5 0 112c0 15.1 7.1 29.3 19.2 38.4l217.6 163.2c11.4 8.5 27 8.5 38.4 0l217.6-163.2c12.1-9.1 19.2-23.3 19.2-38.4c0-26.5-21.5-48-48-48H48zM0 176v208c0 35.3 28.7 64 64 64h384c35.3 0 64-28.7 64-64V176L294.4 339.2c-22.8 17.1-54 17.1-76.8 0L0 176z" fill="currentColor"/></svg>`,
  phone: `<svg viewBox="0 0 512 512" aria-hidden="true"><path d="M164.9 24.6c-7.7-18.6-28-28.5-47.4-23.2L29.7 25.4C12.1 30.2 0 46.1 0 64C0 311.4 200.6 512 448 512c17.9 0 33.8-12.1 38.6-29.7l24-87.8c5.3-19.4-4.6-39.7-23.2-47.4l-96-40c-16.3-6.8-35.2-2.1-46.3 11.6L304.7 368C234.3 334.7 177.3 277.7 144 207.3L193.3 167c13.7-11.2 18.4-30 11.6-46.3l-40-96z" fill="currentColor"/></svg>`,
  pin: `<svg viewBox="0 0 384 512" aria-hidden="true"><path d="M215.7 499.2C267 435 384 279.4 384 192C384 86 298 0 192 0S0 86 0 192c0 87.4 117 243 168.3 307.2c12.3 15.3 35.1 15.3 47.4 0zM192 128a64 64 0 1 1 0 128a64 64 0 1 1 0-128z" fill="currentColor"/></svg>`,
  link: `<svg viewBox="0 0 640 512" aria-hidden="true"><path d="M579.8 267.7c56.5-56.5 56.5-148 0-204.5c-50-50-128.8-56.5-186.3-15.4l-1.6 1.1c-14.4 10.3-17.7 30.3-7.4 44.6s30.3 17.7 44.6 7.4l1.6-1.1c32.1-22.9 76-19.3 103.8 8.6c31.5 31.5 31.5 82.5 0 114L422.3 334.8c-31.5 31.5-82.5 31.5-114 0c-27.9-27.9-31.5-71.8-8.6-103.8l1.1-1.6c10.3-14.4 6.9-34.4-7.4-44.6s-34.4-6.9-44.6 7.4l-1.1 1.6c-41.1 57.5-34.6 136.3 15.4 186.3c56.5 56.5 148 56.5 204.5 0L579.8 267.7zM60.2 244.3c-56.5 56.5-56.5 148 0 204.5c50 50 128.8 56.5 186.3 15.4l1.6-1.1c14.4-10.3 17.7-30.3 7.4-44.6s-30.3-17.7-44.6-7.4l-1.6 1.1c-32.1 22.9-76 19.3-103.8-8.6c-31.5-31.5-31.5-82.5 0-114L217.7 177.2c31.5-31.5 82.5-31.5 114 0c27.9 27.9 31.5 71.8 8.6 103.8l-1.1 1.6c-10.3 14.4-6.9 34.4 7.4 44.6s34.4 6.9 44.6-7.4l1.1-1.6c41.1-57.5 34.6-136.3-15.4-186.3c-56.5-56.5-148-56.5-204.5 0L60.2 244.3z" fill="currentColor"/></svg>`,
  linkedin: `<svg viewBox="0 0 448 512" aria-hidden="true"><path d="M416 32H31.9C14.3 32 0 46.5 0 64.3v383.4C0 465.5 14.3 480 31.9 480H416c17.6 0 32-14.5 32-32.3V64.3C448 46.5 433.6 32 416 32zM135.4 416H69V202.2h66.5V416zM102.2 173c-21.3 0-38.5-17.3-38.5-38.5S80.9 96 102.2 96c21.2 0 38.5 17.3 38.5 38.5S123.4 173 102.2 173zM384.3 416h-66.4V312c0-24.8-.5-56.7-34.5-56.7c-34.6 0-39.9 27-39.9 54.9V416h-66.4V202.2h63.7v29.2h.9c8.9-16.8 30.6-34.5 62.9-34.5c67.2 0 79.7 44.3 79.7 101.9V416z" fill="currentColor"/></svg>`,
  github: `<svg viewBox="0 0 496 512" aria-hidden="true"><path d="M165.9 397.4c0 2-2.3 3.6-5.2 3.6c-3.3.3-5.6-1.3-5.6-3.6c0-2 2.3-3.6 5.2-3.6c3-.3 5.6 1.3 5.6 3.6zm-31.1-4.5c-.7 2 1.3 4.3 4.3 4.9c2.6 1 5.6 0 6.2-2s-1.3-4.3-4.3-5.2c-2.6-.7-5.5.3-6.2 2.3zm44.2-1.7c-2.9.7-4.9 2.6-4.6 4.9c.3 2 2.9 3.3 5.9 2.6c2.9-.7 4.9-2.6 4.6-4.6c-.3-2-3-3.3-5.9-2.9zM244.8 8C106.1 8 0 113.3 0 252c0 110.9 69.8 205.8 169.5 239.2c12.8 2.3 17.3-5.6 17.3-12.1c0-6.2-.3-40.4-.3-61.4c0 0-70 15-84.7-29.8c0 0-11.4-29.1-27.8-36.6c0 0-22.9-15.7 1.6-15.4c0 0 24.9 2 38.6 25.8c21.9 38.6 58.6 27.5 72.9 20.9c2.3-16 8.8-27.1 16-33.7c-55.9-6.2-112.3-14.3-112.3-110.5c0-27.5 7.6-41.3 23.6-58.9c-2.6-6.5-11.1-33.3 2.6-67.9c20.9-6.5 69 27 69 27c20-5.6 41.5-8.5 62.8-8.5s42.8 2.9 62.8 8.5c0 0 48.1-33.6 69-27c13.7 34.7 5.2 61.4 2.6 67.9c16 17.7 25.8 31.5 25.8 58.9c0 96.5-58.9 104.2-114.8 110.5c9.2 7.9 17 22.9 17 46.4c0 33.7-.3 75.4-.3 83.6c0 6.5 4.6 14.4 17.3 12.1C428.2 457.8 496 362.9 496 252C496 113.3 383.5 8 244.8 8z" fill="currentColor"/></svg>`,
  camera: `<svg viewBox="0 0 512 512" aria-hidden="true"><path d="M149.1 64.8L138.7 96H64C28.7 96 0 124.7 0 160v256c0 35.3 28.7 64 64 64h384c35.3 0 64-28.7 64-64V160c0-35.3-28.7-64-64-64h-74.7l-10.4-31.2C356.4 45.2 338.1 32 317.4 32H194.6c-20.7 0-39 13.2-45.5 32.8zM256 192a96 96 0 1 1 0 192a96 96 0 1 1 0-192z" fill="currentColor"/></svg>`,
  briefcase: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5h6l1 3h4v11H4V8h4l1-3Zm1.5 2-.4 1h3.8l-.4-1h-3Z" fill="currentColor"/></svg>`,
  cap: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4 2 9l10 5 8-4v6h2V9L12 4Zm-6 9v3c1.7 1.6 3.7 2.4 6 2.4s4.3-.8 6-2.4v-3l-6 3-6-3Z" fill="currentColor"/></svg>`,
  folder: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h7l2 2h9v10H3V6Z" fill="currentColor"/></svg>`,
  person: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 12a4 4 0 1 0-4-4 4 4 0 0 0 4 4Zm-7 8c.6-3.7 3.2-6 7-6s6.4 2.3 7 6H5Z" fill="currentColor"/></svg>`,
  idCard: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18v14H3V5Zm3 3v3h5V8H6Zm7 .2v1.6h5V8.2h-5Zm0 3v1.6h5v-1.6h-5ZM6 13.5c-1.3.5-2 1.2-2 2.5h9c0-1.3-.7-2-2-2.5-.6.5-1.3.7-2.5.7s-1.9-.2-2.5-.7Z" fill="currentColor"/></svg>`,
  skills: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a6 6 0 0 0-6 6c0 1.9.8 3.4 2 4.5V16h8v-2.5A5.8 5.8 0 0 0 18 9a6 6 0 0 0-6-6Zm-4 15h8v2H8v-2Zm2-3h4v-3l.7-.6A3.8 3.8 0 0 0 16 9a4 4 0 0 0-8 0c0 1 .4 1.8 1.3 2.5l.7.6V15Z" fill="currentColor"/></svg>`,
  plus: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5h2v14h-2V5Zm-6 6h14v2H5v-2Z" fill="currentColor"/></svg>`,
  chevron: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 9 5 5 5-5 1.4 1.4L12 16.8l-6.4-6.4L7 9Z" fill="currentColor"/></svg>`,
  trash: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4h8l1 2h4v2H3V6h4l1-2Zm1 6h2v8H9v-8Zm4 0h2v8h-2v-8Zm4 0h2l-1 10H6L5 10h2l.7 8h8.6l.7-8Z" fill="currentColor"/></svg>`,
  copy: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7V3h14v14h-4v4H3V7h4Zm2 0h8v8h2V5H9v2Zm-4 2v10h10V9H5Z" fill="currentColor"/></svg>`,
  up: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 5 7 7-1.4 1.4L13 8.8V20h-2V8.8l-4.6 4.6L5 12l7-7Z" fill="currentColor"/></svg>`,
  down: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 19-7-7 1.4-1.4L11 15.2V4h2v11.2l4.6-4.6L19 12l-7 7Z" fill="currentColor"/></svg>`,
  eye: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5c5 0 8.4 4.1 10 7-1.6 2.9-5 7-10 7S3.6 14.9 2 12c1.6-2.9 5-7 10-7Zm0 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z" fill="currentColor"/></svg>`,
};

const STANDARD_SECTIONS = [
  { key: "profile", label: "Profil", svg: icon.idCard },
  { key: "education", label: "Formation", svg: icon.cap },
  { key: "experiences", label: "Expériences Professionnelles", svg: icon.briefcase },
  { key: "projects", label: "Projets", svg: icon.folder },
  { key: "volunteering", label: "Activités Bénévoles", svg: icon.briefcase },
  { key: "skills", label: "Compétences", svg: icon.skills },
];

const resumeSeed = {"title":"Mon CV","name":"","email":"","phone":"","location":"","website":"","linkedin":"","github":"","profile":"","education":[],"experiences":[],"projects":[],"volunteering":[],"skills":[],"sectionOrder":["profile","education","experiences","projects","volunteering","skills"],"customSections":[]};
const letterSeed = {"title":"Ma lettre","heading":"LETTRE DE MOTIVATION","name":"","email":"","phone":"","location":"","subject":"","recipient":"","date":"","body":"","signature":"","showSignature":false,"extraDetails":{},"detailOrder":["email","phone","location"],"bodyStyle":{"align":"left"}};

const defaultPhoto = {
  dataUrl: "",
  name: "",
  zoom: 1,
  x: 50,
  y: 50,
  shape: "circle",
  docSize: 52,
  rotate: 0,
  position: 'right',
  border: 0,
  grayscale: false,
};

const state = {
  route: "resume/content",
  resume: structuredClone(resumeSeed),
  letter: structuredClone(letterSeed),
  photo: structuredClone(defaultPhoto),
  settings: {
    language: "French",
    dateFormat: "DD/MM/YYYY",
    pageFormat: "A4",
    bodyFont: "Alegreya",
    nameFont: "same",
    accent: "#111111",
    colorMode: "single",
    colorArea: "full",
    textColor: "#111111",
    backgroundColor: "#ffffff",
    backgroundImage: "",
    backgroundPattern: "paper",
    headerPosition: "top",
    headerAlign: "center",
    detailsStyle: "icon",
    iconStyle: "solid",
    fontScale: 1,
    nameScale: 1,
    sectionScale: 1,
    entryHeaderScale: 1,
    lineHeight: 1.15,
    spacing: 1,
    marginX: 22,
    marginY: 12,
    nameSize: 22,
    titleSize: 15.5,
    headingSize: 13.5,
    dateStyle: "normal",
    locationStyle: "normal",
    entryColumnWidth: 24,
    detailsLayout: "row",
    nameStyle: "bold",
    titleStyle: "italic",
    headerLinkStyles: true,
    footerCustom: false,
    footerText: "",
    footerAlign: "right",
    sectionOverrides: {},
    columns: "one",
    entryLayout: "classic",
    columnWidth: "auto",
    subtitleStyle: "italic",
    subtitlePlacement: "next",
    sectionStyle: "line",
    capitalisation: "uppercase",
    sectionIcons: "none",
    linkUnderline: false,
    linkBlue: false,
    linkIcon: true,
    datePosition: "right",
    declarationPosition: "right",
    declarationLine: true,
    footerPageNumbers: false,
    footerEmail: false,
    footerName: false,
    showPhoto: false,
    applyAccent: {
      name: true,
      jobTitle: true,
      headings: true,
      headingLines: true,
      dates: false,
      linkIcons: false,
    },
    visible: {
      profile: true,
      education: true,
      experiences: true,
      projects: true,
      volunteering: true,
      skills: true,
    },
  },
  ui: {
    expanded: new Set(),
    personalOpen: false,
    addContentOpen: false,
    syncLetter: false,
    showMoreDetails: false,
    modal: null,
    toast: "",
    customizeNav: "document",
    editingEntry: null,
    preview: false,
  },
  tracker: {
    company: "",
    role: "",
    status: "Draft",
  },
};

const STORAGE_KEY = 'flowcv-builder-v5';
const AI_CONFIG_KEY = 'cv-assistant-config-v1';
const hosting = document.querySelector('meta[name="cv-hosted"]')?.content;
const hosted = hosting === 'true';
const githubPages = hosting === 'pages';
const defaultDraftRepo = githubPages && location.hostname === 'abdelkarimdouadjia.github.io'
  ? 'AbdelkarimDouadjia/cv-studio-drafts' : '';
let aiConfig = {provider:'openai',baseUrl:PROVIDERS.openai.baseUrl,model:PROVIDERS.openai.model};
try {
  const saved = JSON.parse(localStorage.getItem(AI_CONFIG_KEY) || 'null');
  if (saved && Object.hasOwn(PROVIDERS,saved.provider)) aiConfig = {provider:saved.provider,baseUrl:String(saved.baseUrl || ''),model:String(saved.model || '')};
    if (aiConfig.provider==='nvidia' && aiConfig.model==='meta/llama-3.1-70b-instruct') {
      aiConfig.model=PROVIDERS.nvidia.model;
      localStorage.setItem(AI_CONFIG_KEY,JSON.stringify(aiConfig));
    }
} catch {}
const rememberedProvider = readProvider(localStorage, aiConfig.provider);
let aiKey = rememberedProvider.apiKey;
if (aiKey) aiConfig = {provider: rememberedProvider.provider, baseUrl: rememberedProvider.baseUrl, model: rememberedProvider.model};
let keyStorageError = '';
function rememberProvider() {
  try {
    saveProvider(localStorage,aiConfig,aiKey);keyStorageError='';
    if (aiKey) navigator.storage?.persist?.().catch(()=>{}); // ask the browser not to clear saved keys
    githubSync?.changed();
  }
  catch {keyStorageError='Browser storage is full or blocked. This key will not survive a refresh.';}
}
const aiSessions = new Map();
let storageError = '';
let lastStoredLibrary = '';
let syncChanged;
let githubSync = null;
let githubConnection = githubPages ? readConnection(localStorage) : null;
const CONSENT_KEY = 'cv-assistant-consent-v1';
const aiDestination = () => aiConfig.provider==='custom' ? aiConfig.baseUrl : aiConfig.provider;
const readConsent = () => { try {return Boolean(aiDestination()) && localStorage.getItem(CONSENT_KEY)===aiDestination();} catch {return false;} };
function rememberConsent(agreed) {
  try {agreed ? localStorage.setItem(CONSENT_KEY,aiDestination()) : localStorage.removeItem(CONSENT_KEY);} catch {}
}
let syncMessage = 'Checking online save…';
let syncSignIn = false;
const baseSettings = structuredClone(state.settings);
const documentDefaults = (kind) => kind === 'letter'
  ? {...structuredClone(baseSettings), marginX: 14, marginY: 12, lineHeight: 1.2, nameSize: 21.5}
  : structuredClone(baseSettings);
let documents = {resume: [], letter: []};
let activeIds = {resume: 'resume-1', letter: 'letter-1'};
let activeKind = 'resume';
let history = [];
let historyIndex = -1;
let restoring = false;
state.resume.professionalTitle = '';
state.resume.extraDetails = {};
state.resume.sectionTitles = {};
state.resume.detailOrder = ['email', 'phone', 'location', 'website', 'linkedin', 'github'];
state.photo.rotate = 0;
state.photo.position = 'right';
state.photo.border = 0;
state.photo.grayscale = false;
documents.resume.push({id: activeIds.resume, content: structuredClone(state.resume), settings: documentDefaults('resume'), photo: structuredClone(state.photo)});
documents.letter.push({id: activeIds.letter, content: structuredClone(state.letter), settings: documentDefaults('letter'), photo: structuredClone(state.photo)});
const starterDocuments = {resume:structuredClone(documents.resume[0]),letter:structuredClone(documents.letter[0])};
try {
  const saved = unpackLibrary(localStorage.getItem(STORAGE_KEY));
  if (saved?.documents?.resume?.length && saved.documents.letter?.length) {
    documents = saved.documents;
    activeIds = saved.activeIds;
    state.tracker = saved.tracker || state.tracker;
  }
} catch (error) { console.warn('Could not restore documents', error); }
for (const kind of ['resume','letter']) documents[kind].forEach(prepareDocument);
loadDocument('resume');

function storeDocument() {
  const current = documents[activeKind].find(d => d.id === activeIds[activeKind]);
  if (current) {
    const values = {content:state[activeKind],settings:state.settings,photo:state.photo};
    if (JSON.stringify(values) !== JSON.stringify({content:current.content,settings:current.settings,photo:current.photo})) current.updatedAt = new Date().toISOString();
    Object.assign(current,structuredClone(values));
  }
}

function loadDocument(kind) {
  activeKind = kind;
  const current = prepareDocument(documents[kind].find(d => d.id === activeIds[kind]) || documents[kind][0]);
  activeIds[kind] = current.id;
  state[kind] = structuredClone(current.content);
  state.settings = {...documentDefaults(kind), ...structuredClone(current.settings)};
  state.photo = {...structuredClone(defaultPhoto), ...structuredClone(current.photo)};
  initializePdfReference(current,kind);
  history = [];
  historyIndex = -1;
  state.ui.personalOpen = false;
  state.ui.editingEntry = null;
}

function persistDocument() {
  if (restoring) return;
  storeDocument();
  const snapshot = JSON.stringify({content: state[activeKind], settings: state.settings, photo: state.photo});
  if (history[historyIndex] !== snapshot) {
    history = history.slice(0, historyIndex + 1);
    history.push(snapshot);
    if (history.length > 60) history.shift();
    historyIndex = history.length - 1;
  }
  saveLibrary();
  document.querySelector('[data-action="undo"]')?.toggleAttribute('disabled',historyIndex <= 0);
  document.querySelector('[data-action="redo"]')?.toggleAttribute('disabled',historyIndex >= history.length-1);
}

function saveLibrary() {
  const serialized = packLibrary({documents,activeIds,tracker:state.tracker});
  if (serialized !== lastStoredLibrary) {
    lastStoredLibrary = serialized;
    try { localStorage.setItem(STORAGE_KEY,serialized); storageError = ''; }
    catch { storageError = 'Browser storage is full.'; }
    if (syncChanged) {
      if (!syncSignIn) setSyncStatus('Saving online…');
      syncChanged();
    }
    githubSync?.changed();
  }
  const status = document.querySelector('[data-save-status]');
  if (status) { status.textContent = storageError || 'Saved on this device'; status.classList.toggle('save-error',Boolean(storageError)); }
}

function syncStatusHtml() {
  if (githubPages) return githubConnection ? escapeHtml(syncMessage) : 'Not synced: connect GitHub to see your CVs on every device';
  if (!hosted) return '';
  if (!syncSignIn) return escapeHtml(syncMessage);
  const returnTo = '/?v=library-sync-3' + location.hash;
  return `<a href="/signin-with-chatgpt?return_to=${encodeURIComponent(returnTo)}" target="_top">${escapeHtml(syncMessage)}</a>`;
}

function setSyncStatus(message,signIn=false) {
  syncMessage = message;
  syncSignIn = signIn;
  document.querySelectorAll('[data-sync-status]').forEach(el=>{ el.innerHTML = syncStatusHtml(); el.classList.toggle('save-error',githubPages && signIn); });
}

function syncableDocuments() {
  const synced = {};
  for (const kind of ['resume','letter']) {
    const starter = starterDocuments[kind];
    synced[kind] = documents[kind].filter(doc=>doc.id !== starter.id ||
      JSON.stringify(doc.content) !== JSON.stringify(starter.content) ||
      JSON.stringify(doc.settings) !== JSON.stringify(starter.settings) ||
      Boolean(doc.photo?.dataUrl) || doc.status !== 'draft' || doc.revisions.length ||
      doc.chat.length || doc.assistantDraft || doc.jobPosting);
  }
  return synced;
}

function loadSyncedDocuments(merged) {
  const previous = currentDocument();
  for (const kind of ['resume','letter']) {
    documents[kind] = merged[kind].length ? merged[kind].map(prepareDocument) : [prepareDocument(structuredClone(starterDocuments[kind]))];
    if (!documents[kind].some(doc=>doc.id===activeIds[kind])) activeIds[kind] = documents[kind][0].id;
  }
  if (previous !== currentDocument()) {
    if (!aiSessions.get(activeIds[activeKind])?.busy) aiSessions.delete(activeIds[activeKind]);
    loadDocument(activeKind);
  }
  render();
}

function connectGithub() {
  githubSync?.stop();
  githubSync = null;
  if (!githubConnection) return;
  syncMessage = 'Checking GitHub…';
  githubSync = startGithubSync({connection:githubConnection,storage:localStorage,apply:loadSyncedDocuments,persist:saveLibrary,status:setSyncStatus,checkpoint,
    read() { storeDocument(); return syncableDocuments(); },
    defaults:(kind,language)=>({content:{...structuredClone(kind==='resume'?resumeSeed:letterSeed),
        ...(kind==='resume'?{professionalTitle:'',extraDetails:{},sectionTitles:{},detailOrder:['email','phone','location','website','linkedin','github']}:{})},
      settings:{...documentDefaults(kind),language:language==='fr'?'French':'English (UK)'},photo:defaultPhoto}),
    readKeys() { try {return JSON.parse(localStorage.getItem('cv-assistant-providers-v1') || '{}');} catch {return {};} },
    applyKeys(keys) {
      for (const [provider,config] of Object.entries(keys)) if (Object.hasOwn(PROVIDERS,provider)) saveProvider(localStorage,{provider,baseUrl:String(config.baseUrl||''),model:String(config.model||'')},String(config.apiKey||''));
      const id = readProvider(localStorage,aiConfig.provider).apiKey ? aiConfig.provider : Object.keys(PROVIDERS).find(provider=>readProvider(localStorage,provider).apiKey);
      const {apiKey,...config} = readProvider(localStorage,id || aiConfig.provider);
      aiKey = apiKey;aiConfig = config;
      try {localStorage.setItem(AI_CONFIG_KEY,JSON.stringify(aiConfig));} catch {}
      render();
    }});
}

function undoRedo(delta) {
  const next = historyIndex + delta;
  if (next < 0 || next >= history.length) return;
  historyIndex = next;
  const snapshot = JSON.parse(history[next]);
  state[activeKind] = snapshot.content;
  state.settings = snapshot.settings;
  state.photo = snapshot.photo;
  restoring = true;
  render();
  restoring = false;
  storeDocument();
  saveLibrary();
}

const app = document.querySelector("#app");
window.addEventListener("hashchange", () => {
  syncRoute();
  render();
});

syncRoute();
render();
connectGithub();
if (hosted) syncChanged = startLibrarySync({read:syncableDocuments,apply:loadSyncedDocuments,status:setSyncStatus,storage:localStorage});

function syncRoute() {
  const [raw, query] = window.location.hash.replace("#", "").split('?');
  state.route = raw || "resume/content";
  if (state.route === "resume/write") state.route = "resume/content";
  if (state.route === "cover-letter/content") state.route = "cover-letter/write";
  const kind = state.route.startsWith('cover-letter') ? 'letter' : 'resume';
  if (kind !== activeKind) { storeDocument(); loadDocument(kind); }
  const design = new URLSearchParams(query).get('design');
  if (design) {
    try {
      const parsed = JSON.parse(decodeURIComponent(escape(atob(design))));
      for (const key of Object.keys(baseSettings)) {
        if (key in parsed && typeof parsed[key] === typeof baseSettings[key]) state.settings[key] = parsed[key];
      }
    } catch { state.ui.toast = 'This design link is invalid.'; }
    window.history.replaceState(null,'',`#${state.route}`);
  }
}

function navigate(route) {
  window.location.hash = route;
}

function getContext() {
  const isResume = state.route.startsWith("resume");
  let mode = isResume ? "content" : "write";
  if (state.route.includes("customize")) mode = "customize";
  if (state.route.includes("ai")) mode = "ai";
  return { isResume, mode };
}

function render() {
  persistDocument();
  const { isResume, mode } = getContext();
  const isEditor = state.route.includes("/") && ["content", "write", "customize", "ai"].some((part) => state.route.includes(part));
  app.innerHTML = isEditor ? renderFlowEditor(isResume, mode) : renderLibrary(isResume);
  document.body.dataset.pageFormat = state.settings.pageFormat;
  bindEvents();
  queuePagination();
  if (state.ui.scrollTarget) {
    const target = state.ui.scrollTarget;
    state.ui.scrollTarget = null;
    requestAnimationFrame(() => document.getElementById(target)?.scrollIntoView({block:'start'}));
  }
  window.lucide?.createIcons();
  Promise.all([ensureFont(state.settings.bodyFont), ensureFont(state.settings.nameFont)]).then(() => {
    if (document.querySelector('.paper-stack')) refreshPreview(false);
  }).catch(error => { console.warn(error); });
}

function renderHistoryTools() {
  return `<div class="history-tools"><button data-action="undo" aria-label="Undo" title="Undo" ${historyIndex <= 0 ? 'disabled' : ''}>${uiIcon('undo-2')}</button><button data-action="redo" aria-label="Redo" title="Redo" ${historyIndex >= history.length - 1 ? 'disabled' : ''}>${uiIcon('redo-2')}</button></div>`;
}

function renderFlowEditor(isResume, mode) {
  return `
    <div class="flow-shell">
      ${renderFlowTopbar(isResume, mode)}
      ${renderDocumentBar()}
      ${hosted ? `<p class="save-state cloud-save-status" data-sync-status role="status">${syncStatusHtml()}</p>` : ''}
      <main class="flow-main ${mode === "customize" ? "is-customize" : ""} ${state.ui.preview ? 'preview-open' : ''}">
        <section class="flow-left ${isResume ? "resume-left" : "letter-left"}">
          ${isResume && mode === "content" ? renderResumeContent() : ""}
          ${isResume && mode === "customize" ? renderResumeCustomize() : ""}
          ${isResume && mode === "ai" ? renderAiTools() : ""}
          ${!isResume && mode === "write" ? renderLetterWrite() : ""}
          ${!isResume && mode === "customize" ? renderLetterCustomize() : ""}
          ${!isResume && mode === "ai" ? renderAiTools() : ""}
        </section>
        <aside class="flow-preview-wrap" aria-label="Document preview">
          ${renderPaper(isResume)}
        </aside>
      </main>
      ${mode === 'ai' ? '' : renderHistoryTools()}
      ${renderModal()}
      ${state.ui.toast ? `<div class="toast">${escapeHtml(state.ui.toast)}</div>` : ""}
    </div>
  `;
}

function renderFlowTopbar(isResume, mode) {
  const tabs = isResume
    ? [
        ["My documents", "resume", icon.grid, ""],
        ["Content", "resume/content", icon.doc, "content"],
        ["Design", "resume/customize", icon.palette, "customize"],
        ["Assistant", "resume/ai", icon.magic, "ai"],
      ]
    : [
        ["My documents", "cover-letter", icon.grid, ""],
        ["Write", "cover-letter/write", icon.doc, "write"],
        ["Design", "cover-letter/customize", icon.palette, "customize"],
        ["Assistant", "cover-letter/ai", icon.magic, "ai"],
      ];
  return `
    <header class="flow-topbar">
      <nav class="flow-tabs" aria-label="${isResume ? "Resume" : "Cover letter"} sections">
        ${tabs.map(([label, route, svg, key], index) => `<button class="flow-tab ${mode === key ? "active" : ""}" data-route="${route}"><span class="tab-icon">${uiIcon(['grip','file-text','pencil-ruler','wand-sparkles'][index])}</span>${label}</button>`).join("")}
      </nav>
      <div class="top-actions">
        <select class="doc-select" aria-label="Selected document" data-document-select>
          ${documents[activeKind].map(d => `<option value="${escapeAttr(d.id)}" ${d.id === activeIds[activeKind] ? 'selected' : ''}>${escapeHtml(d.content.title)}</option>`).join('')}
        </select>
        <button class="download-button" data-action="download">Download <span class="button-icon">${uiIcon('file-down')}</span></button>
        <button class="square-menu" aria-label="More options" data-modal="more">${icon.dots}</button>
        <button class="mobile-preview outline-small" data-action="preview">${uiIcon(state.ui.preview ? 'pencil' : 'eye')} ${state.ui.preview ? 'Edit' : 'Preview'}</button>
      </div>
    </header>
  `;
}

function renderResumeContent() {
  if (state.ui.personalOpen) return renderPersonalEditor();
  if (state.ui.editingEntry) return renderFocusedEntry();
  const sections = getResumeSections();
  return `
    <article class="resume-profile-card ${state.ui.personalOpen ? "active" : ""}" data-action="toggle-personal">
      <div class="resume-profile-copy">
        <h1>${escapeHtml(state.resume.name || 'Personal details')}</h1>
        ${profileLine(uiIcon('mail'), state.resume.email)}
        ${profileLine(uiIcon('phone-call'), state.resume.phone)}
        ${profileLine(uiIcon('map-pin'), state.resume.location)}
      </div>
      ${photoButton("large")}
    </article>
    ${state.ui.personalOpen ? renderPersonalEditor() : ""}
    <div class="accordion-list">
      ${sections.map(renderResumeSectionBlock).join("")}
    </div>
    <div class="add-content-wrap">
      <button class="add-content-button" data-action="toggle-add-content">${icon.plus}<span>Add Content</span></button>
      ${state.ui.addContentOpen ? renderAddContentMenu() : ""}
    </div>
  `;
}

function renderPersonalEditor() {
  const details = ['email','phone','location','website','linkedin','github'];
  return card('Edit Personal Details', `
    <div class="personal-grid"><div>${flowInput('Full name','resume.name',state.resume.name)}${flowInput('Professional title','resume.professionalTitle',state.resume.professionalTitle || '')}</div><div class="photo-field"><span>Photo</span>${photoButton()}</div></div>
    ${(state.resume.detailOrder || details).map(key => `<div class="letter-detail-row" draggable="true" data-resume-detail-drag="${key}">${flowInput(key === 'linkedin' ? 'LinkedIn' : key === 'github' ? 'GitHub' : key[0].toUpperCase()+key.slice(1), `resume.${key}`, state.resume[key] || '', 'handle')}</div>`).join('')}
    ${Object.entries(state.resume.extraDetails || {}).map(([key,value]) => `<div class="optional-detail">${flowInput(key,`resume.extraDetails.${key}`,value)}<button class="icon-mini" data-remove-detail="${escapeAttr(key)}" aria-label="Remove ${escapeAttr(key)}">${uiIcon('x')}</button></div>`).join('')}
    <div class="add-details"><p>Add details</p>${['Nationality','Date of Birth','Visa','Passport or Id','Availability','Portfolio','Driving License','Work Permit','Custom'].filter(key=>!(key in (state.resume.extraDetails || {}))).map(key=>`<button class="chip" data-add-resume-detail="${key}">${uiIcon('plus')}${key}</button>`).join('')}</div>
  `, 'focused-editor') + editorDone();
}

function uiIcon(name) { return `<i data-lucide="${name}" aria-hidden="true"></i>`; }
function editorDone() { return `<div class="editor-done"><button class="add-content-button" data-action="editor-done">${uiIcon('check')}Done</button></div>`; }

function renderFocusedEntry() {
  const {key,index} = state.ui.editingEntry;
  const section = getResumeSections().find(s=>s.key === key);
  if (!section) { state.ui.editingEntry = null; return renderResumeContent(); }
  if (key === 'profile') return card('Edit Profil', `${flowInput('Heading','resume.sectionTitles.profile',section.label)}${richEditor('resume.profile',state.resume.profile,'Profile')}`, 'focused-editor') + editorDone();
  const entry = getSectionEntries(key)[index];
  if (!entry) { state.ui.editingEntry = null; return renderResumeContent(); }
  const base = section.custom ? `resume.customSections.${section.index}.entries.${index}` : `resume.${key}.${index}`;
  const skill = key === 'skills' || section.kind === 'languages' || section.kind === 'interests';
  return card('Edit Entry', `<div class="focused-actions"><button class="outline-small tips-button" data-modal="tips">${uiIcon('lightbulb')}Get Tips</button><button class="icon-mini" title="Show or hide entry" aria-label="Show or hide entry" data-entry-visible="${key}" data-index="${index}">${uiIcon(entry.visible === false ? 'eye-off' : 'eye')}</button><button class="icon-mini" title="Duplicate entry" aria-label="Duplicate entry" data-entry-duplicate="${key}" data-index="${index}">${uiIcon('copy')}</button><button class="icon-mini danger" title="Delete entry" aria-label="Delete entry" data-entry-delete="${key}" data-index="${index}">${uiIcon('trash-2')}</button></div>
    ${flowInput(skill ? 'Skill' : 'Title',`${base}.title`,entry.title)}
    ${!skill ? `${flowInput('Subtitle',`${base}.subtitle`,entry.subtitle || '')}<div class="two-col">${flowInput('Date',`${base}.date`,entry.date || '')}${flowInput('Location',`${base}.location`,entry.location || '')}</div>${flowInput('Link',`${base}.url`,entry.url || '', '', 'https://')}` : ''}
    ${richEditor(`${base}.description`,entry.description || '',skill ? 'Information / Sub-skills' : 'Description')}
    ${skill ? flowSelect('Skill level',`${base}.level`,entry.level || 'Select skill level',['Select skill level','Beginner','Intermediate','Advanced','Expert']) : ''}
  `, 'focused-editor') + editorDone() + `<button class="section-customizations" data-action="edit-section-design">${uiIcon('sliders-horizontal')}<span>Show customizations for this section</span>${icon.chevron}</button>`;
}

function renderResumeSectionBlock(section) {
  if (section.pageBreak) {
    return `
      <div class="resume-section-block page-break-block">
        <div class="accordion-card page-break-card">
          <span class="accordion-icon">${icon.grid}</span>
          <span>Page break</span>
          <button class="icon-mini danger" aria-label="Delete page break" data-section-delete="${escapeAttr(section.key)}">${icon.trash}</button>
        </div>
      </div>
    `;
  }
  const expanded = state.ui.expanded.has(section.key);
  const visible = isSectionVisible(section.key);
  return `
    <div class="resume-section-block">
      <button class="accordion-card ${expanded ? "active" : ""}" data-section-toggle="${escapeAttr(section.key)}">
        <span class="accordion-icon">${section.svg}</span>
        <span>${escapeHtml(section.label)}</span>
        <span class="section-state">${visible ? "" : "Hidden"}</span>
        <span class="chev">${icon.chevron}</span>
      </button>
      ${expanded ? renderResumeSectionEditor(section) : ""}
    </div>
  `;
}

function renderResumeSectionEditor(section) {
  const entries = section.key === 'profile' ? [{title: state.resume.profile}] : getSectionEntries(section.key);
  return `<section class="accordion-panel"><div class="entry-list">${entries.map((entry,index)=>`<div class="entry-summary" draggable="true" data-entry-drag="${escapeAttr(section.key)}" data-index="${index}"><span class="entry-grip">${uiIcon('grip-vertical')}</span><button class="entry-open" data-entry-edit="${escapeAttr(section.key)}" data-index="${index}">${escapeHtml(entry.title || 'Untitled entry')}</button><button class="icon-mini" aria-label="Edit entry" title="Edit entry" data-entry-edit="${escapeAttr(section.key)}" data-index="${index}">${uiIcon('pencil')}</button></div>`).join('')}</div>
    <div class="section-actions"><button class="outline-small" data-section-heading="${escapeAttr(section.key)}">${uiIcon('pencil')}Edit Heading</button>${section.key !== 'profile' ? `<button class="outline-small" data-entry-add="${escapeAttr(section.key)}">${uiIcon('plus')}Add Entry</button>` : ''}<button class="icon-mini" data-section-visible="${escapeAttr(section.key)}" title="Show or hide section" aria-label="Show or hide section">${uiIcon(isSectionVisible(section.key)?'eye':'eye-off')}</button><button class="icon-mini danger" data-section-delete="${escapeAttr(section.key)}" aria-label="Delete section">${uiIcon('trash-2')}</button></div></section>`;
}

function renderLegacySectionEditor(section) {
  if (section.key === "profile") {
    return `
      <section class="accordion-panel">
        ${checkboxSetting("Show section in document", "settings.visible.profile", state.settings.visible.profile)}
        <label class="flow-label"><span>Profile text</span><textarea class="flow-textarea" data-field="resume.profile">${escapeHtml(state.resume.profile)}</textarea></label>
        <div class="entry-actions"><button class="mini-button" data-action="ai-profile">Improve text</button><button class="mini-button" data-modal="feedback">Ask for feedback</button></div>
      </section>
    `;
  }

  const entries = getSectionEntries(section.key);
  if (section.key === "skills") {
    return `
      <section class="accordion-panel skills-panel">
        ${checkboxSetting("Show section in document", "settings.visible.skills", state.settings.visible.skills)}
        <div class="entry-list skill-entry-list">
          ${entries.map((entry, index) => renderSkillEditor(entry, index)).join("")}
        </div>
        <button class="mini-button add-entry" data-entry-add="skills">${icon.plus}<span>Add skill group</span></button>
      </section>
    `;
  }
  return `
    <section class="accordion-panel">
      ${!section.custom ? checkboxSetting("Show section in document", `settings.visible.${section.key}`, state.settings.visible[section.key]) : checkboxSetting("Show section in document", `resume.customSections.${section.index}.visible`, section.visible !== false)}
      ${section.custom ? flowInput("Section title", `resume.customSections.${section.index}.title`, section.label) : ""}
      <div class="entry-list">
        ${entries.map((entry, index) => renderEntryEditor(section.key, entry, index, section.index)).join("")}
      </div>
      <button class="mini-button add-entry" data-entry-add="${escapeAttr(section.key)}">${icon.plus}<span>Add item</span></button>
    </section>
  `;
}

function renderSkillEditor(entry, index) {
  const base = `resume.skills.${index}`;
  return `
    <article class="skill-editor-row" draggable="true" data-entry-drag="skills" data-index="${index}">
      <div class="entry-grip" aria-hidden="true" title="Drag to reorder">${icon.grid}</div>
      <div class="skill-fields">
        ${flowInput("Skill group", `${base}.title`, entry.title)}
        <label class="flow-label"><span>Skills</span><textarea class="flow-textarea compact" data-field="${escapeAttr(`${base}.description`)}">${escapeHtml(entry.description || "")}</textarea></label>
      </div>
      <div class="entry-actions vertical">
        <button class="icon-mini" aria-label="Move up" data-entry-move="skills" data-index="${index}" data-dir="-1">${icon.up}</button>
        <button class="icon-mini" aria-label="Move down" data-entry-move="skills" data-index="${index}" data-dir="1">${icon.down}</button>
        <button class="icon-mini" aria-label="Duplicate" data-entry-duplicate="skills" data-index="${index}">${icon.copy}</button>
        <button class="icon-mini danger" aria-label="Delete" data-entry-delete="skills" data-index="${index}">${icon.trash}</button>
      </div>
    </article>
  `;
}

function renderEntryEditor(sectionKey, entry, index, customIndex = null) {
  const base = customIndex === null ? `resume.${sectionKey}.${index}` : `resume.customSections.${customIndex}.entries.${index}`;
  const isSkill = sectionKey === "skills";
  return `
    <article class="editor-entry" draggable="true" data-entry-drag="${escapeAttr(sectionKey)}" data-index="${index}">
      <div class="entry-actions">
        <button class="icon-mini" aria-label="Move up" data-entry-move="${escapeAttr(sectionKey)}" data-index="${index}" data-dir="-1">${icon.up}</button>
        <button class="icon-mini" aria-label="Move down" data-entry-move="${escapeAttr(sectionKey)}" data-index="${index}" data-dir="1">${icon.down}</button>
        <button class="icon-mini" aria-label="Duplicate" data-entry-duplicate="${escapeAttr(sectionKey)}" data-index="${index}">${icon.copy}</button>
        <button class="icon-mini danger" aria-label="Delete" data-entry-delete="${escapeAttr(sectionKey)}" data-index="${index}">${icon.trash}</button>
      </div>
      ${flowInput(isSkill ? "Skill group" : "Title", `${base}.title`, entry.title)}
      ${!isSkill ? `<div class="two-col">${flowInput("Date", `${base}.date`, entry.date || "")}${flowInput("Subtitle", `${base}.subtitle`, entry.subtitle || "")}</div>` : ""}
      <label class="flow-label"><span>${isSkill ? "Details" : "Description"}</span><textarea class="flow-textarea small" data-field="${escapeAttr(`${base}.description`)}">${escapeHtml(entry.description || "")}</textarea></label>
    </article>
  `;
}

function renderAddContentMenu() {
  const options = [
    ["profile", "Summary", ""],
    ["education", "Formation", "Add another education block"],
    ["experiences", "Experience", "Add work, internship, or volunteer experience"],
    ["projects", "Projects", "Add a project section item"],
    ["volunteering", "Volunteering", "Add community or club work"],
    ["skills", "Skills", "Add a skill group"],
    ["certifications", "Certifications", "Create a new certifications section"],
    ["languages", "Languages", "Create a new languages section"],
    ["references", "References", "Create a new references section"],
    ["interests", "Interests", ""],
    ["courses", "Courses", ""],
    ["awards", "Awards", ""],
    ["publications", "Publications", ""],
    ["declaration", "Declaration", ""],
    ["custom", "Custom Section", "Create a blank section"],
  ];
  return `<div class="add-content-menu">${options.map(([key, label, desc]) => `
    <button data-add-section="${key}">
      ${uiIcon(({profile:'contact',education:'graduation-cap',experiences:'briefcase-business',skills:'brain',languages:'languages',certifications:'badge-check',projects:'folder-open',interests:'heart',awards:'trophy',references:'users',declaration:'signature',publications:'book-open',courses:'book',volunteering:'building'})[key] || 'square-plus')}<strong>${escapeHtml(label)}</strong>
    </button>`).join("")}</div>`;
}

function renderLetterWrite() {
  const detailChips = ["LinkedIn", "Website", "Nationality", "Date of Birth", "Visa", "Passport or Id", "Availability", "Portfolio", "Driving License", "Work Permit"];
  const visibleChips = state.ui.showMoreDetails ? detailChips : detailChips.slice(0, 7);
  return `
    <div class="sync-row"><button class="toggle ${state.ui.syncLetter ? "active" : ""}" data-action="toggle-sync" aria-label="Sync personal details"></button>Sync personal details & design with one of your resumes.</div>
    ${card("Personal Details", `
      <div class="personal-grid">
        <div class="field-stack">
          ${flowInput("Full name", "letter.heading", state.letter.heading)}
          ${flowInput("Professional title", "letter.name", state.letter.name)}
        </div>
        <div class="photo-field"><span>Photo</span>${photoButton("small")}</div>
      </div>
      ${renderLetterDetailInputs()}
      <div class="add-details">
        <p>Add details</p>
        ${visibleChips.filter((x) => !(x in state.letter.extraDetails)).map((x) => `<button class="chip" data-add-letter-detail="${escapeAttr(x)}">${icon.plus}${escapeHtml(x)}</button>`).join("")}
        <button class="chip strong" data-action="show-more-details">${state.ui.showMoreDetails ? "Show Less" : "Show More"}</button>
      </div>
    `)}
    ${card("Date", flowInput("", "letter.date", state.letter.date, "", "Enter date"))}
    ${card("Recipient Details", `
      ${flowInput("Recipient Name", "letter.subject", state.letter.subject)}
      ${flowInput("Company Name", "letter.recipient", state.letter.recipient)}
      ${flowInput("Address", "letter.address", state.letter.address || "", "", "Enter Company Address")}
    `)}
    ${card("Body", richEditor('letter.body', state.letter.body, 'Body'))}
    ${card("Signature", `
      ${state.letter.showSignature ? signatureSvg() : `<p class="muted-copy">No signature attached.</p>`}
      <div class="signature-actions"><button class="ghost-button" data-modal="signature">Edit</button><button class="delete-button" data-action="delete-signature">Delete</button></div>
      ${flowInput("Full name", "letter.signature", state.letter.signature)}
      <div class="two-col">${flowInput("Place", "letter.signaturePlace", state.letter.signaturePlace || "", "", "Enter place")}${flowInput("Date", "letter.signatureDate", state.letter.signatureDate || "", "", "Enter date")}</div>
    `)}
  `;
}

function toolbarButton(kind, label, active = false) {
  const toolbarIcons = {
    bold: "B",
    italic: "I",
    underline: "U",
    list: "☷",
    link: "↗",
    left: "≡",
    center: "≡",
    right: "≡",
    justify: "▤",
  };
  const names = {bold:'bold',italic:'italic',underline:'underline',list:'list',link:'link',left:'align-left',center:'align-center',right:'align-right',justify:'align-justify'};
  return `<button class="${active ? "active" : ""} format-${escapeAttr(kind)}" data-format="${escapeAttr(kind)}" title="${escapeAttr(label)}" aria-label="${escapeAttr(label)}">${uiIcon(names[kind])}</button>`;
}

function richEditor(path, value, label) {
  return `<div class="rich-field"><label class="setting-caption">${escapeHtml(label)}</label><div class="toolbar" role="toolbar" aria-label="Text formatting">${[['bold','Bold'],['italic','Italic'],['underline','Underline'],['list','Bulleted list'],['link','Insert link'],['left','Align left'],['center','Align center'],['right','Align right'],['justify','Justify']].map(([key,title])=>toolbarButton(key,title)).join('')}</div><div class="rich-editor" contenteditable="true" role="textbox" aria-multiline="true" aria-label="${escapeAttr(label)}" data-rich-field="${escapeAttr(path)}">${richHtml(value)}</div></div>`;
}

function richHtml(value) {
  const text = String(value || '');
  if (!/<\/?(?:p|div|strong|b|em|i|u|ul|ol|li|a|br)(?:\s|>|\/)/i.test(text)) return text.split(/\n{2,}/).map(p=>`<p>${escapeHtml(p).replaceAll('\n','<br>')}</p>`).join('');
  const template = document.createElement('template');
  template.innerHTML = text;
  for (const el of [...template.content.querySelectorAll('*')]) {
    if (!['P','DIV','STRONG','B','EM','I','U','UL','OL','LI','A','BR','SPAN'].includes(el.tagName)) { el.replaceWith(document.createTextNode(el.textContent)); continue; }
    const href = el.getAttribute('href');
    const align = el.style.textAlign;
    for (const attr of [...el.attributes]) el.removeAttribute(attr.name);
    if (['left','right','center','justify'].includes(align)) el.style.textAlign = align;
    if (el.tagName === 'A' && /^(https?:|mailto:|tel:)/i.test(href || '')) {
      el.setAttribute('href',href); el.setAttribute('data-pdf-link',''); el.setAttribute('rel','noopener noreferrer');
    }
  }
  return template.innerHTML;
}

function advancedPanel(key, body, title = 'Advanced Settings') {
  return `<details class="advanced-panel" data-advanced="${key}" ${state.ui.advanced?.[key] ? 'open' : ''}><summary>${title}${icon.chevron}</summary><div>${body}</div></details>`;
}

function headerAdvanced() {
  return advancedPanel('header', `${choiceRow('Name Style','settings.nameStyle',['Normal','Bold'],state.settings.nameStyle)}${choiceRow('Professional Title Style','settings.titleStyle',['Normal','Bold','Italic'],state.settings.titleStyle)}${sliderRows([['titleSize','Professional Title',state.settings.titleSize,'pt',8,28,0.5]])}`);
}

function linkControls() {
  return settingsCheckboxList([['Underline','settings.linkUnderline'],['Blue color','settings.linkBlue'],['Link icon','settings.linkIcon']]) + advancedPanel('links',settingsCheckboxList([['Apply underline and blue color to header','settings.headerLinkStyles']]));
}

function footerControls() {
  return settingsCheckboxList([['Page numbers','settings.footerPageNumbers'],['Email','settings.footerEmail'],['Name','settings.footerName']]) + advancedPanel('footer',`${settingsCheckboxList([['Custom footer','settings.footerCustom']])}${state.settings.footerCustom ? flowInput('Footer text','settings.footerText',state.settings.footerText) : ''}${choiceRow('Alignment','settings.footerAlign',['Left','Center','Right'],state.settings.footerAlign)}`);
}

function sectionCustomizations() {
  const sections = getResumeSections().filter(s=>!s.pageBreak);
  for (const section of sections) state.settings.sectionOverrides[section.key] ||= {columns: section.key === 'skills' ? 'two' : 'one', hideHeading:false, spacing:1, levelStyle:'text'};
  return advancedPanel('sections',sections.map(section=>{
    const base = `settings.sectionOverrides.${section.key}`;
    const value = state.settings.sectionOverrides[section.key];
    return advancedPanel(`section-${section.key}`,`${choiceRow('Columns',`${base}.columns`,['One','Two'],value.columns)}${settingsCheckboxList([['Hide heading',`${base}.hideHeading`]])}${section.key === 'skills' ? choiceRow('Skill level',`${base}.levelStyle`,['Text','Dots','Bar','None'],value.levelStyle) : ''}`,section.label);
  }).join(''),'Section Customizations');
}

function renderLetterCustomize() {
  const nav = [['letter-language','Document'],['letter-design','Templates'],['letter-layout','Layout'],['letter-font-size','Font Size'],['letter-spacing','Spacing'],['letter-font','Font'],['letter-color','Colors'],['letter-header','Header'],['letter-photo','Photo'],['letter-links','Links'],['letter-date','Date'],['letter-declaration','Declaration'],['letter-footer','Footer']];
  return `<div class="customize-layout"><nav class="customize-nav" aria-label="Customize sections">${nav.map(([key,label])=>`<button data-custom-nav="${key}" class="${state.ui.customizeNav === key ? 'active' : ''}">${label}</button>`).join('')}</nav><div class="customize-panels">
    ${card("Design Ideas", `<p class="muted-copy">Browse through starting points for the document style.</p><button class="outline-small" data-modal="design-ideas">Browse Ideas</button>`, "custom-card", "letter-design")}
    ${card("Language & Region", `${flowSelect("Select Language", "settings.language", state.settings.language, ["English (UK)", "English (US)", "French", "Arabic"])}${choiceRow("Page Format", "settings.pageFormat", ["A4", "US Letter"], state.settings.pageFormat)}`, "custom-card", "letter-language")}
    ${card("Layout", `${layoutTiles("settings.headerPosition", ["Top", "Left", "Right"], state.settings.headerPosition)}`, "custom-card", "letter-layout")}
    ${card("Color", `${colorControls(false)}`, "custom-card", "letter-color")}
    ${card('Link Styling', linkControls(), 'custom-card', 'letter-links')}
    ${card("Header", `${choiceRow("Text Alignment", "settings.headerAlign", ["Left", "Center"], state.settings.headerAlign)}${choiceRow("Details Arrangement", "settings.detailsStyle", ["Icon", "Bullet", "Bar"], state.settings.detailsStyle)}${iconChoices()}`, "custom-card", "letter-header")}
    ${card("Photo", `${photoCustomizeCopy()}<button class="outline-small" data-modal="photo">${state.photo.dataUrl ? "Edit photo" : "Add photo"}</button>`, "custom-card", "letter-photo")}
    ${card('Font size',sliderRows([['fontScale','Base Font Size',state.settings.fontScale,'',0.65,1.8,0.05],['titleSize','Professional Title',state.settings.titleSize,'pt',8,28,0.5],['nameSize','Full Name',state.settings.nameSize,'pt',10,36,0.5]]),'custom-card','letter-font-size')}
    ${card('Spacing',spacingControls(),'custom-card','letter-spacing')}
    ${card("Font", `${fontSelects()}`, "custom-card", "letter-font")}
    ${card("Date", `${choiceRow("Position", "settings.datePosition", ["Left", "Right"], state.settings.datePosition)}`, "custom-card", "letter-date")}
    ${card("Declaration", `${choiceRow("Position", "settings.declarationPosition", ["Left", "Right"], state.settings.declarationPosition)}${settingsCheckboxList([["Show line", "settings.declarationLine"]])}`, "custom-card", "letter-declaration")}
    ${card('Footer',footerControls(),'custom-card','letter-footer')}
    <div class="feedback-row">Do you have any feedback? <button class="outline-small" data-modal="feedback">Give feedback</button></div>
    </div></div>
  `;
}

function renderResumeCustomize() {
  const navItems = [
    ["document", "Document"],
    ["templates", "Templates"],
    ["layout", "Layout"],
    ["font-size", "Font Size"],
    ["spacing", "Spacing"],
    ["entry-layout", "Entry Layout"],
    ["headings", "Headings"],
    ["font", "Font"],
    ["colors", "Colors"],
    ["header", "Header"],
    ["photo", "Photo"],
    ["links", "Links"],
    ["footer", "Footer"],
    ["sections", "Sections"],
  ];
  return `
    <div class="customize-layout">
      <nav class="customize-nav" aria-label="Customize sections">
        ${navItems.map(([key, label]) => `<button class="${state.ui.customizeNav === key ? "active" : ""}" data-custom-nav="${key}">${escapeHtml(label)}</button>`).join("")}
      </nav>
      <div class="customize-panels">
        ${card("Document Settings", `${flowSelect("Language", "settings.language", state.settings.language, ["English (UK)", "English (US)", "French", "Arabic"])}${flowSelect("Date Format", "settings.dateFormat", state.settings.dateFormat, ["DD/MM/YYYY", "MM/DD/YYYY", "YYYY-MM-DD", "Month YYYY"])}${flowSelect("Page Format", "settings.pageFormat", state.settings.pageFormat, ["A4", "US Letter"])}`, "custom-card", "document")}
        ${card("Design Templates", `<p class="muted-copy">Update your entire resume design with one click.</p><div class="template-browser"><div class="template-strip"></div><button class="outline-small" data-modal="templates">Browse templates</button></div>`, "custom-card", "templates")}
        ${card("Layout", `${choiceRow("Columns", "settings.columns", ["One", "Two", "Mix"], state.settings.columns)}<p class="setting-caption">Change Section Layout</p>${renderSectionOrder()}${state.ui.addContentOpen ? renderAddContentMenu() : ""}`, "custom-card", "layout")}
        ${card('Font Size',sliderRows([['fontScale','Base Font Size',state.settings.fontScale,'',0.65,1.8,0.05],['nameSize','Full Name',state.settings.nameSize,'pt',10,36,0.5],['headingSize','Section Headings',state.settings.headingSize,'pt',8,24,0.5],['entryHeaderScale','Entry Header',state.settings.entryHeaderScale,'',0.75,1.5,0.05]]),'custom-card','font-size')}
        ${card('Spacing',spacingControls(),'custom-card','spacing')}
        ${card('Entry Layout',`${entryLayoutDemo()}${choiceRow('Subtitle Placement','settings.subtitlePlacement',['Same Line','Next Line'],state.settings.subtitlePlacement)}${advancedPanel('entries',`${choiceRow('Column Width','settings.columnWidth',['Auto','Manual'],state.settings.columnWidth)}${state.settings.columnWidth === 'manual' ? sliderRows([['entryColumnWidth','Date column width',state.settings.entryColumnWidth,'%',15,45,1]]) : ''}${choiceRow('Subtitle Style','settings.subtitleStyle',['Normal','Bold','Italic'],state.settings.subtitleStyle)}${choiceRow('Date Style','settings.dateStyle',['Normal','Bold','Italic'],state.settings.dateStyle)}${choiceRow('Location Style','settings.locationStyle',['Normal','Bold','Italic'],state.settings.locationStyle)}${settingsCheckboxList([['Indent body','settings.indentBody']])}${choiceRow('List Style','settings.listStyle',['Bullet','Hyphen'],state.settings.listStyle || 'bullet')}`)}`,'custom-card','entry-layout')}
        ${card("Section Headings", `${choiceRow("Style", "settings.sectionStyle", ["Line", "Box", "None", "Bar", "Caps", "Plain"], state.settings.sectionStyle)}${choiceRow("Capitalisation", "settings.capitalisation", ["Capitalize", "Uppercase"], state.settings.capitalisation)}${choiceRow("Icons", "settings.sectionIcons", ["None", "Outline", "Filled"], state.settings.sectionIcons)}`, "custom-card", "headings")}
        ${card("Font", `${fontSelects()}`, "custom-card", "font")}
        ${card("Colors", `${colorControls(true)}`, "custom-card", "colors")}
        ${card("Header", `${choiceRow("Text Alignment", "settings.headerAlign", ["Left", "Center"], state.settings.headerAlign)}${choiceRow("Details Arrangement", "settings.detailsStyle", ["Icon", "Bullet", "Bar"], state.settings.detailsStyle)}${iconChoices()}`, "custom-card", "header")}
        ${card("Photo", `${photoCustomizeCopy()}<button class="outline-small" data-modal="photo">${state.photo.dataUrl ? "Edit photo" : "Add photo"}</button>`, "custom-card", "photo")}
        ${card('Link Styling',linkControls(),'custom-card','links')}
        ${card('Footer',footerControls(),'custom-card','footer')}
        <div id="custom-sections">${sectionCustomizations()}</div>
        <div class="share-row"><span>Want to share your design?</span><button class="outline-small" data-modal="share">Manage shareable link</button><span>Do you have any feedback?</span><button class="outline-small" data-modal="feedback">Give feedback</button></div>
      </div>
    </div>
  `;
}

function spacingControls() {
  return sliderRows([['lineHeight','Line Height',state.settings.lineHeight,'',0.9,2,0.05],['spacing','Space Between Elements',state.settings.spacing,'',0.4,2,0.05],['marginX','Left & Right Margin',state.settings.marginX,'mm',5,40,1],['marginY','Top & Bottom Margin',state.settings.marginY,'mm',5,40,1]]);
}

function renderSectionOrder() {
  const rows = getResumeSections().map((section, index, list) => {
    const visible = isSectionVisible(section.key);
    const key = escapeAttr(section.key);
    const isBreak = section.pageBreak;
    return `<div class="section-row ${isBreak ? "page-break-row" : ""}" draggable="true" data-layout-drag="${key}" data-layout-drop="${key}">
      <span class="section-grip" title="Drag to reorder">${icon.grid}</span>
      <span class="section-label">${escapeHtml(isBreak ? "Page break" : section.label)}</span>
      <button class="layout-icon" data-section-move="${key}" data-dir="-1" ${index === 0 ? "disabled" : ""} aria-label="Move up">${icon.up}</button>
      <button class="layout-icon" data-section-move="${key}" data-dir="1" ${index === list.length - 1 ? "disabled" : ""} aria-label="Move down">${icon.down}</button>
      ${isBreak ? `<span class="section-pill">Break</span>` : `<button class="section-pill" data-section-visible="${key}">${visible ? "Shown" : "Hidden"}</button>`}
      <button class="layout-icon danger" data-section-delete="${key}" aria-label="${section.custom ? "Delete section" : "Hide section"}">${section.custom ? icon.trash : icon.eye}</button>
    </div>`;
  }).join("");
  return `<div class="section-order" data-section-order>
    <div class="personal-layout-row">${icon.person}<span>Personal Details</span></div>
    ${rows}
    <button class="section-add-row" data-action="add-page-break">${icon.grid}<span>Page break</span></button>
    <button class="section-add-row" data-action="toggle-add-content">${icon.plus}<span>Add section</span></button>
  </div>`;
}

function renderAiTools() {
  const doc=currentDocument(), session=assistantSession();
  const provider=PROVIDERS[aiConfig.provider];
  const changed=session.proposal && session.base !== JSON.stringify(aiDocument(doc));
  return `<section class="assistant-panel" aria-label="Document assistant">
    <div class="assistant-heading"><div><h2>Document assistant</h2><p>${escapeHtml(doc.content.title)} <span class="language-tag">${doc.language.toUpperCase()}</span></p></div>${renderHistoryTools()}</div>
    <details class="assistant-connection" ${!aiKey || session.connectionOpen ? 'open' : ''} data-ai-connection>
      <summary>${uiIcon('key-round')} ${escapeHtml(provider.label)} <span>${aiKey ? 'Key saved on this device' : 'Connect API'}</span>${icon.chevron}</summary>
      <div class="connection-fields">
        <label class="flow-label"><span>Provider</span><select class="flow-input" data-ai-config="provider">${Object.entries(PROVIDERS).map(([id,p])=>`<option value="${id}" ${id===aiConfig.provider?'selected':''}>${escapeHtml(p.label)}</option>`).join('')}</select></label>
        ${aiConfig.provider==='custom' ? `<label class="flow-label"><span>API base URL</span><input class="flow-input" type="url" data-ai-config="baseUrl" value="${escapeAttr(aiConfig.baseUrl)}" placeholder="https://api.example.com/v1"></label>` : ''}
        <label class="flow-label"><span>Model ID</span><input class="flow-input" data-ai-config="model" value="${escapeAttr(aiConfig.model)}" autocomplete="off"></label>
        <label class="flow-label"><span>API key</span><input class="flow-input" type="password" data-ai-key value="${escapeAttr(aiKey)}" autocomplete="off" spellcheck="false" placeholder="Paste your provider API key"></label>
        <div class="connection-footer"><small data-key-storage-status>${escapeHtml(keyStorageError || (githubConnection?.passphrase ? 'Saved in this browser and, encrypted, on GitHub for your other devices.' : 'Saved in this browser, separately for each provider.') + ' Use Forget key on shared devices. API usage is billed by your provider.')}</small><button class="outline-small" data-assistant-action="test-connection" ${session.connectionBusy || session.busy ? 'disabled':''}>${uiIcon('plug-zap')}${session.connectionBusy?'Checking...':'Test connection'}</button><button class="outline-small" data-assistant-action="forget-key">${uiIcon('key-round')}Forget key</button></div>
        ${session.connectionResult ? `<p class="connection-result ${session.connectionResult.ok?'connection-success':'assistant-error'}" role="status">${escapeHtml(session.connectionResult.message)}</p>`:''}
      </div>
    </details>
    <label class="flow-label job-posting"><span>Job posting / application requirements</span><textarea class="flow-textarea" data-ai-job maxlength="40000" placeholder="Paste the job description here">${escapeHtml(doc.jobPosting)}</textarea></label>
    ${activeKind==='letter' ? `<label class="flow-label"><span>Reference CV (optional)</span><select class="flow-input" data-ai-reference><option value="">No reference CV</option>${documents.resume.map(d=>`<option value="${escapeAttr(d.id)}" ${session.referenceId===d.id?'selected':''}>${escapeHtml(d.content.title)} (${d.language.toUpperCase()})</option>`).join('')}</select></label>` : ''}
    <div class="assistant-quick"><button class="outline-small" data-ai-prompt="tailor">${uiIcon('briefcase-business')}Tailor to this job</button><button class="outline-small" data-ai-prompt="translate">${uiIcon('languages')}${doc.needsTranslation ? 'Translate into '+(doc.language==='fr'?'French':'English') : (documents[activeKind].some(d=>d.groupId===doc.groupId && d.language!==doc.language) ? 'Open ' : 'Create ')+(doc.language==='fr'?'English':'French')+' version'}</button><button class="outline-small" data-ai-prompt="review">${uiIcon('scan-text')}Review document</button></div>
    <div class="assistant-messages" role="log" aria-label="Assistant conversation" aria-live="polite">${doc.chat.length ? doc.chat.map(m=>`<article class="chat-message ${m.role==='user'?'from-user':'from-assistant'}"><strong>${m.role==='user'?'You':'Assistant'}</strong><div>${escapeHtml(m.content)}</div></article>`).join('') : `<div class="chat-empty">${uiIcon('messages-square')}<p>What would you like to change?</p></div>`}</div>
    ${session.error ? `<p class="assistant-error" role="alert">${escapeHtml(session.error)}</p>` : ''}
    ${session.proposal?.changes.length ? `<section class="assistant-proposal" aria-label="Proposed changes"><h3>${session.proposal.changes.length} proposed changes</h3>${session.proposal.warnings.map(w=>`<p class="proposal-warning">${escapeHtml(w)}</p>`).join('')}${session.proposal.changes.map(change=>{
      const [root,key]=change.path.split('.');
      return `<details><summary>${escapeHtml(key)}${icon.chevron}</summary><div class="change-comparison"><div><strong>Before</strong><pre>${escapeHtml(changeText(session.source[root][key]))}</pre></div><div><strong>After</strong><pre>${escapeHtml(changeText(change.value))}</pre></div></div></details>`;
    }).join('')}${changed ? '<p class="proposal-warning">The document changed after this request. Save the proposal as a copy to keep both versions.</p>' : ''}<div class="proposal-actions"><button class="download-button" data-assistant-action="apply" ${changed || !session.proposal.changes.length?'disabled':''}>${uiIcon('check')}Apply changes</button><button class="outline-small" data-assistant-action="apply-copy" ${!session.proposal.changes.length?'disabled':''}>${uiIcon('copy')}Save as copy</button><button class="outline-small" data-assistant-action="discard">Discard</button></div></section>` : ''}
    <form class="assistant-compose" data-ai-form>
      <label class="flow-label"><span>Message</span><textarea class="flow-textarea" data-ai-draft maxlength="16000" placeholder="Adapt my CV for this application, keep it on one page..." ${session.busy?'disabled':''}>${escapeHtml(session.draft)}</textarea></label>
      <label class="assistant-consent"><input type="checkbox" data-ai-consent ${session.consent?'checked':''}><span>I agree to send this document, chat and job posting${activeKind==='letter'?' (and selected CV)':''} to <strong data-ai-destination>${escapeHtml(aiConfig.provider==='custom' ? aiConfig.baseUrl || 'the custom provider' : provider.label)}</strong>.</span></label>
      <div class="assistant-send"><small>Changes require your review. Photos, signatures and other documents stay local.</small>${session.busy ? `<button type="button" class="outline-small" data-assistant-action="cancel">${uiIcon('square')}Stop</button>` : `<button class="download-button" type="submit">${uiIcon('send')}Send</button>`}</div>
      ${session.busy ? '<p role="status" class="assistant-working">Preparing a proposal...</p>' : ''}
    </form>
  </section>`;
}

function currentDocument() {return prepareDocument(documents[activeKind].find(d=>d.id===activeIds[activeKind]));}
function assistantSession() {
  const id=activeIds[activeKind];
  if(!aiSessions.has(id)) {
    const doc=currentDocument();
    let pending={};
    try {if(doc.pendingProposal) pending={...doc.pendingProposal,source:{...structuredClone(doc),content:{...doc.content,...doc.pendingProposal.source.content},settings:{...doc.settings,...doc.pendingProposal.source.settings}},proposal:validateProposal(doc.pendingProposal.proposal,activeKind)};} catch {}
    aiSessions.set(id,{draft:doc.assistantDraft,consent:readConsent(),busy:false,error:'',proposal:null,referenceId:'',...pending});
  }
  return aiSessions.get(id);
}
function setAssistantDraft(value) {
  assistantSession().draft=value;
  currentDocument().assistantDraft=value;
  saveLibrary();
}
function changeText(value) {return value === undefined ? '(empty)' : typeof value==='string' ? value : JSON.stringify(value,null,2);}

function renderDocumentBar() {
  const doc=currentDocument();
  const versionButtons=['fr','en'].map(language=>{
    const exists=documents[activeKind].some(d=>d.groupId===doc.groupId && d.language===language);
    const label=language==='fr'?'Français':'English';
    return `<button data-language-version="${language}" aria-pressed="${doc.language===language}" title="${exists?'Open':'Create'} ${label} version">${!exists?uiIcon('plus'):''}${label}</button>`;
  }).join('');
  return `<div class="document-bar"><div class="document-identity"><button class="document-name" data-modal="filename" title="Rename document">${escapeHtml(doc.content.title)}${uiIcon('pencil')}</button><span data-save-status class="save-state ${storageError?'save-error':''}" role="status">${escapeHtml(storageError || 'Saved on this device')}</span>${githubConnection ? '<span data-sync-status class="save-state" role="status">'+syncStatusHtml()+'</span>' : ''}</div><div class="document-controls"><div class="version-switch" role="group" aria-label="Language versions">${versionButtons}</div><select class="document-status" aria-label="Document status" data-document-status>${['draft','ready','submitted'].map(status=>`<option value="${status}" ${doc.status===status?'selected':''}>${status[0].toUpperCase()+status.slice(1)}</option>`).join('')}</select><button class="icon-mini" data-action="duplicate-document" aria-label="Duplicate document" title="Duplicate document">${uiIcon('copy')}</button><button class="icon-mini" data-modal="revisions" aria-label="Saved checkpoints" title="Saved checkpoints">${uiIcon('history')}</button></div>${doc.needsTranslation ? `<div class="translation-notice">${uiIcon('languages')} <span>${doc.language==='fr'?'French':'English'} draft · Translation not applied</span><button data-assistant-action="translate">${assistantSession().proposal?'Review translation':'Translate with assistant'}</button></div>`:''}</div>`;
}

function switchLanguage(language) {
  storeDocument();
  const current=currentDocument();
  if(current.language===language) return;
  let version=documents[activeKind].find(d=>d.groupId===current.groupId && d.language===language);
  if(!version) {
    version=languageVersion(current,language,`${activeKind}-${crypto.randomUUID()}`);
    documents[activeKind].push(version);
  }
  activeIds[activeKind]=version.id; loadDocument(activeKind); state.ui.modal=null;
  if(version.needsTranslation) {setAssistantDraft(assistantSession().draft || translationPrompt(language)); navigate(activeKind==='resume'?'resume/ai':'cover-letter/ai');}
  render();
}
function translationPrompt(language) {return `Translate ALL text in this ${activeKind==='resume'?'CV, including profile, sectionTitles, every entry title, subtitle, description, skills and date labels':'cover letter, including heading, subject, recipient salutation, entire body, closing and date labels'} into ${language==='fr'?'French':'English'}. Return complete translated fields, never summaries or omitted paragraphs. Preserve all facts, proper names, contact details, links and design. Do not change the internal document title. This is a separate language version; the original remains unchanged.`;}

async function sendAssistant() {
  const session=assistantSession();
  if(session.busy || session.connectionBusy) return;
  session.error='';
  if(!aiKey.trim() || !aiConfig.model.trim() || !session.draft.trim() || !session.consent) {
    session.error=!aiKey.trim()?'Enter your API key in Connect API.':!aiConfig.model.trim()?'Enter a model ID.':!session.draft.trim()?'Write a message first.':'Confirm the data-sharing checkbox before sending.';
    if(!aiKey.trim() || !aiConfig.model.trim()) session.connectionOpen=true;
    render();document.querySelector('.assistant-error')?.scrollIntoView({block:'center'});return;
  }
  persistDocument();
  const doc=currentDocument(), kind=activeKind, id=doc.id;
  session.source=structuredClone(doc); session.base=JSON.stringify(aiDocument(doc));
  session.translation=doc.needsTranslation && /translat/i.test(session.draft);
  const prompt=session.draft;
  const messages=doc.chat.map(m=>({role:m.role,content:m.content}));
  session.busy=true; session.proposal=null; session.controller=new AbortController();
  delete doc.pendingProposal;
  doc.chat.push({role:'user',content:prompt}); doc.chat=doc.chat.slice(-30);
  session.draft=''; doc.assistantDraft=''; saveLibrary(); render();
  try {
    const reference=kind==='letter' ? documents.resume.find(d=>d.id===session.referenceId) : null;
    const requestDocument=aiDocument(session.source);
    if(kind==='resume') requestDocument.content.sectionTitles={...Object.fromEntries(STANDARD_SECTIONS.map(s=>[s.key,s.label])),...requestDocument.content.sectionTitles};
    const data={...aiConfig,apiKey:aiKey,kind,prompt,messages,jobPosting:doc.jobPosting,document:requestDocument,referenceResume:reference ? aiDocument(reference) : undefined};
    const signal=AbortSignal.any([session.controller.signal,AbortSignal.timeout(125000)]);
    const proposal=validateProposal(await callAssistant(data,signal),kind);
    session.proposal=proposal;
    doc.pendingProposal={proposal,source:aiDocument(session.source),base:session.base,translation:session.translation};
    doc.chat.push({role:'assistant',content:proposal.message});doc.chat=doc.chat.slice(-30);
  } catch(error) {session.error=error.name==='AbortError'?'Request stopped. Your document was not changed.':error.message || 'Could not reach the provider.';session.draft=prompt;doc.assistantDraft=prompt;}
  finally {session.busy=false;session.controller=null;saveLibrary();if(activeKind===kind && activeIds[kind]===id) render();}
}

async function testAssistantConnection() {
  const session=assistantSession();
  if(session.busy || session.connectionBusy) return;
  session.connectionOpen=true;
  if(!aiKey || !aiConfig.model.trim()) {session.connectionResult={ok:false,message:'Enter an API key and model ID first.'};render();return;}
  const config={...aiConfig,apiKey:aiKey};
  session.connectionBusy=true;session.connectionResult=null;render();
  try {
    const result=await callAssistant({...config,action:'test'},AbortSignal.timeout(125000));
    if(result.connected!==true) throw new Error('The server did not confirm the connection.');
    if(aiConfig.provider===config.provider && aiConfig.model===config.model && aiKey===config.apiKey) session.connectionResult={ok:true,message:result.message};
  } catch(error) {if(aiConfig.provider===config.provider && aiKey===config.apiKey) session.connectionResult={ok:false,message:error.name==='TimeoutError'?'Connection timed out. Please try again.':error.message};}
  finally {session.connectionBusy=false;render();}
}

async function callAssistant(data, signal) {
  if (githubPages) return browserAssistant(data,signal);
  const response=await fetch('/api/assistant',{method:'POST',headers:{'Content-Type':'application/json'},signal,body:JSON.stringify(data)});
  if(!response.ok) throw new Error((await response.text()).slice(0,500));
  return response.json();
}

function applyAssistant(copy) {
  const session=assistantSession();
  if(!session.proposal?.changes.length) return;
  storeDocument();
  const doc=currentDocument();
  if(!copy && session.base!==JSON.stringify(aiDocument(doc))) {session.error='Your document has changed. Save as copy instead.';render();return;}
  try {
    const next=applyProposal(copy?session.source:doc,session.proposal,activeKind);
    if(copy) {
      Object.assign(next,{id:`${activeKind}-${crypto.randomUUID()}`,revisions:[],chat:structuredClone(doc.chat),assistantDraft:''});
      next.groupId=next.id; next.content.title+=' - tailored'; next.status='draft';
      documents[activeKind].push(next);activeIds[activeKind]=next.id;loadDocument(activeKind);
    } else {
      checkpoint(doc,'Before assistant changes');
      state[activeKind]=next.content;state.settings=next.settings;
    }
    if(session.translation) currentDocument().needsTranslation=false;
    delete doc.pendingProposal;delete currentDocument().pendingProposal;
    session.proposal=null;render();showToast(copy?'Tailored copy saved.':'Changes applied. Undo or Saved checkpoints can restore the previous version.');
  } catch(error) {session.error=error.message;render();}
}

function renderLibrary(isResume) {
  return `
    <div class="library-shell">
      <aside class="library-side">
        <div class="brand-row">${uiIcon('files')}<span>CV Studio</span></div>
        <button class="${isResume ? "active" : ""}" data-route="resume">Resume</button>
        <button class="${!isResume ? "active" : ""}" data-route="cover-letter">Cover Letter</button>
        <button data-modal="tracker">Job Tracker</button>
      </aside>
      <main class="library-main">
        <h1>${isResume ? "My Resumes" : "My Cover Letters"}</h1>
        ${hosted || githubPages ? `<p class="save-state" data-sync-status role="status">${syncStatusHtml()}</p>` : ''}
        <div class="library-toolbar"><p>${documents[activeKind].length} ${isResume ? 'resumes' : 'cover letters'}</p>${githubPages ? `<button class="outline-small" data-modal="github-backup">${uiIcon('cloud')}${githubConnection ? 'GitHub sync' : 'Connect GitHub'}</button>` : ''}<button class="outline-small" data-action="backup">${uiIcon('download')}Export backup</button><button class="outline-small" data-modal="encrypted-backup">${uiIcon('lock')}Secure backup</button><button class="outline-small" data-modal="more">${uiIcon('folder-open')}Manage documents</button></div>
        <div class="library-grid">
          <button class="new-doc" data-action="new-document">${icon.plus}<span>${isResume ? "New resume" : "New letter"}</span></button>
          ${documents[activeKind].map(d=>`<div class="library-document"><button class="doc-thumb" data-document-open="${escapeAttr(d.id)}" aria-label="Open ${escapeAttr(d.content.title)}"><span class="library-preview">${thumbnail(d)}</span></button><div class="library-title">${escapeHtml(d.content.title)}</div><div class="library-meta"><span class="language-tag">${d.language.toUpperCase()}</span><span>${escapeHtml(d.needsTranslation?'Translation pending':d.status)}</span><time datetime="${escapeAttr(d.updatedAt)}">${escapeHtml(new Date(d.updatedAt).toLocaleString(undefined,{dateStyle:'short',timeStyle:'short'}))}</time></div><div class="library-actions"><button class="outline-small" data-library-edit="${escapeAttr(d.id)}">${uiIcon('pencil')}Rename</button><button class="outline-small" data-library-copy="${escapeAttr(d.id)}">${uiIcon('copy')}Duplicate</button></div></div>`).join('')}
        </div>
      </main>
      ${renderModal()}
    </div>
  `;
}

function thumbnail(doc) {
  const saved = {content:state[activeKind],settings:state.settings,photo:state.photo};
  try {
    state[activeKind] = structuredClone(doc.content);
    state.settings = {...documentDefaults(activeKind),...doc.settings};
    state.photo = {...defaultPhoto,...doc.photo};
    return renderPaper(activeKind === 'resume',doc);
  } finally {
    state[activeKind] = saved.content;
    state.settings = saved.settings;
    state.photo = saved.photo;
  }
}

function pdfReferenceSnapshot(kind,content,settings,photo) {
  const {title,...pageContent} = content;
  return JSON.stringify([pageContent,{...documentDefaults(kind),...settings},{...defaultPhoto,...photo}]);
}

function initializePdfReference(doc,kind) {
  const source = doc.pdfReference;
  if (source && typeof source === 'object' && source.baseline === undefined) {
    source.baseline = pdfReferenceSnapshot(kind,doc.content,doc.settings,doc.photo);
  }
}

function currentPdfReference(doc=currentDocument()) {
  initializePdfReference(doc,activeKind);
  const source = doc.pdfReference;
  if (typeof source?.preview !== 'string' || !/^data:image\/(?:webp|jpeg);base64,[A-Za-z0-9+/=]+$/.test(source.preview) ||
      typeof source.pdf !== 'string' || !/^JVBERi0[A-Za-z0-9+/=]+$/.test(source.pdf)) return null;
  return source.baseline === pdfReferenceSnapshot(activeKind,state[activeKind],state.settings,state.photo) ? source : null;
}

function renderPaper(isResume,doc=currentDocument()) {
  const source = currentPdfReference(doc);
  if (source) {
    return `<div class="paper-stack"><article class="paper"><img class="pdf-reference-preview" src="${escapeAttr(source.preview)}" alt="Original PDF preview"></article></div>`;
  }
  const style = paperStyle(isResume);
  const apply = state.settings.applyAccent || {};
  const applyClasses = Object.entries(apply).filter(([, value]) => value).map(([key]) => `apply-${key.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}`).join(" ");
  const behaviorClasses = [
    `format-${state.settings.pageFormat === "US Letter" ? "letter" : "a4"}`,
    `columns-${state.settings.columns}`,
    `entry-${state.settings.entryLayout}`,
    `subtitle-${state.settings.subtitleStyle}`,
    `subtitle-place-${state.settings.subtitlePlacement}`,
    `capital-${state.settings.capitalisation}`,
    `details-${state.settings.detailsStyle}`,
    `icon-${state.settings.iconStyle}`,
    `color-area-${state.settings.colorArea}`,
    state.settings.backgroundImage ? 'has-background-image' : '',
    state.settings.linkBlue ? 'links-blue' : '',
    state.settings.linkUnderline ? 'links-underlined' : '',
    state.settings.linkIcon ? 'links-icon' : '',
    `pattern-${state.settings.backgroundPattern || "paper"}`,
  ].join(" ");
  return `
    <div class="paper-stack" data-paper-kind="${isResume ? "resume" : "letter"}">
      <article class="paper ${isResume ? "resume-paper" : "letter-paper"} ${state.settings.pageFormat === "US Letter" ? "us-letter" : "a4"} color-${escapeAttr(state.settings.colorMode)} ${applyClasses} ${behaviorClasses} header-${state.settings.headerPosition} align-${state.settings.headerAlign}" style="${escapeAttr(style)}">
        <div class="paper-inner">
          ${isResume ? renderResumePaper() : renderLetterPaper()}
          ${renderFooter(isResume)}
        </div>
      </article>
    </div>
  `;
}

function renderResumePaper() {
  return `
    ${renderDocHeader("resume")}
    <main class="resume-doc-body columns-${escapeAttr(state.settings.columns)} ${state.settings.indentBody ? "indent-body" : ""} list-${escapeAttr(state.settings.listStyle || "bullet")}">
      ${getResumeSections().map(renderResumeDocSection).join("")}
    </main>
  `;
}

function renderResumeDocSection(section) {
  if (section.pageBreak) return `<div class="doc-page-break"></div>`;
  if (!isSectionVisible(section.key)) return "";
  if (section.key === "profile") return docSection(section.label, richHtml(state.resume.profile), section.key);
  if (section.key === "skills") {
    const override = state.settings.sectionOverrides.skills || {columns:'two',levelStyle:'text'};
    const entry = s=>`<div class="skill-doc-entry"><strong>${escapeHtml(s.title)} :</strong>${richHtml(s.description)}${skillLevel(s.level,override.levelStyle)}</div>`;
    const visible = state.resume.skills.filter(s=>s.visible !== false);
    const columns = override.columns === 'one' ? [visible] : [visible.filter((_,i)=>i%2 === 0),visible.filter((_,i)=>i%2 === 1)];
    return docSection(section.label, `<div class="skills-grid cols-${override.columns}">${columns.map(entries=>`<div class="skill-column">${entries.map(entry).join('')}</div>`).join('')}</div>`, section.key);
  }
  return docSection(section.label, getSectionEntries(section.key).filter(e=>e.visible !== false).map(entryHtml).join(''), section.key);
}

function skillLevel(level, style = 'text') {
  if (!level || level === 'Select skill level' || style === 'none') return '';
  const count = ['Beginner','Intermediate','Advanced','Expert'].indexOf(level) + 1;
  if (style === 'dots') return `<span class="skill-level dots" aria-label="${escapeAttr(level)}">${Array.from({length:4},(_,i)=>`<i class="${i<count ? 'filled' : ''}"></i>`).join('')}</span>`;
  if (style === 'bar') return `<span class="skill-level bar"><i style="width:${count*25}%"></i></span>`;
  return `<small class="skill-level">${escapeHtml(level)}</small>`;
}

function renderLetterPaper() {
  return `
    ${renderDocHeader("letter")}
    <main class="letter-doc-body align-${escapeAttr(state.letter.bodyStyle.align)}">
      ${state.letter.date ? `<p class="letter-date ${state.settings.datePosition}">${escapeHtml(state.letter.date)}</p>` : ""}
      <p class="subject">${escapeHtml(state.letter.subject)}</p>
      <p class="recipient">${escapeHtml(state.letter.recipient)}</p>
      ${state.letter.address ? `<p class="recipient-address">${escapeHtml(state.letter.address).replaceAll('\n','<br>')}</p>` : ''}
      ${richHtml(state.letter.body)}
      ${state.letter.showSignature ? `<div class="doc-signature ${escapeAttr(state.settings.declarationPosition)} ${state.settings.declarationLine ? "with-line" : "no-line"}">${signatureSvg()}<strong>${escapeHtml(state.letter.signature)}</strong><span>${escapeHtml([state.letter.signaturePlace,state.letter.signatureDate].filter(Boolean).join(', '))}</span></div>` : ""}
    </main>
  `;
}

function renderDocHeader(kind) {
  const isResume = kind === "resume";
  const name = isResume ? state.resume.name : state.letter.heading;
  const subtitle = isResume ? state.resume.professionalTitle || '' : state.letter.name;
  const contact = isResume
    ? [
        ...(state.resume.detailOrder || ['email','phone','location','website','linkedin','github']).map(key=>[
          ({email:icon.mail,phone:icon.phone,location:icon.pin,website:icon.link,linkedin:icon.linkedin,github:icon.github})[key] || icon.link,
          state.resume[key],contactHref(key,state.resume[key])]),
        ...Object.entries(state.resume.extraDetails || {}).map(([key,value])=>[icon.link,value,contactHref(key,value)]),
      ]
    : [
        ...syncLetterDetailOrder().map((key) => {
          const detail = getLetterDetail(key);
          const svg = key === "email" ? icon.mail : key === "phone" ? icon.phone : key === "location" ? icon.pin : icon.link;
          return [svg, detail.value, contactHref(key, detail.value)];
        }),
      ];
  return `
    <header class="doc-header ${isResume ? "resume-doc-header" : "letter-doc-header"} ${state.settings.showPhoto && state.photo.dataUrl ? `has-photo photo-${state.photo.position || 'right'}` : ''}">
      ${state.settings.showPhoto ? docPhoto() : ""}
      <h2>${escapeHtml(name)}</h2>
      ${subtitle ? `<p class="professional-title">${escapeHtml(subtitle)}</p>` : ""}
      ${contactRow(contact)}
    </header>
  `;
}

function renderFooter(isResume) {
  if (!state.settings.footerPageNumbers && !state.settings.footerEmail && !state.settings.footerName && !state.settings.footerCustom) return "";
  const email = isResume ? state.resume.email : state.letter.email;
  const name = isResume ? state.resume.name : state.letter.signature;
  return `<footer class="doc-footer footer-${state.settings.footerAlign}">
    ${state.settings.footerCustom ? `<span>${escapeHtml(state.settings.footerText)}</span>` : ''}
    ${state.settings.footerEmail ? `<span>${escapeHtml(email)}</span>` : ""}
    ${state.settings.footerName ? `<span>${escapeHtml(name)}</span>` : ""}
    ${state.settings.footerPageNumbers ? `<span data-page-number>1 / 1</span>` : ""}
  </footer>`;
}

function card(title, body, className = "", id = "") {
  return `<section class="flow-card ${className}" ${id ? `id="custom-${escapeAttr(id)}"` : ""}><h2>${escapeHtml(title)}</h2>${body}</section>`;
}

function flowInput(label, path, value, right = "", placeholder = "") {
  const input = `<input class="flow-input" data-field="${escapeAttr(path)}" value="${escapeAttr(value ?? "")}" placeholder="${escapeAttr(placeholder)}">`;
  return `<label class="flow-label">${label ? `<span>${escapeHtml(label)}</span>` : ""}<span class="input-wrap">${input}${right === "handle" ? `<span class="drag-handle">↕</span>` : ""}</span></label>`;
}

function renderLetterDetailInputs() {
  return syncLetterDetailOrder().map((key) => {
    const detail = getLetterDetail(key);
    return `<div class="letter-detail-row" draggable="true" data-letter-detail-drag="${escapeAttr(key)}" data-letter-detail-drop="${escapeAttr(key)}">
      ${flowInput(detail.label, detail.path, detail.value, "handle")}
    </div>`;
  }).join("");
}

function syncLetterDetailOrder() {
  const base = ["email", "phone", "location"];
  const extra = Object.keys(state.letter.extraDetails);
  const available = [...base, ...extra];
  const current = Array.isArray(state.letter.detailOrder) ? state.letter.detailOrder : base;
  const kept = [];
  for (const key of current) {
    if (available.includes(key) && !kept.includes(key)) kept.push(key);
  }
  state.letter.detailOrder = [
    ...kept,
    ...available.filter((key) => !kept.includes(key)),
  ];
  return state.letter.detailOrder;
}

function getLetterDetail(key) {
  const standard = {
    email: ["Email", "letter.email", state.letter.email],
    phone: ["Phone", "letter.phone", state.letter.phone],
    location: ["Location", "letter.location", state.letter.location],
  };
  const [label, path, value] = standard[key] || [key, `letter.extraDetails.${key}`, state.letter.extraDetails[key] || ""];
  return { label, path, value };
}

function moveLetterDetailTo(fromKey, targetKey) {
  const order = syncLetterDetailOrder();
  const from = order.indexOf(fromKey);
  const to = order.indexOf(targetKey);
  if (from < 0 || to < 0 || from === to) return;
  order.splice(to, 0, order.splice(from, 1)[0]);
}

function flowSelect(label, path, value, options) {
  return `<label class="flow-label"><span>${escapeHtml(label)}</span><select class="flow-input" data-field="${escapeAttr(path)}">${options.map((option) => `<option ${option === value ? "selected" : ""}>${escapeHtml(option)}</option>`).join("")}</select></label>`;
}

function fontSelects() {
  return ['bodyFont','nameFont'].map(key=>`<label class="flow-label"><span>${key === 'bodyFont' ? 'Body Font' : 'Name Font'}</span><select class="flow-input font-select" aria-label="${key === 'bodyFont' ? 'Body Font' : 'Name Font'}" data-field="settings.${key}">${key === 'nameFont' ? `<option value="same" ${state.settings[key] === 'same' ? 'selected' : ''}>Same as body font</option>` : ''}${Object.entries(FONT_GROUPS).map(([group,fonts])=>`<optgroup label="${group}">${fonts.map(font=>`<option style="font-family:'${font}'" ${state.settings[key] === font ? 'selected' : ''}>${font}</option>`).join('')}</optgroup>`).join('')}</select></label>`).join('');
}

function profileLine(svg, text) {
  return `<p class="profile-line"><span>${svg}</span>${escapeHtml(text)}</p>`;
}

function choiceRow(label, path, items, current) {
  const normalized = String(current).toLowerCase();
  return `<div class="choice-group"><p>${escapeHtml(label)}</p><div class="choice-row">${items.map((item) => {
    const value = normalizeChoice(item);
    const demo = path === 'settings.columns' ? `<span class="columns-demo ${value}"><i></i><i></i><i></i></span>` : path === 'settings.headerAlign' ? uiIcon(value === 'left' ? 'align-left' : 'align-center') : '';
    return `<button class="${String(value).toLowerCase() === normalized ? "active" : ""}" aria-pressed="${String(value).toLowerCase() === normalized}" data-choice="${escapeAttr(path)}" data-value="${escapeAttr(value)}">${demo}${escapeHtml(item)}</button>`;
  }).join("")}</div></div>`;
}

function normalizeChoice(label) {
  const map = {
    "US Letter": "US Letter",
    A4: "A4",
    Top: "top",
    Left: "left",
    Right: "right",
    Center: "center",
    Icon: "icon",
    Bullet: "bullet",
    Bar: "bar",
    One: "one",
    Two: "two",
    Mix: "mix",
    Auto: "auto",
    Manual: "manual",
    Normal: "normal",
    Bold: "bold",
    Italic: "italic",
    "Same Line": "same",
    "Next Line": "next",
    Line: "line",
    Box: "box",
    None: "none",
    Caps: "caps",
    Plain: "plain",
    Capitalize: "capitalize",
    Uppercase: "uppercase",
    Outline: "outline",
    Filled: "filled",
    Hyphen: "hyphen",
  };
  return map[label] || label.toLowerCase();
}

function layoutTiles(path, items, current) {
  return `<div class="layout-tiles">${items.map((label) => {
    const value = normalizeChoice(label);
    return `<button class="${value === current ? "active" : ""}" data-choice="${escapeAttr(path)}" data-value="${escapeAttr(value)}"><span></span><small>${escapeHtml(label)}</small></button>`;
  }).join("")}</div>`;
}

function colorControls(withChecks = false) {
  const dots = ["#111111", "#465A63", "#507480", "#6D8D9E", "#78A7C9", "#5D8BC4", "#73B5DE", "#73C2E8", "#65339D", "#6F3159", "#C75E81", "#C84A70", "#F45B68", "#E43D57", "#21B485"];
  return `
    <div class="color-area-row">${[['full','Full Page'],['header','Header'],['border','Border']].map(([key,label])=>`<button class="color-area ${key} ${state.settings.colorArea === key ? 'active' : ''}" data-choice="settings.colorArea" data-value="${key}"><span></span><small>${label}</small></button>`).join('')}</div>
    <div class="color-style-row small"><button class="color-style ${state.settings.colorMode === "single" ? "active" : ""}" data-choice="settings.colorMode" data-value="single">Single</button><button class="color-style ${state.settings.colorMode === "multi" ? "active" : ""}" data-choice="settings.colorMode" data-value="multi">Multi</button><button class="color-style image-style ${state.settings.colorMode === "image" ? "active" : ""}" data-modal="background-image">Image</button></div>
    <div class="palette-dots">${dots.map((d) => `<button class="${state.settings.accent.toLowerCase() === d.toLowerCase() ? "active" : ""}" style="background:${d}" data-color="${d}" aria-label="Use color ${d}"></button>`).join("")}<button class="rainbow" data-modal="custom-color" aria-label="Custom color"></button></div>
    ${state.settings.colorMode === 'multi' ? `<div class="color-inputs">${[['Accent','accent'],['Text','textColor'],['Background','backgroundColor']].map(([label,key])=>`<label>${label}<input type="color" data-field="settings.${key}" value="${escapeAttr(state.settings[key])}"></label>`).join('')}</div>` : ''}
    ${withChecks ? `<p class="apply-title">Apply Accent Color</p>${settingsCheckboxList([["Name", "settings.applyAccent.name"], ["Job title", "settings.applyAccent.jobTitle"], ["Headings", "settings.applyAccent.headings"], ["Headings lines", "settings.applyAccent.headingLines"], ["Dates", "settings.applyAccent.dates"], ["Link icons", "settings.applyAccent.linkIcons"]])}` : ""}
  `;
}

function settingsCheckboxList(items) {
  return `<div class="checkbox-list">${items.map(([label, path]) => `<label><input type="checkbox" data-checkbox="${escapeAttr(path)}" ${getDeep(state, path) ? "checked" : ""}>${escapeHtml(label)}</label>`).join("")}</div>`;
}

function checkboxSetting(label, path, checked) {
  return `<label class="single-checkbox"><input type="checkbox" data-checkbox="${escapeAttr(path)}" ${checked ? "checked" : ""}>${escapeHtml(label)}</label>`;
}

function sliderRows(rows) {
  return `<div class="slider-rows">${rows.map(([key, label, value, unit, min, max, step]) => {
    const pct = ((value - min) / (max - min)) * 100;
    return `<div class="slider-row"><div><span>${escapeHtml(label)}</span><b>${formatSliderValue(key, value, unit)}</b></div><label class="slider-track" style="--slider-pct:${Math.max(0, Math.min(100, pct))}%"><input type="range" min="${min}" max="${max}" step="${step}" value="${escapeAttr(value)}" data-slider-range="${escapeAttr(key)}" aria-label="${escapeAttr(label)}"><span></span></label><button data-slider="${key}" data-step="${-step}" aria-label="Decrease ${escapeAttr(label)}">-</button><button data-slider="${key}" data-step="${step}" aria-label="Increase ${escapeAttr(label)}">+</button></div>`;
  }).join("")}</div>`;
}

function formatSliderValue(key, value, unit) {
  if (key === "fontScale") return `${(10.5 * value).toFixed(1)}pt`;
  if (["nameScale", "sectionScale", "entryHeaderScale"].includes(key)) {
    const delta = Math.round((value - 1) * 10);
    return `${delta >= 0 ? "+" : ""}${delta}pt`;
  }
  if (key === "marginX" || key === "marginY") return `${Number(value).toFixed(1).replace('.0','')}mm`;
  if (unit === 'pt' || ['titleSize','nameSize','headingSize'].includes(key)) return `${value}pt`;
  if (unit === "px") return `${Math.round(value)}px`;
  return Number(value).toFixed(2).replace(/\.?0+$/, "");
}

function iconChoices() {
  const frames = [['solid','No Frame'],['circle-filled','Circle Filled'],['rounded-filled','Rounded Filled'],['square-filled','Square Filled'],['circle-outline','Circle Outline'],['rounded-outline','Rounded Outline'],['square-outline','Square Outline']];
  return `${choiceRow('Details Layout','settings.detailsLayout',['Row','Grid'],state.settings.detailsLayout)}<div class="icon-choice-row"><p>Icon Style</p><div>${frames.map(([value,label])=>`<button title="${label}" aria-label="Icon Style: ${label}" class="${state.settings.iconStyle === value ? 'active' : ''}" data-choice="settings.iconStyle" data-value="${value}"><span class="contact-icon frame-${value}">${icon.link}</span></button>`).join('')}</div></div>${headerAdvanced()}`;
}

function entryLayoutDemo() {
  return `<div class="entry-layout-demo">${[['classic','Date right'],['compact','Full width'],['date-left','Date left'],['split','Date below title']].map(([value,label]) => `<button title="${label}" aria-label="${label}" class="${state.settings.entryLayout === value ? "active" : ""} demo-${value}" data-choice="settings.entryLayout" data-value="${value}"><span></span><span></span><span></span></button>`).join("")}</div>`;
}

function contactRow(items) {
  const showIcon = state.settings.detailsStyle === 'icon';
  return `<div class="doc-contact layout-${state.settings.detailsLayout} details-${escapeAttr(state.settings.detailsStyle)} ${state.settings.linkBlue && state.settings.headerLinkStyles ? "blue-links" : ""} ${state.settings.linkUnderline && state.settings.headerLinkStyles ? "underline-links" : ""}">${items.filter((x) => x[1]).map(([svg, text, href]) => {
    const content = `${showIcon ? `<span class="contact-icon frame-${escapeAttr(state.settings.iconStyle)}">${svg}</span>` : ""}<span class="contact-text">${escapeHtml(text)}</span>`;
    return href ? `<a href="${escapeAttr(href)}" data-pdf-link>${content}</a>` : `<span>${content}</span>`;
  }).join("")}</div>`;
}

function contactHref(kind, value) {
  const text = String(value || "").trim();
  const key = String(kind || "").toLowerCase();
  if (!text) return "";
  if (key.includes("email") || text.includes("@")) return `mailto:${text.replace(/\s+/g, "")}`;
  if (key.includes("phone") || /^\+?[\d\s().-]+$/.test(text)) return `tel:${text.replace(/[^\d+]/g, "")}`;
  if (key.includes("linkedin")) return socialHref(text, "https://www.linkedin.com/");
  if (key.includes("github")) return socialHref(text, "https://github.com/");
  if (key.includes("website") || key.includes("portfolio") || key.includes("link")) return webHref(text);
  if (/^(https?:\/\/|www\.)/i.test(text)) return webHref(text);
  return "";
}

function socialHref(value, base) {
  const text = String(value || "").trim();
  if (/^https?:\/\//i.test(text)) return text;
  return `${base}${text.replace(/^@/, "").replace(/^\/+/, "")}`;
}

function webHref(value) {
  const text = String(value || "").trim();
  if (!text) return "";
  if (/^https?:\/\//i.test(text)) return text;
  return `https://${text.replace(/^\/+/, "")}`;
}

function docSection(title, body, key = '') {
  const override = state.settings.sectionOverrides[key] || {};
  const renderedTitle = state.settings.capitalisation === "uppercase" ? title.toUpperCase() : title;
  const sectionIcon = state.settings.sectionIcons === "none" ? "" : `<span class="doc-heading-icon">${iconForSectionTitle(title)}</span>`;
  return `<section class="doc-section section-${escapeAttr(state.settings.sectionStyle)} icons-${escapeAttr(state.settings.sectionIcons)} capital-${escapeAttr(state.settings.capitalisation)}" data-doc-section="${escapeAttr(key)}">${override.hideHeading ? '' : `<h3>${sectionIcon}${escapeHtml(renderedTitle)}</h3>`}<div class="section-content ${key === 'skills' ? '' : `cols-${override.columns || 'one'}`}">${body}</div></section>`;
}

function iconForSectionTitle(title) {
  const lower = title.toLowerCase();
  if (lower.includes("profil")) return icon.idCard;
  if (lower.includes("formation")) return icon.cap;
  if (lower.includes("expérience")) return icon.briefcase;
  if (lower.includes("projet")) return icon.folder;
  if (lower.includes("bénévole")) return icon.briefcase;
  if (lower.includes("compétence")) return icon.skills;
  return icon.folder;
}

function entryHtml(entry) {
  const subtitleClass = `subtitle-${state.settings.subtitleStyle} subtitle-${state.settings.subtitlePlacement}`;
  const title = entry.url ? `<a href="${escapeAttr(webHref(entry.url))}" data-pdf-link>${escapeHtml(entry.title)}</a>` : escapeHtml(entry.title || '');
  return `<div class="doc-entry entry-${escapeAttr(state.settings.entryLayout)}"><div class="entry-heading"><div class="entry-title"><strong>${title}</strong>${entry.subtitle && state.settings.subtitlePlacement === 'same' ? `<em class="${subtitleClass}"> ${escapeHtml(entry.subtitle)}</em>` : ''}</div><div class="entry-meta"><span class="entry-date style-${state.settings.dateStyle}">${escapeHtml(formatDate(entry.date || ''))}</span>${entry.location ? `<span class="entry-location style-${state.settings.locationStyle}">${escapeHtml(entry.location)}</span>` : ''}</div></div>${entry.subtitle && state.settings.subtitlePlacement !== 'same' ? `<em class="${subtitleClass}">${escapeHtml(entry.subtitle)}</em>` : ''}${entry.description ? `<div class="entry-description">${richHtml(entry.description)}</div>` : ''}</div>`;
}

function formatDate(value) {
  return String(value).replace(/\b(?:(\d{2})\/)?(\d{2})\/(\d{4})\b/g,(text,day,month,year)=>{
    if (+month < 1 || +month > 12) return text;
    if (state.settings.dateFormat === 'YYYY-MM-DD') return `${year}-${month}${day ? '-'+day : ''}`;
    if (state.settings.dateFormat === 'MM/DD/YYYY') return day ? `${month}/${day}/${year}` : text;
    if (state.settings.dateFormat === 'Month YYYY') return new Intl.DateTimeFormat(state.settings.language === 'French' ? 'fr' : state.settings.language === 'Arabic' ? 'ar' : 'en-GB',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(Date.UTC(+year,+month-1,1)));
    return text;
  });
}

function photoButton(size = "") {
  const hasPhoto = Boolean(state.photo.dataUrl);
  return `<button class="photo-ghost ${escapeAttr(size)} ${hasPhoto ? "has-photo" : ""}" style="${escapeAttr(photoVars())}" data-modal="photo" aria-label="${hasPhoto ? "Edit photo" : "Add photo"}">${hasPhoto ? `<img src="${escapeAttr(state.photo.dataUrl)}" alt="">` : icon.camera}</button>`;
}

function docPhoto() {
  const hasPhoto = Boolean(state.photo.dataUrl);
  return `<div class="doc-photo ${hasPhoto ? "has-photo" : ""}" style="${escapeAttr(photoVars())}">${hasPhoto ? `<img src="${escapeAttr(state.photo.dataUrl)}" alt="">` : icon.camera}</div>`;
}

function photoCustomizeCopy() {
  return state.photo.dataUrl ? `<p class="muted-copy">${escapeHtml(state.photo.name || 'Photo')}</p>${photoRange('docSize','Size',40,160,1,'px')}` : '';
}

function photoVars() {
  const radius = state.photo.shape === 'square' ? '0' : state.photo.shape === 'rounded' ? '12%' : '50%';
  return [
    `--photo-x:${state.photo.x ?? 50}%`,
    `--photo-y:${state.photo.y ?? 50}%`,
    `--photo-zoom:${Number(state.photo.zoom) || 1}`,
    `--photo-radius:${radius}`,
    `--doc-photo-size:${Number(state.photo.docSize) || 52}px`,
    `--photo-rotate:${state.photo.rotate || 0}deg`,
    `--photo-border:${state.photo.border || 0}px`,
    `--photo-grayscale:${state.photo.grayscale ? 1 : 0}`,
  ].join(";");
}

function photoRange(key, label, min, max, step, suffix = "") {
  const value = Number(state.photo[key]);
  return `<label class="photo-range"><span>${escapeHtml(label)} <b>${formatPhotoValue(key, value, suffix)}</b></span><input type="range" min="${min}" max="${max}" step="${step}" value="${escapeAttr(value)}" data-photo-range="${escapeAttr(key)}"></label>`;
}

function formatPhotoValue(key, value, suffix) {
  if (key === "zoom") return `${Math.round(value * 100)}%`;
  return `${Math.round(value)}${suffix}`;
}

function signatureSvg() {
  return `<img class="signature-script" src="${escapeAttr(state.letter.signatureImage || ASSETS.signature)}" alt="">`;
}

function renderModal() {
  if (!state.ui.modal) return "";
  const titleMap = {
    more: "More options",
    templates: "Browse templates",
    feedback: "Feedback",
    share: "Share design",
    photo: "Photo",
    advanced: "Advanced Settings",
    signature: "Signature",
    "design-ideas": "Design Ideas",
    "custom-color": "Custom color",
    "background-image": "Background image",
    filename: "Download filename",
    tracker: "Job Tracker",
    revisions: "Saved checkpoints",
    "encrypted-backup": "Secure backup",
    'github-backup': 'GitHub sync',
  };
  const title = state.ui.modal === 'add-content' ? 'Add content' : state.ui.modal === 'section-heading' ? 'Edit Heading' : titleMap[state.ui.modal] || "Details";
  return `
    <div class="modal-backdrop" data-action="close-modal">
      <section class="modal-card" role="dialog" aria-modal="true" aria-label="${escapeAttr(title)}" data-modal-card>
        <button class="modal-close" data-action="close-modal" aria-label="Close">x</button>
        <h2>${escapeHtml(title)}</h2>
        ${renderModalBody(state.ui.modal)}
      </section>
    </div>
  `;
}

function renderModalBody(kind) {
  if (kind === 'github-backup') {
    const tokenLink = 'https://github.com/settings/personal-access-tokens/new?name=CV+Studio&description=Sync+my+CVs&expires_in=366&contents=write';
    return `<div class="modal-stack">
      ${githubConnection ? `<p>Your ${githubConnection.passphrase ? 'CVs, letters and AI keys' : 'CVs and letters'} sync with <a href="https://github.com/${escapeAttr(githubConnection.repository)}" target="_blank" rel="noopener">${escapeHtml(githubConnection.repository)}</a>.</p>
        <p class="save-state" data-sync-status role="status">${syncStatusHtml()}</p>
        <button class="download-button" data-github-connect="sync">${uiIcon('refresh-cw')}Sync now</button>
        <button class="outline-small" data-github-connect="disconnect">Disconnect this device</button>` : `<p>Connect once on each device. Your CVs then load and save by themselves, including changes made by Claude or ChatGPT.</p>
        <ol><li><a href="${tokenLink}" target="_blank" rel="noopener">Create a GitHub token</a>. Under Repository access choose <strong>Only select repositories</strong>, then your drafts repository. Contents must be <strong>Read and write</strong>.</li><li>Paste it here.</li></ol>`}
      <form class="modal-stack" data-github-form>
        ${githubConnection ? '' : `<label class="flow-label"><span>Private repository</span><input class="flow-input" data-connect-repo value="${escapeAttr(defaultDraftRepo)}" placeholder="owner/repository" autocapitalize="off" spellcheck="false" required></label>
        <label class="flow-label"><span>GitHub token</span><input class="flow-input" data-connect-token type="password" autocomplete="off" placeholder="github_pat_…" required></label>`}
        <label class="flow-label"><span>${githubConnection?.passphrase ? 'Change the passphrase' : 'Passphrase to sync AI keys (optional)'}</span><input class="flow-input" data-connect-passphrase type="password" autocomplete="off" minlength="16" placeholder="At least 16 characters"></label>
        <small>${githubConnection ? 'Use the same passphrase on all your devices.' : 'With a passphrase, your AI keys are encrypted and follow you to your other devices. The token and passphrase stay in this browser, so don’t connect on a shared computer.'}</small>
        <button class="${githubConnection ? 'outline-small' : 'download-button'}">${githubConnection ? 'Save passphrase' : 'Connect'}</button>
      </form>
      <p role="alert" class="assistant-error" data-connect-error hidden></p>
      <details><summary>Import a backup file</summary><div class="modal-stack"><label class="outline-small">${uiIcon('upload')}Import backup file<input class="visually-hidden" type="file" accept=".json,application/json" data-backup-input></label></div></details>
    </div>`;
  }
  if (kind === 'encrypted-backup') {
    return `<div class="modal-stack">
      <p>Back up your CVs, cover letters and saved provider keys together. Use a unique passphrase of at least 16 characters and keep it somewhere safe. You’ll need it to restore your backup.</p>
      <label class="flow-label"><span>Backup passphrase</span><input type="password" autocomplete="off" class="flow-input" data-backup-passphrase></label>
      ${hosted ? `<a class="outline-small" href="/signin-with-chatgpt?return_to=%2F" target="_top">Sign in with ChatGPT for cloud backup</a>
        <p class="muted-copy">Cloud backup saves one encrypted copy to your ChatGPT account. Restore an existing backup on a new device before replacing it.</p>
        <button class="outline-small" data-secure-backup="save">Save cloud copy</button>
        <button class="outline-small" data-secure-backup="restore">Restore cloud copy</button>` : ''}
      <button class="outline-small" data-secure-backup="download">Download encrypted file</button>
      <label class="outline-small">Restore encrypted file<input class="visually-hidden" type="file" accept=".cvbackup" data-secure-backup-file></label>
      <small>Restore adds documents as copies and fills empty key slots.</small>
      <p role="status" data-backup-status></p>
    </div>`;
  }
  if (kind === 'revisions') {
    const doc=currentDocument();
    return `<div class="checkpoint-create"><label class="flow-label"><span>Checkpoint name</span><input class="flow-input" data-checkpoint-name placeholder="Before tailoring for this application"></label><button class="download-button" data-assistant-action="checkpoint">${uiIcon('save')}Save checkpoint</button></div><div class="checkpoint-list">${doc.revisions.length ? [...doc.revisions].reverse().map(revision=>`<div><div><strong>${escapeHtml(revision.label)}</strong><time>${escapeHtml(new Date(revision.date).toLocaleString())}</time></div><button class="outline-small" data-restore-checkpoint="${escapeAttr(revision.id)}">${uiIcon('rotate-ccw')}Restore</button></div>`).join('') : '<p>No checkpoints yet.</p>'}</div>`;
  }
  if (kind === 'tips') return '<p>Use specific skills and tools that are relevant to the position. Keep related skills together, and choose a level only when it adds useful information.</p>';
  if (kind === 'add-content') return renderAddContentMenu();
  if (kind === 'section-heading') {
    const section = getResumeSections().find(s=>s.key === state.ui.headingKey);
    if (!section) return '';
    const path = section.custom ? `resume.customSections.${section.index}.title` : `resume.sectionTitles.${section.key}`;
    return `${flowInput('Heading',path,section.label)}<button class="download-button" data-action="close-modal">Done</button>`;
  }
  if (kind === "templates") {
    return `<div class="template-grid">${[
      ["classic", "Classic", "Alegreya", "#111111"],
      ["modern", "Modern", "Lora", "#465A63"],
      ["sharp", "Sharp", "Roboto", "#65339D"],
      ["editorial", "Editorial", "Playfair Display", "#C75E81"],
      ["compact", "Compact", "Libre Baskerville", "#507480"],
      ["clean", "Clean", "Source Sans 3", "#111111"],
    ].map(([key, name, font, color]) => `<button data-template-preset="${key}" style="--template-accent:${color}"><span></span><strong>${name}</strong><small>${font}</small></button>`).join("")}</div>`;
  }
  if (kind === "signature") {
    return `<div class="modal-stack">${signatureSvg()}<label class="outline-small">${uiIcon('upload')}Upload signature<input class="visually-hidden" type="file" accept="image/png,image/jpeg,image/webp" data-signature-input></label><button class="outline-small" data-action="restore-signature">Use this signature</button><button class="delete-button" data-action="delete-signature">Delete signature</button></div>`;
  }
  if (kind === "photo") {
    return `<div class="modal-stack photo-modal">
      <div class="photo-modal-preview ${state.photo.dataUrl ? "has-photo" : ""}" style="${escapeAttr(photoVars())}">${state.photo.dataUrl ? `<img src="${escapeAttr(state.photo.dataUrl)}" alt="">` : icon.camera}</div>
      <p class="muted-copy">${state.photo.dataUrl ? escapeHtml(state.photo.name || "Uploaded photo") : "Upload a square or portrait photo, then tune the crop exactly in the preview."}</p>
      <input class="visually-hidden" id="photo-upload-input" type="file" accept="image/*" data-photo-input>
      <div class="photo-toolbar">
        <label class="outline-small" for="photo-upload-input">${state.photo.dataUrl ? "Replace photo" : "Upload photo"}</label>
        <button class="outline-small" data-action="toggle-photo">${state.settings.showPhoto ? "Hide from document" : "Show in document"}</button>
        ${state.photo.dataUrl ? `<button class="delete-button" data-action="remove-photo">Remove photo</button>` : ""}
      </div>
      <div class="photo-control-panel ${state.photo.dataUrl ? "" : "disabled"}">
        <div class="choice-group compact"><p>Shape</p><div class="choice-row">${['circle','rounded','square'].map(shape=>`<button class="${state.photo.shape === shape ? 'active' : ''}" data-photo-choice="shape" data-value="${shape}">${shape}</button>`).join('')}</div></div>
        <div class="choice-group"><p>Position</p><div class="choice-row">${['left','right','top'].map(position=>`<button class="${state.photo.position === position ? 'active' : ''}" data-photo-choice="position" data-value="${position}">${position}</button>`).join('')}</div></div>
        ${photoRange("zoom", "Zoom", 1, 3, 0.05)}
        ${photoRange("x", "Horizontal position", 0, 100, 1, "%")}
        ${photoRange("y", "Vertical position", 0, 100, 1, "%")}
        ${photoRange("docSize", "Document size", 40, 160, 1, "px")}
        ${photoRange('rotate','Rotate',-180,180,1,'deg')}
        ${photoRange('border','Border',0,6,1,'px')}
        ${settingsCheckboxList([['Grayscale','photo.grayscale']])}
        <button class="outline-small" data-action="reset-photo-frame">Reset crop</button>
      </div>
      <button class="download-button" data-action="close-modal">Done</button>
    </div>`;
  }
  if (kind === "advanced") {
    return `<div class="modal-stack">
      ${settingsCheckboxList([["Link icon", "settings.linkIcon"], ["Underline links", "settings.linkUnderline"], ["Blue links", "settings.linkBlue"], ["Footer page numbers", "settings.footerPageNumbers"], ["Footer email", "settings.footerEmail"], ["Footer name", "settings.footerName"], ["Declaration line", "settings.declarationLine"]])}
      <button class="outline-small" data-action="close-modal">Done</button>
    </div>`;
  }
  if (kind === "more") {
    return `<div class="modal-stack"><button class="outline-small" data-action="rename-doc">Rename document</button><button class="outline-small" data-action="duplicate-doc">Duplicate document</button><button class="outline-small" data-modal="filename">Manage download filename</button>${githubPages ? `<button class="outline-small" data-modal="github-backup">${uiIcon('cloud')}GitHub sync</button>` : ''}<button class="outline-small" data-action="backup">${uiIcon('download')}Export backup</button><label class="outline-small">${uiIcon('upload')}Import backup<input class="visually-hidden" type="file" accept=".json,application/json" data-backup-input></label><label><input type="checkbox" data-replace-pdf-drafts> Replace drafts that have the same original PDF</label><button class="delete-button" data-action="reset-doc">Reset to uploaded content</button></div>`;
  }
  if (kind === "filename") {
    const { isResume } = getContext();
    return `<div class="modal-stack">
      ${flowInput("Document name", isResume ? "resume.title" : "letter.title", isResume ? state.resume.title : state.letter.title)}
      <button class="download-button" data-action="close-modal">Save name</button>
    </div>`;
  }
  if (kind === "share") {
    return `<div class="modal-stack">
      <p class="muted-copy">Design settings only. No personal details. Opens in this local builder.</p>
      <input class="flow-input" aria-label="Design link" readonly value="${escapeAttr(designLink())}">
      <button class="outline-small" data-action="copy-share-link">Copy link</button>
    </div>`;
  }
  if (kind === "tracker") {
    return `<div class="modal-stack">
      <p class="muted-copy">Track the application linked to this CV and cover letter.</p>
      ${flowInput("Company", "tracker.company", state.tracker?.company || "")}
      ${flowInput("Role", "tracker.role", state.tracker?.role || "")}
      ${flowInput("Status", "tracker.status", state.tracker?.status || "Draft")}
      <button class="download-button" data-action="save-tracker">Save tracker</button>
    </div>`;
  }
  if (kind === "feedback") {
    return `<label class="flow-label"><span>Message</span><textarea class="flow-textarea" data-feedback placeholder="Tell us what should be improved"></textarea></label><button class="download-button" data-action="save-feedback">Download feedback</button>`;
  }
  if (kind === "design-ideas") {
    return `<div class="template-grid"><button data-template-preset="classic"><span></span><strong>Classic black</strong><small>A4, centered header</small></button><button data-template-preset="editorial"><span></span><strong>Soft editorial</strong><small>Blue accent</small></button><button data-template-preset="compact"><span></span><strong>Modern compact</strong><small>Sans font, tighter spacing</small></button></div>`;
  }
  if (kind === "custom-color") {
    return `<label class="flow-label"><span>Accent color</span><input class="flow-input color-input" type="color" value="${escapeAttr(state.settings.accent)}" data-field="settings.accent"></label>`;
  }
  if (kind === "background-image") {
    return `<label class="outline-small">${uiIcon('upload')}Upload background<input class="visually-hidden" type="file" accept="image/png,image/jpeg,image/webp" data-background-input></label><div class="template-grid background-grid">
      <button data-background-pattern="paper"><span></span><strong>Clean paper</strong><small>White background</small></button>
      <button data-background-pattern="lines"><span></span><strong>Fine lines</strong><small>Subtle structured background</small></button>
      <button data-background-pattern="grid"><span></span><strong>Soft grid</strong><small>Light geometric pattern</small></button>
      <button data-background-pattern="wash"><span></span><strong>Accent wash</strong><small>Very light color tint</small></button>
    </div>`;
  }
  return `<p class="muted-copy">This control is active in the local clone. It changes local state and keeps the preview responsive.</p><button class="outline-small" data-action="close-modal">Done</button>`;
}

function bindEvents() {
  document.querySelectorAll('[data-language-version]').forEach(el=>el.addEventListener('click',()=>switchLanguage(el.dataset.languageVersion)));
  document.querySelector('[data-document-status]')?.addEventListener('change',event=>{currentDocument().status=event.target.value;currentDocument().updatedAt=new Date().toISOString();saveLibrary();});
  document.querySelectorAll('[data-library-edit],[data-library-copy]').forEach(el=>el.addEventListener('click',()=>{
    storeDocument();activeIds[activeKind]=el.dataset.libraryEdit || el.dataset.libraryCopy;loadDocument(activeKind);
    if(el.dataset.libraryCopy) createDocument(true); else {state.ui.modal='filename';render();}
  }));
  document.querySelectorAll('[data-restore-checkpoint]').forEach(el=>el.addEventListener('click',()=>{
    storeDocument();const doc=currentDocument();restoreCheckpoint(doc,el.dataset.restoreCheckpoint);
    state[activeKind]=structuredClone(doc.content);state.settings=structuredClone(doc.settings);state.ui.modal=null;render();showToast('Checkpoint restored. A recovery checkpoint was saved first.');
  }));
  document.querySelector('[data-ai-form]')?.addEventListener('submit',event=>{event.preventDefault();sendAssistant();});
  document.querySelector('[data-ai-draft]')?.addEventListener('input',event=>{setAssistantDraft(event.target.value);});
  document.querySelector('[data-ai-job]')?.addEventListener('input',event=>{currentDocument().jobPosting=event.target.value;saveLibrary();});
  document.querySelector('[data-ai-reference]')?.addEventListener('change',event=>{assistantSession().referenceId=event.target.value;assistantSession().consent=false;render();});
  document.querySelector('[data-ai-consent]')?.addEventListener('change',event=>{assistantSession().consent=event.target.checked;rememberConsent(event.target.checked);});
  document.querySelector('[data-ai-key]')?.addEventListener('input',event=>{
    aiKey=event.target.value.trim();
    const detected=providerForKey(aiKey);
    if(detected && detected!==aiConfig.provider && aiConfig.provider!=='custom') {
      const saved=readProvider(localStorage,detected);
      aiConfig={provider:detected,baseUrl:saved.baseUrl,model:saved.model};
      for(const session of aiSessions.values()) {session.consent=readConsent();session.connectionResult=null;}
      rememberProvider();
      try {localStorage.setItem(AI_CONFIG_KEY,JSON.stringify(aiConfig));} catch {}
      render();document.querySelector('[data-ai-key]')?.focus();return;
    }
    assistantSession().connectionResult=null;
    rememberProvider();
    const status=document.querySelector('[data-key-storage-status]');
    if(status) status.textContent=keyStorageError || (aiKey?'Saved on this device. Your key is excluded from document backups.':'No key saved for this provider.');
  });
  document.querySelector('[data-ai-connection]')?.addEventListener('toggle',event=>{assistantSession().connectionOpen=event.target.open;});
  document.querySelectorAll('[data-ai-config]').forEach(el=>el.addEventListener('change',()=>{
    const key=el.dataset.aiConfig;
    if(key==='provider') {rememberProvider();const saved=readProvider(localStorage,el.value);aiKey=saved.apiKey;aiConfig={provider:saved.provider,baseUrl:saved.baseUrl,model:saved.model};}
    else aiConfig[key]=el.value.trim();
    for(const session of aiSessions.values()) {session.consent=readConsent();session.connectionResult=null;}
    rememberProvider();
    try {localStorage.setItem(AI_CONFIG_KEY,JSON.stringify(aiConfig));} catch {}
    render();
  }));
  document.querySelectorAll('[data-ai-prompt]').forEach(el=>el.addEventListener('click',()=>{
    const kind=el.dataset.aiPrompt;
    if(kind==='translate' && !currentDocument().needsTranslation) {switchLanguage(currentDocument().language==='fr'?'en':'fr');return;}
    setAssistantDraft(kind==='translate'?translationPrompt(currentDocument().language):kind==='tailor'?`Tailor this ${activeKind==='resume'?'CV':'cover letter'} to the pasted job posting. Improve all relevant content and ordering, keep it concise, and preserve factual accuracy. Explain any missing qualifications instead of inventing them.`:'Review this document for clarity, factual consistency, spelling, relevance and layout. Suggest improvements and flag missing information.');
    render();document.querySelector('[data-ai-draft]')?.focus();
  }));
  document.querySelectorAll('[data-assistant-action]').forEach(el=>el.addEventListener('click',()=>{
    const action=el.dataset.assistantAction, session=assistantSession();
    if(action==='test-connection') {testAssistantConnection();return;}
    if(action==='apply' || action==='apply-copy') {applyAssistant(action==='apply-copy');return;}
    if(action==='cancel') {session.controller?.abort();return;}
    if(action==='discard') {session.proposal=null;delete currentDocument().pendingProposal;}
    if(action==='forget-key') {aiKey='';rememberProvider();rememberConsent(false);session.consent=false;session.connectionResult=null;}
    if(action==='translate') {setAssistantDraft(translationPrompt(currentDocument().language));navigate(activeKind==='resume'?'resume/ai':'cover-letter/ai');}
    if(action==='translation-done') currentDocument().needsTranslation=false;
    if(action==='checkpoint') {storeDocument();checkpoint(currentDocument(),document.querySelector('[data-checkpoint-name]').value.trim().slice(0,120)||'Saved checkpoint');}
    render();
  }));
  document.querySelectorAll('.section-grip,.entry-grip,.drag-handle').forEach(handle=>{
    handle.addEventListener('pointerdown',event=>{
      const selector = handle.closest('[data-layout-drag]') ? '[data-layout-drag]' : handle.closest('[data-entry-drag]') ? '[data-entry-drag]' : handle.closest('[data-resume-detail-drag]') ? '[data-resume-detail-drag]' : '[data-letter-detail-drag]';
      const row = handle.closest(selector);
      if (!row) return;
      event.preventDefault();
      handle.setPointerCapture(event.pointerId);
      row.classList.add('dragging');
      let target = row;
      const move = e=>{
        const hit = document.elementFromPoint(e.clientX,e.clientY)?.closest(selector);
        if (hit) { target.classList.remove('drop-target'); target = hit; target.classList.add('drop-target'); }
        if (e.clientY < 100) window.scrollBy(0,-12);
        else if (e.clientY > innerHeight-40) window.scrollBy(0,12);
      };
      const finish = e=>{
        handle.removeEventListener('pointermove',move);
        handle.removeEventListener('pointerup',finish);
        handle.removeEventListener('pointercancel',finish);
        row.classList.remove('dragging'); target.classList.remove('drop-target');
        if (e.type === 'pointercancel' || target === row) return;
        if (row.dataset.layoutDrag) moveSectionTo(row.dataset.layoutDrag,target.dataset.layoutDrag);
        else if (row.dataset.entryDrag === target.dataset.entryDrag && row.dataset.entryDrag) moveEntryTo(row.dataset.entryDrag,+row.dataset.index,+target.dataset.index);
        else if (row.dataset.letterDetailDrag) moveLetterDetailTo(row.dataset.letterDetailDrag,target.dataset.letterDetailDrag);
        else if (row.dataset.resumeDetailDrag) {
          const order = state.resume.detailOrder, from = order.indexOf(row.dataset.resumeDetailDrag), to = order.indexOf(target.dataset.resumeDetailDrag);
          if (from >= 0 && to >= 0) order.splice(to,0,order.splice(from,1)[0]);
        }
        render();
      };
      handle.addEventListener('pointermove',move);
      handle.addEventListener('pointerup',finish);
      handle.addEventListener('pointercancel',finish);
    });
  });
  document.querySelectorAll('[data-resume-detail-drag]').forEach(el=>{
    el.addEventListener('dragstart',event=>event.dataTransfer.setData('text/plain',`resume-detail|${el.dataset.resumeDetailDrag}`));
    el.addEventListener('dragover',event=>event.preventDefault());
    el.addEventListener('drop',event=>{
      event.preventDefault();
      const [kind,key] = event.dataTransfer.getData('text/plain').split('|');
      if (kind !== 'resume-detail') return;
      const order = state.resume.detailOrder;
      const from = order.indexOf(key), to = order.indexOf(el.dataset.resumeDetailDrag);
      if (from >= 0 && to >= 0) { order.splice(to,0,order.splice(from,1)[0]); render(); }
    });
  });
  document.querySelectorAll('[data-secure-backup]').forEach(button => {
    button.addEventListener('click', () => runSecureBackup(button.dataset.secureBackup));
  });
  document.querySelector('[data-github-form]')?.addEventListener('submit',submitGithubConnection);
  document.querySelectorAll('[data-github-connect]').forEach(button => {
    button.addEventListener('click', () => button.dataset.githubConnect === 'sync' ? githubSync?.now() : disconnectGithub());
  });
  document.querySelector('[data-secure-backup-file]')?.addEventListener('change', event => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) runSecureBackup('file',file);
  });
  document.querySelector('[data-backup-input]')?.addEventListener('change',async event=>{
    const file = event.target.files?.[0];
    if (!file) return;
    const replacePdfDrafts = document.querySelector('[data-replace-pdf-drafts]')?.checked;
    try {
      if (file.size > backupLimit) throw new Error('Backup is too large.');
      restoreDocumentBackup(await file.text(),replacePdfDrafts);
    } catch (error) { showToast(error.message || 'Could not import backup.'); }
    finally { event.target.value = ''; }
  });
  document.querySelectorAll('[data-entry-visible]').forEach(el=>el.addEventListener('click',()=>{
    const entry = getSectionEntries(el.dataset.entryVisible)[Number(el.dataset.index)];
    entry.visible = entry.visible === false; render();
  }));
  document.querySelectorAll('[data-advanced]').forEach(el=>el.addEventListener('toggle',()=>{
    state.ui.advanced ||= {};
    state.ui.advanced[el.dataset.advanced] = el.open;
  }));
  document.querySelector('[data-document-select]')?.addEventListener('change',event=>{
    storeDocument(); activeIds[activeKind] = event.target.value; loadDocument(activeKind); render();
  });
  document.querySelectorAll('[data-document-open]').forEach(el=>el.addEventListener('click',()=>{
    storeDocument(); activeIds[activeKind] = el.dataset.documentOpen; loadDocument(activeKind); navigate(activeKind === 'resume' ? 'resume/content' : 'cover-letter/write');
  }));
  document.querySelectorAll('[data-entry-edit]').forEach(el=>el.addEventListener('click',()=>{
    state.ui.editingEntry = {key:el.dataset.entryEdit,index:Number(el.dataset.index)}; render(); window.scrollTo(0,0);
  }));
  document.querySelectorAll('[data-section-heading]').forEach(el=>el.addEventListener('click',()=>{
    state.ui.headingKey = el.dataset.sectionHeading; state.ui.modal = 'section-heading'; render();
  }));
  document.querySelectorAll('[data-add-resume-detail]').forEach(el=>el.addEventListener('click',()=>{
    state.resume.extraDetails ||= {}; state.resume.extraDetails[el.dataset.addResumeDetail] = ''; render();
  }));
  document.querySelectorAll('[data-remove-detail]').forEach(el=>el.addEventListener('click',()=>{ delete state.resume.extraDetails[el.dataset.removeDetail]; render(); }));
  document.querySelectorAll('[data-rich-field]').forEach(el=>{
    el.addEventListener('input',()=>{ setDeep(state,el.dataset.richField,richHtml(el.innerHTML)); refreshPreview(); });
    el.addEventListener('paste',event=>{
      event.preventDefault(); document.execCommand('insertText',false,event.clipboardData.getData('text/plain'));
    });
  });
  document.querySelectorAll('[data-format]').forEach(el=>el.addEventListener('mousedown',event=>event.preventDefault()));
  document.querySelectorAll("[data-route]").forEach((el) => el.addEventListener("click", () => navigate(el.dataset.route)));
  document.querySelectorAll("[data-field]").forEach((el) => {
    const updateField = () => {
      setDeep(state, el.dataset.field, el.type === 'number' ? Number(el.value) : el.value);
      refreshPreview();
      if (el.tagName === "SELECT") render();
    };
    el.addEventListener("input", updateField);
    if (el.tagName === "SELECT" || el.type === "color") el.addEventListener("change", updateField);
  });
  document.querySelectorAll("[data-checkbox]").forEach((el) => el.addEventListener("change", () => {
    setDeep(state, el.dataset.checkbox, el.checked);
    render();
  }));
  document.querySelectorAll("[data-choice]").forEach((el) => el.addEventListener("click", (event) => {
    event.preventDefault();
    setDeep(state, el.dataset.choice, parseValue(el.dataset.value));
    render();
  }));
  document.querySelectorAll("[data-color]").forEach((el) => el.addEventListener("click", () => {
    state.settings.accent = el.dataset.color;
    render();
  }));
  document.querySelectorAll("[data-section-toggle]").forEach((el) => el.addEventListener("click", () => {
    toggleSet(state.ui.expanded, el.dataset.sectionToggle);
    state.ui.addContentOpen = false;
    render();
  }));
  document.querySelectorAll("[data-add-section]").forEach((el) => el.addEventListener("click", () => {
    addSection(el.dataset.addSection);
    state.ui.addContentOpen = false;
    state.ui.modal = null;
    render();
  }));
  document.querySelectorAll("[data-entry-add]").forEach((el) => el.addEventListener("click", () => {
    getSectionEntries(el.dataset.entryAdd).push(defaultEntry(el.dataset.entryAdd));
    state.ui.editingEntry = {key:el.dataset.entryAdd,index:getSectionEntries(el.dataset.entryAdd).length-1};
    render();
  }));
  document.querySelectorAll("[data-entry-delete]").forEach((el) => el.addEventListener("click", () => {
    const entries = getSectionEntries(el.dataset.entryDelete);
    entries.splice(Number(el.dataset.index), 1);
    state.ui.editingEntry = null;
    render();
  }));
  document.querySelectorAll("[data-entry-duplicate]").forEach((el) => el.addEventListener("click", () => {
    const entries = getSectionEntries(el.dataset.entryDuplicate);
    const index = Number(el.dataset.index);
    entries.splice(index + 1, 0, structuredClone(entries[index]));
    render();
  }));
  document.querySelectorAll("[data-entry-move]").forEach((el) => el.addEventListener("click", () => {
    const entries = getSectionEntries(el.dataset.entryMove);
    const index = Number(el.dataset.index);
    const next = index + Number(el.dataset.dir);
    if (next < 0 || next >= entries.length) return;
    [entries[index], entries[next]] = [entries[next], entries[index]];
    render();
  }));
  document.querySelectorAll("[data-entry-drag]").forEach((el) => {
    el.addEventListener("dragstart", (event) => {
      event.dataTransfer?.setData("text/plain", `entry|${el.dataset.entryDrag}|${el.dataset.index}`);
      event.dataTransfer?.setDragImage?.(el, 20, 20);
      el.classList.add("dragging");
    });
    el.addEventListener("dragend", () => el.classList.remove("dragging"));
    el.addEventListener("dragover", (event) => {
      event.preventDefault();
      el.classList.add("drop-target");
    });
    el.addEventListener("dragleave", () => el.classList.remove("drop-target"));
    el.addEventListener("drop", (event) => {
      event.preventDefault();
      el.classList.remove("drop-target");
      const [kind, sectionKey, fromIndex] = String(event.dataTransfer?.getData("text/plain") || "").split("|");
      if (kind !== "entry" || sectionKey !== el.dataset.entryDrag) return;
      moveEntryTo(sectionKey, Number(fromIndex), Number(el.dataset.index));
      render();
    });
  });
  document.querySelectorAll("[data-slider]").forEach((el) => el.addEventListener("click", () => {
    const key = el.dataset.slider;
    const delta = Number(el.dataset.step);
    state.settings[key] = Number((state.settings[key] + delta).toFixed(2));
    state.settings[key] = clampSetting(key, state.settings[key]);
    render();
  }));
  document.querySelectorAll("[data-slider-range]").forEach((el) => {
    const updateSlider = () => {
      const key = el.dataset.sliderRange;
      state.settings[key] = clampSetting(key, Number(el.value));
      el.value = state.settings[key];
      const min = Number(el.min);
      const max = Number(el.max);
      const pct = ((state.settings[key] - min) / (max - min)) * 100;
      el.closest(".slider-track")?.style.setProperty("--slider-pct", `${Math.max(0, Math.min(100, pct))}%`);
      const label = el.closest(".slider-row")?.querySelector("b");
      if (label) label.textContent = formatSliderValue(key, state.settings[key], key === "marginX" || key === "marginY" ? "mm" : "");
      refreshPreview();
    };
    el.addEventListener("input", updateSlider);
    el.addEventListener("change", render);
  });
  document.querySelectorAll("[data-layout-drag]").forEach((el) => {
    el.addEventListener("dragstart", (event) => {
      event.dataTransfer?.setData("text/plain", `section|${el.dataset.layoutDrag}`);
      event.dataTransfer?.setDragImage?.(el, 20, 14);
      el.classList.add("dragging");
    });
    el.addEventListener("dragend", () => el.classList.remove("dragging"));
    el.addEventListener("dragover", (event) => {
      event.preventDefault();
      el.classList.add("drop-target");
    });
    el.addEventListener("dragleave", () => el.classList.remove("drop-target"));
    el.addEventListener("drop", (event) => {
      event.preventDefault();
      el.classList.remove("drop-target");
      const [kind, fromKey] = String(event.dataTransfer?.getData("text/plain") || "").split("|");
      if (kind !== "section" || !fromKey) return;
      moveSectionTo(fromKey, el.dataset.layoutDrop);
      render();
    });
  });
  document.querySelectorAll("[data-letter-detail-drag]").forEach((el) => {
    el.addEventListener("dragstart", (event) => {
      event.dataTransfer?.setData("text/plain", `letter-detail|${el.dataset.letterDetailDrag}`);
      el.classList.add("dragging");
    });
    el.addEventListener("dragend", () => el.classList.remove("dragging"));
    el.addEventListener("dragover", (event) => {
      event.preventDefault();
      el.classList.add("drop-target");
    });
    el.addEventListener("dragleave", () => el.classList.remove("drop-target"));
    el.addEventListener("drop", (event) => {
      event.preventDefault();
      el.classList.remove("drop-target");
      const [kind, fromKey] = String(event.dataTransfer?.getData("text/plain") || "").split("|");
      if (kind !== "letter-detail" || !fromKey) return;
      moveLetterDetailTo(fromKey, el.dataset.letterDetailDrop);
      render();
    });
  });
  document.querySelectorAll("[data-section-visible]").forEach((el) => el.addEventListener("click", (event) => {
    event.stopPropagation();
    setSectionVisible(el.dataset.sectionVisible, !isSectionVisible(el.dataset.sectionVisible));
    render();
  }));
  document.querySelectorAll("[data-section-delete]").forEach((el) => el.addEventListener("click", (event) => {
    event.stopPropagation();
    deleteSection(el.dataset.sectionDelete);
    render();
  }));
  document.querySelectorAll("[data-section-move]").forEach((el) => el.addEventListener("click", (event) => {
    event.stopPropagation();
    moveSection(el.dataset.sectionMove, Number(el.dataset.dir));
    render();
  }));
  document.querySelectorAll("[data-custom-nav]").forEach((el) => el.addEventListener("click", () => {
    state.ui.customizeNav = el.dataset.customNav;
    document.querySelector(`#custom-${CSS.escape(el.dataset.customNav)}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
    document.querySelectorAll(".customize-nav button").forEach((btn) => btn.classList.toggle("active", btn === el));
  }));
  document.querySelectorAll("[data-format]").forEach((el) => el.addEventListener("click", () => handleFormat(el.dataset.format)));
  document.querySelectorAll("[data-modal]").forEach((el) => el.addEventListener("click", (event) => {
    event.stopPropagation();
    state.ui.modal = el.dataset.modal;
    render();
  }));
  document.querySelectorAll("[data-modal-card]").forEach((el) => el.addEventListener("click", (event) => event.stopPropagation()));
  document.querySelectorAll("[data-action]").forEach((el) => el.addEventListener("click", (event) => handleAction(el.dataset.action, event)));
  document.querySelectorAll("[data-add-letter-detail]").forEach((el) => el.addEventListener("click", () => {
    state.letter.extraDetails[el.dataset.addLetterDetail] = "";
    render();
  }));
  document.querySelectorAll("[data-template-preset]").forEach((el) => el.addEventListener("click", () => {
    applyTemplatePreset(el.dataset.templatePreset);
    state.ui.modal = null;
    render();
  }));
  document.querySelectorAll("[data-template-font]").forEach((el) => el.addEventListener("click", () => {
    state.settings.bodyFont = el.dataset.templateFont;
    state.settings.accent = el.dataset.templateColor;
    state.ui.modal = null;
    render();
  }));
  document.querySelectorAll("[data-background-pattern]").forEach((el) => el.addEventListener("click", () => {
    state.settings.colorMode = "image";
    state.settings.backgroundPattern = el.dataset.backgroundPattern;
    state.ui.modal = null;
    render();
  }));
  document.querySelectorAll("[data-photo-input]").forEach((el) => el.addEventListener("change", () => handlePhotoUpload(el)));
  document.querySelectorAll('[data-signature-input],[data-background-input]').forEach(el=>el.addEventListener('change',()=>{
    const file = el.files?.[0];
    if (!file || !['image/png','image/jpeg','image/webp'].includes(file.type) || file.size > 5*1024*1024) { showToast('Choose a PNG, JPEG, or WebP smaller than 5 MB.'); return; }
    const reader = new FileReader(); reader.onload = ()=>{
      if (el.hasAttribute('data-signature-input')) { state.letter.signatureImage = reader.result; state.letter.showSignature = true; }
      else { state.settings.backgroundImage = reader.result; state.settings.colorMode = 'image'; }
      state.ui.modal = null; render();
    }; reader.readAsDataURL(file);
  }));
  document.querySelector('.photo-modal-preview.has-photo')?.addEventListener('pointerdown',event=>{
    event.preventDefault(); const el = event.currentTarget; el.setPointerCapture(event.pointerId);
    const start = {x:event.clientX,y:event.clientY,photoX:state.photo.x,photoY:state.photo.y};
    const move = e=>{
      state.photo.x = Math.max(0,Math.min(100,start.photoX-(e.clientX-start.x)*100/el.clientWidth));
      state.photo.y = Math.max(0,Math.min(100,start.photoY-(e.clientY-start.y)*100/el.clientHeight));
      updatePhotoPreview();
    };
    el.addEventListener('pointermove',move);
    el.addEventListener('pointerup',()=>el.removeEventListener('pointermove',move),{once:true});
  });
  document.querySelectorAll("[data-photo-range]").forEach((el) => el.addEventListener("input", () => {
    state.photo[el.dataset.photoRange] = Number(el.value);
    updatePhotoPreview();
  }));
  document.querySelectorAll("[data-photo-choice]").forEach((el) => el.addEventListener("click", (event) => {
    event.preventDefault();
    state.photo[el.dataset.photoChoice] = el.dataset.value;
    render();
  }));
}

function updatePhotoPreview() {
  document.querySelectorAll('.photo-modal-preview,.photo-ghost').forEach(el=>el.setAttribute('style',photoVars()));
  document.querySelectorAll('[data-photo-range]').forEach(el=>{
    el.value = state.photo[el.dataset.photoRange];
    el.closest('label').querySelector('b').textContent = formatPhotoValue(el.dataset.photoRange,Number(el.value),'');
  });
  refreshPreview();
}

function handleAction(action, event) {
  if (action === 'undo' || action === 'redo') { undoRedo(action === 'undo' ? -1 : 1); return; }
  if (action === 'preview') { state.ui.preview = !state.ui.preview; render(); return; }
  if (action === 'editor-done') { state.ui.personalOpen = false; state.ui.editingEntry = null; render(); return; }
  if (action === 'edit-section-design') { state.ui.advanced ||= {}; state.ui.advanced.sections = true; state.ui.advanced[`section-${state.ui.editingEntry.key}`] = true; state.ui.customizeNav = 'sections'; state.ui.scrollTarget = 'custom-sections'; navigate('resume/customize'); return; }
  if (action === 'new-document' || action === 'duplicate-document') { createDocument(action === 'duplicate-document'); return; }
  if (action === "download") {
    downloadPdf();
    return;
  }
  if (action === "toggle-personal") {
    if (event.target.closest("input, textarea, button, select")) return;
    state.ui.personalOpen = !state.ui.personalOpen;
    render();
  }
  if (action === "toggle-add-content") {
    state.ui.modal = 'add-content';
    render();
  }
  if (action === "show-more-details") {
    state.ui.showMoreDetails = !state.ui.showMoreDetails;
    render();
  }
  if (action === "toggle-sync") {
    state.ui.syncLetter = !state.ui.syncLetter;
    if (state.ui.syncLetter) {
      state.letter.email = state.resume.email;
      state.letter.phone = state.resume.phone;
      state.letter.location = state.resume.location;
    }
    render();
  }
  if (action === "delete-signature") {
    state.letter.showSignature = false;
    state.ui.modal = null;
    render();
  }
  if (action === "restore-signature") {
    state.letter.showSignature = true;
    state.ui.modal = null;
    render();
  }
  if (action === "toggle-photo") {
    state.settings.showPhoto = !state.settings.showPhoto;
    state.ui.modal = null;
    render();
  }
  if (action === "remove-photo") {
    state.photo = structuredClone(defaultPhoto);
    state.settings.showPhoto = false;
    state.ui.modal = null;
    render();
  }
  if (action === "reset-photo-frame") {
    state.photo.zoom = defaultPhoto.zoom;
    state.photo.x = defaultPhoto.x;
    state.photo.y = defaultPhoto.y;
    state.photo.shape = defaultPhoto.shape;
    state.photo.docSize = defaultPhoto.docSize;
    state.photo.rotate = 0;
    state.photo.border = 0;
    state.photo.grayscale = false;
    render();
  }
  if (action === "close-modal") {
    state.ui.modal = null;
    render();
  }
  if (action === "advanced") {
    state.ui.modal = "advanced";
    render();
  }
  if (action === "add-page-break") {
    state.resume.customSections.push({
      id: `page-break-${Date.now()}`,
      title: "Page break",
      visible: true,
      pageBreak: true,
      entries: [],
    });
    render();
  }
  if (action === "rename-doc") {
    state.ui.modal = "filename";
    render();
  }
  if (action === "duplicate-doc") {
    createDocument(true);
  }
  if (action === "copy-share-link") {
    navigator.clipboard.writeText(designLink()).then(()=>showToast('Design link copied.'),()=>showToast('Clipboard unavailable. Select the link to copy it.'));
  }
  if (action === 'backup') {
    exportBackup();
  }
  if (action === 'save-feedback') {
    const message = document.querySelector('[data-feedback]').value.trim();
    if (!message) return;
    saveBlob(new Blob([message],{type:'text/plain'}),'builder-feedback.txt');
    state.ui.modal = null; showToast('Feedback downloaded. Nothing was sent.');
  }
  if (action === "save-tracker") {
    state.ui.modal = null;
    showToast("Tracker saved locally.");
  }
  if (action === "reset-doc") {
    state[activeKind] = structuredClone(activeKind === 'resume' ? resumeSeed : letterSeed);
    state.settings = documentDefaults(activeKind);
    state.photo = structuredClone(defaultPhoto);
    state.ui.modal = null;
    render();
  }
  if (action.startsWith('ai-')) {setAssistantDraft('Improve the profile for this application while preserving factual accuracy.');navigate(activeKind==='resume'?'resume/ai':'cover-letter/ai');}
}

function designLink() {
  const settings = {...state.settings,backgroundImage:'',showPhoto:false};
  return `${location.origin}${location.pathname}#${activeKind === 'resume' ? 'resume' : 'cover-letter'}/customize?design=${encodeURIComponent(btoa(unescape(encodeURIComponent(JSON.stringify(settings)))))}`;
}

function restoreDocumentBackup(source, replacePdfDrafts = false) {
  const backup = JSON.parse(source,(key,value)=>{
    if (['__proto__','constructor','prototype'].includes(key)) throw new Error('Invalid backup.');
    return value;
  });
  const imported = importLibrary(backup);
  storeDocument();
  const kind = imported.resume.length ? 'resume' : 'letter';
  const nextDocuments = {resume:[...documents.resume],letter:[...documents.letter]};
  for (const type of ['resume','letter']) {
    for (const doc of imported[type]) {
      const pdf = doc.pdfReference?.pdf;
      const index = replacePdfDrafts && typeof pdf === 'string' && pdf
        ? nextDocuments[type].findIndex(existing => existing.status === 'draft' && existing.language === doc.language && existing.pdfReference?.pdf === pdf)
        : -1;
      if (index < 0) nextDocuments[type].push(doc);
      else {
        const existing = nextDocuments[type][index];
        doc.id = existing.id;
        doc.groupId = existing.groupId;
        nextDocuments[type][index] = doc;
      }
    }
  }
  const nextIds = {...activeIds,[kind]:imported[kind][0].id};
  try {localStorage.setItem(STORAGE_KEY,packLibrary({documents:nextDocuments,activeIds:nextIds,tracker:state.tracker}));}
  catch {throw new Error('This browser does not have enough storage to import the backup.');}
  documents = nextDocuments;
  activeIds = nextIds;
  loadDocument(kind);
  state.ui.modal = null;
  navigate(kind === 'resume' ? 'resume/content' : 'cover-letter/write');
  render();
  showToast(`${imported.resume.length + imported.letter.length} documents imported. Your first imported document is open.`);
}

function submitGithubConnection(event) {
  event.preventDefault();
  const field = name => event.target.querySelector(`[data-connect-${name}]`)?.value.trim();
  const passphrase = field('passphrase') || githubConnection?.passphrase || '';
  const next = githubConnection ? {...githubConnection,passphrase} : {repository:field('repo'),token:field('token'),passphrase};
  const error = !/^[\w-]+\/[\w.-]+$/.test(next.repository) || /\/\.{1,2}$/.test(next.repository) ? 'Enter the private repository as owner/repository.'
    : !next.token.startsWith('github_pat_') ? 'Enter a fine-grained token. It starts with github_pat_.'
    : passphrase && passphrase.length < 16 ? 'Use a passphrase of at least 16 characters.' : '';
  if (error) { const box = document.querySelector('[data-connect-error]'); box.textContent = error; box.hidden = false; return; }
  try { saveConnection(localStorage,next); } catch { showToast('This browser does not have enough storage.'); return; }
  githubConnection = next;
  connectGithub();
  render();
}
function disconnectGithub() {
  githubSync?.stop();
  githubSync = null;
  githubConnection = null;
  saveConnection(localStorage,null);
  render();
  showToast('Disconnected. Your CVs and AI keys are still on this device and on GitHub.');
}

let backupBusy = false;
async function runSecureBackup(action,file) {
  if (backupBusy) return;
  const status = document.querySelector('[data-backup-status]');
  const passphrase = document.querySelector('[data-backup-passphrase]').value;
  if (!passphrase) { status.textContent = 'Enter your backup passphrase.'; return; }
  backupBusy = true;
  status.textContent = 'Working…';
  try {
    if (action === 'file' || action === 'restore') {
      const source = file || await fetch('/api/backup',{cache:'no-store'});
      if (!file && !source.ok) throw new Error(await source.text());
      if (file?.size > backupLimit) throw new Error('This backup exceeds the 20 MB limit.');
      const restored = await decryptBackup(new Uint8Array(await source.arrayBuffer()),passphrase);
      status.textContent = restoreSecureBackup(restored);
      return;
    }

    const snapshot = await documentBackup();
    snapshot.providers = Object.keys(PROVIDERS).map(provider => readProvider(localStorage,provider)).filter(config => config.apiKey);
    const bytes = await encryptBackup(snapshot,passphrase);
    if (action === 'download') {
      saveBlob(new Blob([bytes],{type:'application/octet-stream'}),'cv-studio.cvbackup');
      status.textContent = 'Encrypted backup downloaded.';
      return;
    }

    const previous = await fetch('/api/backup',{cache:'no-store'});
    const headers = {'Content-Type':'application/octet-stream'};
    if (previous.ok) {
      await decryptBackup(new Uint8Array(await previous.arrayBuffer()),passphrase);
      headers['If-Match'] = previous.headers.get('ETag');
    } else if (previous.status === 404) {
      headers['If-None-Match'] = '*';
    } else {
      throw new Error(await previous.text());
    }
    const response = await fetch('/api/backup',{method:'PUT',headers,body:bytes});
    if (!response.ok) throw new Error(await response.text());
    status.textContent = 'Encrypted cloud backup saved.';
  } catch (error) {
    status.textContent = error.message || 'Could not complete the backup.';
  } finally {
    backupBusy = false;
  }
}

function restoreSecureBackup(snapshot) {
  const imported = importLibrary(snapshot);
  const providers = snapshot.providers || [];
  if (!Array.isArray(providers) || providers.some(config =>
    !Object.hasOwn(PROVIDERS,config?.provider) ||
    !['model','baseUrl','apiKey'].every(field => typeof config[field] === 'string'))) {
    throw new Error('Invalid provider settings in backup.');
  }
  storeDocument();
  const next = {resume:[...documents.resume,...imported.resume],letter:[...documents.letter,...imported.letter]};
  try {
    localStorage.setItem(STORAGE_KEY,packLibrary({documents:next,activeIds,tracker:state.tracker}));
  } catch {
    throw new Error('There isn’t enough space in this browser. Your backup is still available.');
  }
  documents = next;
  let count = 0;
  for (const config of providers) {
    if (readProvider(localStorage,config.provider).apiKey) continue;
    try { saveProvider(localStorage,config,config.apiKey); count++; }
    catch { return 'Documents restored. Browser storage is full, so some keys could not be restored.'; }
  }
  const current = readProvider(localStorage,aiConfig.provider);
  if (!aiKey && current.apiKey) {
    aiKey = current.apiKey;
    aiConfig = {provider:current.provider,model:current.model,baseUrl:current.baseUrl};
  }
  return `${imported.resume.length + imported.letter.length} documents and ${count} API keys restored. Close this window to see the documents.`;
}

async function documentBackup() {
  persistDocument();
  const copy=structuredClone(documents);
    const letters=copy.letter.filter(doc=>doc.content.showSignature && !doc.content.signatureImage);
    if(letters.length && ASSETS.signature) {
      const response=await fetch(ASSETS.signature);
      if(!response.ok) throw new Error('The signature could not be included in the backup.');
      const image=await response.blob();
      const dataUrl=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(image);});
      for(const doc of letters) doc.content.signatureImage=dataUrl;
    }
  return {version:5,documents:copy,activeIds,tracker:state.tracker};
}

async function exportBackup() {
  try {
    const backup = await documentBackup();
    saveBlob(new Blob([JSON.stringify(backup,null,2)],{type:'application/json'}),'cv-builder-backup.json');
    showToast('Backup downloaded. API keys are not included.');
  } catch(error) {showToast(error.message || 'Could not export backup.');}
}

function handlePhotoUpload(input) {
  const file = input.files?.[0];
  if (!file) return;
  if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) { showToast('Choose a PNG, JPEG, WebP, or GIF image.'); return; }
  if (file.size > 5 * 1024 * 1024) { showToast('Choose a photo smaller than 5 MB.'); return; }
  const reader = new FileReader();
  reader.addEventListener("load", () => {
    state.photo = {
      ...state.photo,
      dataUrl: String(reader.result || ""),
      name: file.name,
    };
    state.settings.showPhoto = true;
    state.ui.modal = 'photo';
    render();
  });
  reader.readAsDataURL(file);
}

function handleFormat(kind) {
  const selection = window.getSelection();
  const editor = selection?.anchorNode?.parentElement?.closest('[data-rich-field]') || document.querySelector('[data-rich-field]');
  if (!editor) return;
  editor.focus();
  if (kind === 'link') {
    state.ui.linkRange = selection.rangeCount ? selection.getRangeAt(0).cloneRange() : null;
    state.ui.linkEditor = editor;
    const dialog = document.createElement('dialog');
    dialog.className = 'link-dialog';
    dialog.innerHTML = '<form method="dialog"><h3>Insert link</h3><label>URL<input type="url" required placeholder="https://" name="url"></label><div><button value="cancel">Cancel</button><button value="save">Save</button></div></form>';
    document.body.append(dialog);
    dialog.addEventListener('close',()=>{
      const url = dialog.querySelector('input').value;
      if (dialog.returnValue === 'save' && /^https?:\/\//i.test(url)) {
        editor.focus(); selection.removeAllRanges(); if (state.ui.linkRange) selection.addRange(state.ui.linkRange);
        document.execCommand('createLink',false,url);
        setDeep(state,editor.dataset.richField,richHtml(editor.innerHTML)); refreshPreview();
      }
      dialog.remove();
    },{once:true});
    dialog.showModal(); return;
  }
  const command = {list:'insertUnorderedList',left:'justifyLeft',center:'justifyCenter',right:'justifyRight',justify:'justifyFull'}[kind] || kind;
  document.execCommand(command,false,null);
  setDeep(state,editor.dataset.richField,richHtml(editor.innerHTML)); refreshPreview();
  updateToolbar();
}

function updateToolbar() {
  const selection = window.getSelection();
  const editor = selection?.anchorNode?.parentElement?.closest('[data-rich-field]');
  if (!editor) return;
  const commands = {list:'insertUnorderedList',left:'justifyLeft',center:'justifyCenter',right:'justifyRight',justify:'justifyFull'};
  editor.previousElementSibling?.querySelectorAll('[data-format]').forEach(button=>{
    const active = button.dataset.format === 'link' ? !!selection.anchorNode.parentElement.closest('a') : document.queryCommandState(commands[button.dataset.format] || button.dataset.format);
    button.classList.toggle('active',active); button.setAttribute('aria-pressed',String(active));
  });
}
document.addEventListener('selectionchange',updateToolbar);

function refreshPreview(save = true) {
  if (save) persistDocument();
  const wrap = document.querySelector(".flow-preview-wrap");
  if (wrap) {
    wrap.innerHTML = renderPaper(getContext().isResume);
    queuePagination();
  }
}

function createDocument(duplicate) {
  storeDocument();
  const id = `${activeKind}-${crypto.randomUUID()}`;
  const content = duplicate ? structuredClone(state[activeKind]) : structuredClone(activeKind === 'resume' ? resumeSeed : letterSeed);
  content.title = duplicate ? `${content.title} Copy` : `${activeKind === 'resume' ? 'Resume' : 'Letter'} ${documents[activeKind].length+1}`;
  if (!duplicate && activeKind === 'resume') {
    Object.assign(content,{name:'',email:'',phone:'',location:'',website:'',linkedin:'',github:'',profile:'',extraDetails:{},sectionTitles:{}});
    for (const key of ['education','experiences','projects','volunteering','skills']) content[key] = [];
  }
  if (!duplicate && activeKind === 'letter') Object.assign(content,{heading:'',name:'',email:'',phone:'',location:'',subject:'',recipient:'',body:'',signature:'',showSignature:false});
  const pdfReference = duplicate ? currentPdfReference() : null;
  documents[activeKind].push(prepareDocument({id,content,language:currentDocument().language,status:'draft',needsTranslation:duplicate && Boolean(currentDocument().needsTranslation),settings:duplicate ? structuredClone(state.settings) : documentDefaults(activeKind),photo:duplicate ? structuredClone(state.photo) : structuredClone(defaultPhoto),...(pdfReference ? {pdfReference:structuredClone(pdfReference)} : {})}));
  activeIds[activeKind] = id; loadDocument(activeKind); state.ui.modal = null;
  navigate(activeKind === 'resume' ? 'resume/content' : 'cover-letter/write'); render();
}

async function downloadPdf() {
  const { isResume } = getContext();
  if (state.ui.exporting) return;
  state.ui.exporting = true;
  try {
    const title = isResume ? state.resume.title : state.letter.title;
    const filename = `${slugify(title)}.pdf`;
    const source = currentPdfReference();
    if (source) {
      const bytes = Uint8Array.from(atob(source.pdf),character=>character.charCodeAt(0));
      saveBlob(new Blob([bytes],{type:'application/pdf'}),filename);
      showToast('Original PDF downloaded.');
      return;
    }
    showToast("Preparing PDF...");
    await Promise.all([ensureFont(state.settings.bodyFont),ensureFont(state.settings.nameFont)]);
    if (document.fonts?.ready) await document.fonts.ready;
    refreshPreview(false);
    await nextFrame();
    await nextFrame();
    const stack = document.querySelector('.paper-stack');
    if (!stack) throw new Error('No document to export.');
    if(hosted || githubPages) {
      let printStyle=document.getElementById('print-page-format');
      if(!printStyle) {printStyle=document.createElement('style');printStyle.id='print-page-format';document.head.append(printStyle);}
      printStyle.textContent=`@media print { @page {size:${state.settings.pageFormat==='US Letter'?'215.9mm 279.4mm':'210mm 297mm'};margin:0;} }`;
      const originalTitle=document.title;
      document.title=title;
      window.print();
      document.title=originalTitle;
      showToast('Choose Save as PDF in the print dialog.');
      return;
    }
    const response = await fetch('/api/pdf',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({filename,format:state.settings.pageFormat,pages:stack.outerHTML,fonts:[...document.querySelectorAll('style[data-document-font]')].map(el=>el.textContent).join('\n')})});
    if (!response.ok) throw new Error(response.status === 501 || response.status === 404 ? 'Open the builder at http://127.0.0.1:4174 to download PDFs.' : await response.text());
    saveBlob(await response.blob(),filename);
    showToast("PDF downloaded.");
  } catch (error) {
    console.error(error);
    showToast(error.message || "PDF export failed. Please try again.");
  } finally { state.ui.exporting = false; }
}

function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob), anchor = document.createElement('a');
  anchor.href = url; anchor.download = filename; document.body.append(anchor); anchor.click(); anchor.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}

function collectPdfLinks(page, pdfWidth, pdfHeight) {
  const pageRect = page.getBoundingClientRect();
  if (!pageRect.width || !pageRect.height) return [];
  return [...page.querySelectorAll("a[data-pdf-link][href]")].flatMap((link) => {
    const href = link.getAttribute("href");
    if (!href) return [];
    return [...link.getClientRects()].map((rect) => ({
      url: href,
      x: ((rect.left - pageRect.left) / pageRect.width) * pdfWidth,
      y: ((rect.top - pageRect.top) / pageRect.height) * pdfHeight,
      w: (rect.width / pageRect.width) * pdfWidth,
      h: (rect.height / pageRect.height) * pdfHeight,
    })).filter((rect) => rect.w > 0.5 && rect.h > 0.5);
  });
}

function addPdfLinks(pdf, links) {
  for (const link of links) {
    pdf.link(link.x, link.y, link.w, link.h, { url: link.url });
  }
}

function savePdfBlob(pdf, filename) {
  const blob = pdf.output("blob");
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.rel = "noopener";
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function nextFrame() {
  return new Promise((resolve) => requestAnimationFrame(() => resolve()));
}

async function loadPdfLibraries() {
  if (!window.html2canvas) await loadScript("/public/vendor/html2canvas.min.js");
  if (!window.jspdf?.jsPDF) await loadScript("/public/vendor/jspdf.umd.min.js");
}

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${src}"]`);
    if (existing) {
      existing.addEventListener("load", resolve, { once: true });
      existing.addEventListener("error", reject, { once: true });
      if (existing.dataset.loaded === "true") resolve();
      return;
    }
    const script = document.createElement("script");
    script.src = src;
    script.async = true;
    script.onload = () => {
      script.dataset.loaded = "true";
      resolve();
    };
    script.onerror = () => reject(new Error(`Unable to load ${src}`));
    document.head.append(script);
  });
}

function slugify(value) {
  return String(value || "document")
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .toLowerCase() || "document";
}

function queuePagination() {
  if (typeof window === "undefined") return;
  const stack = document.querySelector(".paper-stack");
  if (!stack) return;
  delete stack.dataset.paginated;
  window.requestAnimationFrame(paginatePreview);
}

function paginatePreview() {
  const stack = document.querySelector(".paper-stack");
  const firstPage = stack?.querySelector(".paper");
  if (!stack || !firstPage || stack.dataset.paginated === "true") return;
  stack.dataset.paginated = "true";

  const source = firstPage.querySelector('.resume-doc-body,.letter-doc-body');
  if (!source) return;
  const footer = firstPage.querySelector('.doc-footer');
  footer?.remove();
  const blocks = [...source.children];
  source.replaceChildren();
  let page = firstPage, inner = page.querySelector('.paper-inner'), body = source;
  const overflow = () => inner.scrollHeight > inner.clientHeight + 1;
  const newPage = () => {
    page = createContinuationPage(firstPage);
    stack.append(page);
    inner = page.querySelector('.paper-inner');
    body = source.cloneNode(false);
    inner.append(body);
  };
  const place = (node, container) => {
    container.append(node);
    if (!overflow()) return container;
    const oversized = node.scrollHeight > inner.clientHeight;
    node.remove();
    if (!oversized && (container.childNodes.length || body.childNodes.length > 1 || page === firstPage)) {
      newPage();
      container = body;
      container.append(node);
      if (!overflow()) return container;
      node.remove();
    }
    // Split an oversized rich-text block at a word boundary, preserving its inline markup.
    let remaining = node;
    while (remaining.textContent.trim()) {
      const text = remaining.textContent;
      let low = 1, high = text.length, fit = 0;
      while (low <= high) {
        const mid = Math.floor((low + high) / 2);
        const [head] = splitTextElement(remaining,mid);
        container.append(head);
        const fits = !overflow(); head.remove();
        if (fits) { fit = mid; low = mid + 1; } else high = mid - 1;
      }
      if (!fit) { container.append(remaining); break; }
      const boundary = text.lastIndexOf(' ',fit);
      if (boundary > fit/2) fit = boundary+1;
      const [head,tail] = splitTextElement(remaining,fit);
      container.append(head);
      if (!tail.textContent.trim()) break;
      newPage(); container = body; remaining = tail;
    }
    return container;
  };
  for (const block of blocks) {
    if (block.classList.contains('doc-page-break')) { newPage(); continue; }
    body.append(block);
    if (!overflow()) continue;
    block.remove();
    if (block.classList.contains('doc-section')) {
      const heading = block.querySelector('h3');
      const content = block.querySelector('.section-content');
      if (!content) { place(block,body); continue; }
      let shell = block.cloneNode(false), sectionContent = content.cloneNode(false);
      if (heading) shell.append(heading.cloneNode(true));
      shell.append(sectionContent); body.append(shell);
      for (const child of [...content.children]) {
        sectionContent.append(child);
        if (!overflow()) continue;
        child.remove();
        if (!sectionContent.children.length) shell.remove();
        newPage();
        shell = block.cloneNode(false); sectionContent = content.cloneNode(false);
        if (heading) shell.append(heading.cloneNode(true));
        shell.append(sectionContent); body.append(shell);
        sectionContent.append(child);
        if (overflow()) { child.remove(); place(child,sectionContent); }
      }
    } else place(block,body);
  }
  if (footer) firstPage.querySelector('.paper-inner').append(footer);
  updatePageFooters(stack);
  fitPreview();
}

function splitTextElement(element, offset) {
  const walker = document.createTreeWalker(element,NodeFilter.SHOW_TEXT);
  let leaf, remaining = offset;
  while ((leaf = walker.nextNode())) { if (remaining <= leaf.length) break; remaining -= leaf.length; }
  if (!leaf) return [element.cloneNode(true),element.cloneNode(false)];
  const before = document.createRange(), after = document.createRange();
  before.selectNodeContents(element); before.setEnd(leaf,remaining);
  after.selectNodeContents(element); after.setStart(leaf,remaining);
  const head = element.cloneNode(false), tail = element.cloneNode(false);
  head.append(before.cloneContents()); tail.append(after.cloneContents());
  return [head,tail];
}

function fitPreview() {
  const wrap = document.querySelector('.flow-preview-wrap');
  const stack = wrap?.querySelector('.paper-stack');
  if (!stack) return;
  const width = state.settings.pageFormat === 'US Letter' ? 816 : 210*96/25.4;
  stack.style.zoom = Math.min(1,wrap.clientWidth/width);
}
window.addEventListener('resize',fitPreview);
window.addEventListener('keydown',event=>{
  if (event.key === 'Escape' && state.ui.modal) { state.ui.modal = null; render(); }
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z' && !event.target.closest('input,textarea,[contenteditable]')) { event.preventDefault(); undoRedo(event.shiftKey ? 1 : -1); }
});

function applyManualPageBreaks(stack) {
  let pageBreak = stack.querySelector(".doc-page-break");
  let guard = 0;
  while (pageBreak && guard < 20) {
    const currentPage = pageBreak.closest(".paper");
    const currentInner = currentPage?.querySelector(".paper-inner");
    if (!currentPage || !currentInner) break;
    const nextPage = createContinuationPage(currentPage);
    const nextInner = nextPage.querySelector(".paper-inner");
    const following = [];
    let node = pageBreak.nextElementSibling;
    while (node) {
      following.push(node);
      node = node.nextElementSibling;
    }
    following.forEach((child) => nextInner.append(child));
    if (!following.length) {
      nextInner.append(document.createElement("div"));
    }
    pageBreak.remove();
    currentPage.after(nextPage);
    pageBreak = stack.querySelector(".doc-page-break");
    guard += 1;
  }
}

function splitOversizedSection(section, template, stack) {
  if (!section?.classList?.contains("doc-section")) return null;
  const movableChildren = [...section.children].filter((node) => node.tagName !== "H3");
  if (movableChildren.length <= 1) return null;
  const currentInner = template.querySelector(".paper-inner");
  const nextPage = createContinuationPage(template);
  const nextInner = nextPage.querySelector(".paper-inner");
  const nextSection = section.cloneNode(false);
  const heading = section.querySelector("h3")?.cloneNode(true);
  if (heading) nextSection.append(heading);
  nextInner.append(nextSection);
  stack.append(nextPage);

  const children = [...movableChildren];
  while (currentInner.scrollHeight > currentInner.clientHeight + 2 && children.length > 1) {
    const node = children.pop();
    nextSection.insertBefore(node, nextSection.children[1] || null);
  }
  return nextPage;
}

function createContinuationPage(template) {
  const page = document.createElement("article");
  page.className = `${template.className} continuation-page`;
  page.setAttribute("style", template.getAttribute("style") || "");
  const inner = document.createElement("div");
  inner.className = "paper-inner";
  page.append(inner);
  return page;
}

function updatePageFooters(stack) {
  const pages = [...stack.querySelectorAll(".paper")];
  const firstFooter = pages[0]?.querySelector(".doc-footer");
  if (!firstFooter) return;
  pages.forEach((page, index) => {
    let footer = page.querySelector(".doc-footer");
    if (!footer) {
      footer = firstFooter.cloneNode(true);
      page.querySelector(".paper-inner")?.append(footer);
    }
    const pageNumber = footer.querySelector("[data-page-number]");
    if (pageNumber) pageNumber.textContent = `${index + 1} / ${pages.length}`;
  });
}

function getResumeSections() {
  const standardMap = new Map(STANDARD_SECTIONS.map(section => [section.key, {...section,label:state.resume.sectionTitles?.[section.key] || section.label}]));
  const customMap = new Map(state.resume.customSections.map((section, index) => [`custom:${section.id}`, {
    key: `custom:${section.id}`,
    label: section.title,
    svg: section.pageBreak ? icon.grid : icon.folder,
    custom: true,
    index,
    visible: section.visible !== false,
    pageBreak: Boolean(section.pageBreak),
    kind: section.kind,
  }]));
  return syncResumeSectionOrder().map((key) => standardMap.get(key) || customMap.get(key)).filter(Boolean);
}

function syncResumeSectionOrder() {
  const available = [
    ...STANDARD_SECTIONS.map((section) => section.key),
    ...state.resume.customSections.map((section) => `custom:${section.id}`),
  ];
  const current = Array.isArray(state.resume.sectionOrder) ? state.resume.sectionOrder : [];
  const kept = [];
  for (const key of current) {
    if (available.includes(key) && !kept.includes(key)) kept.push(key);
  }
  state.resume.sectionOrder = [
    ...kept,
    ...available.filter((key) => !kept.includes(key)),
  ];
  return state.resume.sectionOrder;
}

function isSectionVisible(key) {
  if (key.startsWith("custom:")) {
    const id = key.split(":")[1];
    const section = state.resume.customSections.find((item) => item.id === id);
    return section?.visible !== false;
  }
  return state.settings.visible[key] !== false;
}

function setSectionVisible(key, visible) {
  if (key.startsWith("custom:")) {
    const id = key.split(":")[1];
    const section = state.resume.customSections.find((item) => item.id === id);
    if (section) section.visible = visible;
    return;
  }
  state.settings.visible[key] = visible;
}

function moveSection(key, delta) {
  const order = syncResumeSectionOrder();
  const index = order.indexOf(key);
  const next = index + delta;
  if (index < 0 || next < 0 || next >= order.length) return;
  [order[index], order[next]] = [order[next], order[index]];
}

function moveSectionTo(key, targetKey) {
  const order = syncResumeSectionOrder();
  const from = order.indexOf(key);
  const to = order.indexOf(targetKey);
  if (from < 0 || to < 0 || from === to) return;
  order.splice(to, 0, order.splice(from, 1)[0]);
}

function deleteSection(key) {
  if (!key.startsWith("custom:")) {
    setSectionVisible(key, false);
    return;
  }
  const id = key.split(":")[1];
  state.resume.customSections = state.resume.customSections.filter((section) => section.id !== id);
  state.resume.sectionOrder = syncResumeSectionOrder().filter((item) => item !== key);
  state.ui.expanded.delete(key);
}

function getSectionEntries(key) {
  if (key.startsWith("custom:")) {
    const id = key.split(":")[1];
    return state.resume.customSections.find((section) => section.id === id)?.entries || [];
  }
  return state.resume[key];
}

function moveEntryTo(sectionKey, fromIndex, toIndex) {
  const entries = getSectionEntries(sectionKey);
  if (!entries.length || fromIndex === toIndex || fromIndex < 0 || toIndex < 0 || fromIndex >= entries.length || toIndex >= entries.length) return;
  entries.splice(toIndex, 0, entries.splice(fromIndex, 1)[0]);
}

function addSection(kind) {
  if (kind === 'profile') { state.settings.visible.profile = true; state.ui.editingEntry = {key:'profile',index:0}; return; }
  const standard = ["education", "experiences", "projects", "volunteering", "skills"];
  if (standard.includes(kind)) {
    const entries = getSectionEntries(kind);
    entries.push(defaultEntry(kind));
    state.settings.visible[kind] = true;
    state.ui.expanded.add(kind);
    state.ui.editingEntry = {key:kind,index:entries.length-1};
    return;
  }
  const titleMap = {
    certifications: "Certifications",
    languages: "Langues",
    references: "Références",
    custom: "Nouvelle section",
    interests: 'Centres d\'intérêt',
    courses: 'Cours',
    awards: 'Distinctions',
    publications: 'Publications',
    declaration: 'Déclaration',
  };
  const id = `${kind}-${Date.now()}`;
  state.resume.customSections.push({
    id,
    kind,
    title: titleMap[kind] || "Nouvelle section",
    visible: true,
    entries: [defaultEntry(kind)],
  });
  syncResumeSectionOrder();
  state.ui.expanded.add(`custom:${id}`);
  state.ui.editingEntry = {key:`custom:${id}`,index:0};
}

function applyTemplatePreset(name) {
  const presets = {
    classic: {
      bodyFont: "Alegreya",
      nameFont: "same",
      accent: "#111111",
      colorMode: "single",
      columns: "one",
      sectionStyle: "line",
      detailsStyle: "icon",
      iconStyle: "solid",
      headerAlign: "center",
      fontScale: 1,
      lineHeight: activeKind === 'letter' ? 1.2 : 1.15,
      spacing: 1,
    },
    modern: {
      bodyFont: "Lora",
      nameFont: "same",
      accent: "#465A63",
      colorMode: "single",
      colorArea: "border",
      columns: "one",
      sectionStyle: "bar",
      detailsStyle: "bar",
      iconStyle: "circle-outline",
      headerAlign: "left",
      fontScale: 0.96,
      lineHeight: 1.08,
      spacing: 0.92,
    },
    sharp: {
      bodyFont: "Roboto",
      nameFont: "Montserrat",
      accent: "#65339D",
      colorMode: "multi",
      colorArea: "header",
      backgroundColor: "#eee8f5",
      columns: "two",
      sectionStyle: "box",
      detailsStyle: "bullet",
      iconStyle: "square-filled",
      headerAlign: "center",
      fontScale: 0.9,
      lineHeight: 1,
      spacing: 0.86,
    },
    editorial: {
      bodyFont: "Playfair Display",
      nameFont: "same",
      accent: "#C75E81",
      colorMode: "multi",
      columns: "one",
      sectionStyle: "plain",
      detailsStyle: "icon",
      iconStyle: "circle-filled",
      headerAlign: "center",
      fontScale: 1.03,
      lineHeight: 1.12,
      spacing: 1.08,
    },
    compact: {
      bodyFont: "Libre Baskerville",
      nameFont: "same",
      accent: "#507480",
      colorMode: "single",
      columns: "mix",
      sectionStyle: "line",
      detailsStyle: "icon",
      iconStyle: "solid",
      headerAlign: "center",
      fontScale: 0.86,
      lineHeight: 0.96,
      spacing: 0.74,
    },
    clean: {
      bodyFont: "Source Sans 3",
      nameFont: "same",
      accent: "#111111",
      colorMode: "single",
      columns: "one",
      sectionStyle: "none",
      detailsStyle: "icon",
      iconStyle: "solid",
      headerAlign: "left",
      fontScale: 0.95,
      lineHeight: 1.1,
      spacing: 0.9,
    },
  };
  Object.assign(state.settings, {colorArea:'full',backgroundColor:'#ffffff',textColor:'#111111'}, presets[name] || presets.classic);
  showToast("Template applied.");
}

function defaultEntry(kind) {
  if (kind === "skills" || kind === "languages") return { title: "Nouvelle compétence", description: "Détails" };
  if (kind === "references") return { title: "Référence disponible sur demande", date: "", subtitle: "", description: "" };
  return { title: "Nouvel élément", date: "", subtitle: "", description: "" };
}

function setDeep(obj, path, value) {
  const parts = path.split(".");
  let ref = obj;
  for (const part of parts.slice(0, -1)) ref = ref[part] ||= {};
  ref[parts.at(-1)] = value;
}

function getDeep(obj, path) {
  return path.split(".").reduce((ref, part) => ref?.[part], obj);
}

function toggleSet(set, value) {
  if (set.has(value)) set.delete(value);
  else set.add(value);
}

function parseValue(value) {
  if (value === "true") return true;
  if (value === "false") return false;
  return value;
}

function clampSetting(key, value) {
  const ranges = {
    fontScale: [0.65, 1.8],
    nameScale: [0.75, 1.5],
    sectionScale: [0.75, 1.5],
    entryHeaderScale: [0.75, 1.5],
    lineHeight: [0.9, 2],
    spacing: [0.4, 2],
    marginX: [5, 40],
    marginY: [5, 40],
    nameSize: [10,36],
    headingSize: [8,24],
    titleSize: [8,28],
  };
  const [min, max] = ranges[key] || [-Infinity, Infinity];
  return Math.max(min, Math.min(max, value));
}

function paperStyle(isResume) {
  const bodyFont = cssFontStack(state.settings.bodyFont);
  const nameFont = state.settings.nameFont === "same" ? bodyFont : cssFontStack(state.settings.nameFont);
  const paperBg = state.settings.colorMode === "full" ? tint(state.settings.accent, 0.94) : "#ffffff";
  const letterMarginX = state.settings.marginX;
  const letterMarginY = state.settings.marginY;
  const activeMarginX = isResume ? state.settings.marginX : letterMarginX;
  const activeMarginY = isResume ? state.settings.marginY : letterMarginY;
  return [
    `--doc-font:${bodyFont}`,
    `--doc-name-font:${nameFont}`,
    `--doc-accent:${state.settings.accent}`,
    `--paper-bg:${state.settings.colorMode === 'multi' ? state.settings.backgroundColor : '#ffffff'}`,
    `--doc-text:${state.settings.colorMode === 'multi' ? state.settings.textColor : '#111111'}`,
    `--doc-background-image:${state.settings.backgroundImage ? `url('${state.settings.backgroundImage}')` : 'none'}`,
    `--doc-name-size:${state.settings.nameSize}pt`,
    `--doc-title-size:${state.settings.titleSize}pt`,
    `--doc-heading-size:${state.settings.headingSize}pt`,
    `--doc-name-weight:${state.settings.nameStyle === 'bold' ? 700 : 400}`,
    `--doc-title-style:${state.settings.titleStyle === 'italic' ? 'italic' : 'normal'}`,
    `--doc-title-weight:${state.settings.titleStyle === 'bold' ? 700 : 400}`,
    `--entry-date-width:${state.settings.columnWidth === 'manual' ? state.settings.entryColumnWidth+'%' : 'auto'}`,
    `--doc-scale:${state.settings.fontScale}`,
    `--doc-name-scale:${state.settings.nameScale}`,
    `--doc-section-scale:${state.settings.sectionScale}`,
    `--doc-entry-scale:${state.settings.entryHeaderScale}`,
    `--doc-line:${state.settings.lineHeight}`,
    `--doc-spacing:${state.settings.spacing}`,
    `--paper-margin-x:${state.settings.marginX}mm`,
    `--paper-margin-y:${state.settings.marginY}mm`,
    `--resume-margin-x:${state.settings.marginX}mm`,
    `--resume-margin-y:${state.settings.marginY}mm`,
    `--letter-margin-x:${letterMarginX}mm`,
    `--letter-margin-y:${letterMarginY}mm`,
    `--active-margin-x:${activeMarginX}mm`,
    `--active-margin-y:${activeMarginY}mm`,
    `--doc-photo-size:${state.photo.docSize}px`,
  ].join(";");
}

function cssFontStack(font) {
  const sans = ["Roboto", "Open Sans", "Source Sans 3", "Montserrat", "Poppins", "Inter", "Nunito Sans", "Raleway", "Work Sans", "Fira Sans", "Arial"];
  const fallback = FONT_GROUPS.Mono.includes(font) ? 'monospace' : FONT_GROUPS.Sans.includes(font) || sans.includes(font) ? "Arial, sans-serif" : "Georgia, serif";
  return `"${font}", ${fallback}`;
}

function tint(hex, amount) {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const mix = (channel) => Math.round(channel + (255 - channel) * amount);
  return `rgb(${mix(r)}, ${mix(g)}, ${mix(b)})`;
}

function showToast(message) {
  state.ui.toast = message;
  render();
  window.setTimeout(() => {
    if (state.ui.toast === message) {
      state.ui.toast = "";
      render();
    }
  }, 1800);
}

function escapeHtml(value) {
  return String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#039;");
}

function escapeAttr(value) {
  return escapeHtml(value).replaceAll("\n", "&#10;");
}

