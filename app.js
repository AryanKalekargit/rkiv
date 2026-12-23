const app=document.querySelector('#app');
const sections=['projects','files','timeline','achievements','notes'];
const seed={
 projects:[
  {id:'proj_lifeline',status:'approved',visibility:'private',title:'LIFELINE',type:'News aggregator',description:'A newsletter-style news archive bringing local, national and international stories together.',year:'2026'},
  {id:'proj_pockety',status:'approved',visibility:'private',title:'Pockety',type:'Finance workspace',description:'A personal expense tracking and budgeting workspace.',year:'2026'},
  {id:'proj_dhishan',status:'approved',visibility:'private',title:'DHISHAN',type:'Event registration',description:'A college event registration and ticketing platform.',year:'2026'},
  {id:'proj_gaming-hub',status:'approved',visibility:'private',title:'Gaming Hub',type:'Business system',description:'A gaming café management and billing concept.',year:'2026'}
 ],
 files:[],timeline:[],achievements:[],notes:[],rejected:[]
};
// Local development gate. This is not a security boundary without server-side RKIV_PASSWORD.
const cfg=window.RKIV_CONFIG||window.ARKIVE_CONFIG||{};
const storageKey='rkiv-archive-v1', sessionKey='rkiv-unlocked-v1', authKey='rkiv-auth-v1', favoritesKey='rkiv-favorites', recoveryKey='rkiv-recovery-v1';
const AUTH_TTL_MS=30*24*60*60*1000; // 30-day persistent unlock session
let db=structuredClone(seed), unlocked=false, page='home', editing=null, searchOpen=false, isAdmin=false;
let showAccessGate=false, previewPublic=false;
let suppressNextPop=false, lastBackAttempt=0, toastTimer=0;

function migrateStorageKey(next,legacy,store=localStorage){
 try{
  const cur=store.getItem(next);
  if(cur!==null)return cur;
  const old=store.getItem(legacy);
  if(old!==null){store.setItem(next,old);return old;}
 }catch{}
 return null;
}
function slugify(s){return String(s||'').toLowerCase().normalize('NFKD').replace(/\p{M}/gu,'').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'')||'project'}
function genId(prefix='proj'){return prefix+'_'+(typeof crypto!=='undefined'&&crypto.randomUUID?crypto.randomUUID().slice(0,8):Date.now().toString(36)+Math.random().toString(36).slice(2,6))}

function isStringArray(v){return Array.isArray(v)&&v.every(x=>typeof x==='string')}
function isPlainObject(v){return Boolean(v)&&typeof v==='object'&&!Array.isArray(v)}
function validateSource(src){return isPlainObject(src)&&typeof src.provider==='string'&&typeof src.externalId==='string'}
function validateChangelogItem(item){
 return isPlainObject(item)&&typeof item.title==='string'&&Object.values(item).every(v=>typeof v==='string');
}
function validateRecord(r,s){
 if(!isPlainObject(r)||typeof r.title!=='string')return false;
 if(s!=='projects')return Object.values(r).every(v=>typeof v==='string');
 const strArrFields=new Set(['manualFields','needsReview','languages','frameworks','topics']);
 for(const [k,v] of Object.entries(r)){
  if(k==='sources'){if(!Array.isArray(v)||!v.every(validateSource))return false;}
  else if(k==='changelog'){if(!Array.isArray(v)||!v.every(validateChangelogItem))return false;}
  else if(k==='imported'){if(!isPlainObject(v)||!Object.values(v).every(x=>typeof x==='string'||isStringArray(x)))return false;}
  else if(strArrFields.has(k)){if(!isStringArray(v))return false;}
  else if(k==='discoveryConfidence'){if(typeof v!=='string'&&typeof v!=='number')return false;}
  else if(typeof v!=='string')return false;
 }
 return true;
}
function validateRejected(list){
 if(list===undefined)return true;
 return Array.isArray(list)&&list.every(x=>isPlainObject(x)&&typeof x.provider==='string'&&typeof x.externalId==='string');
}
function validate(d){
 return Boolean(d)&&sections.every(s=>Array.isArray(d[s])&&d[s].every(r=>validateRecord(r,s)))&&validateRejected(d.rejected);
}
function ensureProjectIds(data){
 const seen=new Set();
 data.projects.forEach(p=>{
  if(!p.id||typeof p.id!=='string'||seen.has(p.id)){
   let base='proj_'+slugify(p.title), id=base, n=2;
   while(seen.has(id)){id=base+'-'+n++;}
   p.id=id;
  }
  seen.add(p.id);
  if(!p.status)p.status='approved';
  if(p.visibility!=='public'&&p.visibility!=='private')p.visibility='private';
 });
 if(!Array.isArray(data.rejected))data.rejected=[];
 return data;
}
function migrateFavoritesToIds(){
 const raw=favorites();if(!raw.length)return;
 let changed=false;
 const next=raw.map(k=>{
  const byId=db.projects.find(p=>p.id===k);if(byId)return k;
  const byTitle=db.projects.find(p=>p.title===k);if(byTitle){changed=true;return byTitle.id;}
  return k;
 });
 if(changed)setFavorites([...new Set(next)]);
}

function approvedProjects(){return db.projects.filter(p=>!p.status||p.status==='approved')}
function publicProjects(){return approvedProjects().filter(p=>p.visibility==='public')}
function visibleProjects(){return (unlocked&&!previewPublic)?approvedProjects():publicProjects()}
function draftProjects(){return db.projects.filter(p=>p.status==='draft')}
function inPublicMode(){return !unlocked||previewPublic}
function findProjectByRef(ref){
 if(ref===null||ref===undefined)return null;
 const s=String(ref);
 if(/^\d+$/.test(s)&&db.projects[+s])return db.projects[+s];
 return db.projects.find(p=>p.id===s)||null;
}
function projectRef(p){return p.id||String(db.projects.indexOf(p))}

function isValidRoute(p){
 if(!p)return false;
 if(p==='home'||p==='access'||p==='favorites'||p==='inbox'||p==='admin'||p==='search'||sections.includes(p))return true;
 if(p.startsWith('project:'))return Boolean(findProjectByRef(p.slice(8)));
 return false;
}
function routeFromHash(){
 const raw=decodeURIComponent((location.hash||'').replace(/^#/,''));
 return isValidRoute(raw)?raw:'home';
}
function showToast(msg){
 let el=document.querySelector('#rkiv-toast');
 if(!el){el=document.createElement('div');el.id='rkiv-toast';el.className='rkiv-toast';el.setAttribute('role','status');document.body.append(el)}
 el.textContent=msg;el.classList.add('is-visible');
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('is-visible'),2600);
}
window.rkivToast=showToast;

function ensureHistoryAnchor(activePage='home'){
 if(typeof history==='undefined'||typeof history.replaceState!=='function')return;
 const target=isValidRoute(activePage)?activePage:'home';
 try{
  if(!history.state||!history.state.rkiv){
   history.replaceState({rkiv:true,guard:true,page:'home'},'','#home');
   history.pushState({rkiv:true,page:target},'','#'+target);
  }
 }catch{}
}
function readPersistentAuth(){
 try{
  const raw=localStorage.getItem(authKey);
  if(raw){
   const parsed=JSON.parse(raw);
   if(parsed&&typeof parsed.expiresAt==='number'&&Date.now()<parsed.expiresAt){
    const next={unlockedAt:parsed.unlockedAt||Date.now(),expiresAt:Date.now()+AUTH_TTL_MS};
    localStorage.setItem(authKey,JSON.stringify(next));
    try{sessionStorage.setItem(sessionKey,'yes')}catch{}
    return true;
   }
   localStorage.removeItem(authKey);
  }
  const legacy=migrateStorageKey(sessionKey,'arkive-unlocked-v1',sessionStorage);
  if(legacy==='yes'){
   localStorage.setItem(authKey,JSON.stringify({unlockedAt:Date.now(),expiresAt:Date.now()+AUTH_TTL_MS}));
   return true;
  }
 }catch{}
 return false;
}
function writePersistentAuth(){
 const now=Date.now();
 try{localStorage.setItem(authKey,JSON.stringify({unlockedAt:now,expiresAt:now+AUTH_TTL_MS}))}catch{}
 try{sessionStorage.setItem(sessionKey,'yes')}catch{}
}
function clearPersistentAuth(){
 try{localStorage.removeItem(authKey)}catch{}
 try{sessionStorage.removeItem(sessionKey);sessionStorage.removeItem('arkive-unlocked-v1')}catch{}
}

function loadLocal(){
 try{
  const raw=migrateStorageKey(storageKey,'arkive-archive-v1');
  if(raw){
   const d=JSON.parse(raw);
   if(validate(d))db=ensureProjectIds(d);
  }else{
   ensureProjectIds(db);
  }
 }catch{ensureProjectIds(db);}
 migrateStorageKey(recoveryKey,'arkive-recovery-v1');
 migrateStorageKey(favoritesKey,'arkive-favorites');
 migrateFavoritesToIds();
}
function boot(){
 loadLocal();
 unlocked=readPersistentAuth();
 isAdmin=unlocked;
 if(unlocked){
  page=routeFromHash();
  if(page==='access')page='home';
  ensureHistoryAnchor(page);
 }else{
  const h=routeFromHash();
  if(h==='access')showAccessGate=true;
  else if(h.startsWith('project:')){
   const p=findProjectByRef(h.slice(8));
   if(p&&(!p.status||p.status==='approved')&&p.visibility==='public')page=h;
  }
 }
}
async function syncServerSession(password){
 if(typeof fetch!=='function')return {mode:'local',ok:password===(cfg.password||'arkive')};
 try{
  const res=await fetch('/api/auth',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({password})});
  if(res.status===404||res.status===405||res.status===503){
   return {mode:'local',ok:password===(cfg.password||'arkive')};
  }
  return {mode:'server',ok:res.ok};
 }catch{
  return {mode:'local',ok:password===(cfg.password||'arkive')};
 }
}
function clearServerSession(){
 if(typeof fetch!=='function')return;
 fetch('/api/auth',{method:'DELETE'}).catch(()=>{});
}
function activate(){
 unlocked=true;isAdmin=true;showAccessGate=false;previewPublic=false;
 writePersistentAuth();
 page='home';
 ensureHistoryAnchor('home');
 if(typeof window.rkivConsumePendingShare==='function'&&window.rkivConsumePendingShare()){
  page='inbox';
 }
 render();window.scrollTo(0,0);
}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const save=async()=>{
 if(!isAdmin)throw Error('Unlock the archive first');
 const previous=localStorage.getItem(storageKey);
 if(previous){try{localStorage.setItem(recoveryKey,previous)}catch{}}
 localStorage.setItem(storageKey,JSON.stringify(db));
};
function loading(on){
 let el=document.querySelector('#sync-indicator');
 if(on&&!el){
  el=document.createElement('div');el.id='sync-indicator';el.className='sync-indicator';el.setAttribute('role','status');
  el.innerHTML='<span class="uv-loader" aria-hidden="true">'+uvTemplates.loader+'</span><span>Saving locally</span>';
  document.body.append(el);
 }else if(!on&&el)el.remove();
}
async function persist(){
 loading(true);
 try{await save();return true}
 catch(e){alert('Save failed: '+e.message);db=structuredClone(seed);loadLocal();render();return false}
 finally{loading(false)}
}
const safeUrl=s=>{try{let u=new URL(s);return ['https:','http:'].includes(u.protocol)?u.href:''}catch{return ''}};
const link=(url,label)=>safeUrl(url)?`<a class="resource" href="${esc(safeUrl(url))}" target="_blank" rel="noopener noreferrer">${esc(label||'Open link')} ↗</a>`:'';
const btn=(label,action,extra='')=>`<button class="mono textbtn" data-act="${action}" ${extra}>${label}</button>`;

let nav=()=>{
 const drafts=draftProjects().length;
 const pubMode=inPublicMode();
 const hasPublic=publicProjects().length>0;
 if(pubMode){
  const right=previewPublic
   ?`<div class="navtools"><span class="source-tag">Public preview</span><button class="mono action-btn" data-act="exit-preview">Exit preview</button></div>`
   :(hasPublic&&!showAccessGate
    ?`<div class="navtools"><span class="mono public-badge">Public showcase</span><button class="mono action-btn" data-act="show-access">Sign in →</button></div>`
    :`<span class="mono">Private archive / 01</span>`);
  return `<header class="top"><button class="brand rkiv-mark" data-go="home">RKIV<span class="accent-dot">.</span></button>${right}</header>`;
 }
 const pages=['home',...sections,'favorites',...(isAdmin?['inbox','admin']:[])];
 const label=p=>p==='inbox'&&drafts?`inbox (${drafts})`:p;
 return `<header class="top"><button class="brand rkiv-mark" data-go="home">RKIV<span class="accent-dot">.</span></button><div class="navtools"><form class="quick-search" role="search"><button type="button" class="search-trigger" aria-label="Expand search" aria-expanded="false"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg></button><input type="search" aria-label="Search archive" placeholder="Search archive…"></form><button class="menu-toggle" data-act="menu" aria-label="Open navigation" aria-expanded="false"><i></i><i></i><i></i></button></div><nav class="nav" hidden>${pages.map(p=>`<button class="mono ${page===p?'active':''}" data-go="${p}">${label(p)}</button>`).join('')}${btn('Lock','lock')}</nav></header>`;
};
const foot=()=>`<footer><span><span class="rkiv-mark">RKIV<span class="accent-dot">.</span></span> / Personal digital archive</span><span>Phase 05.6 · <span class="rkiv-mark">RKIV<span class="accent-dot">.</span></span> edition</span></footer>`;
const hero=(title,sub='')=>`<section class="hero enter"><div class="eyebrow">Archive / ${esc(page)}</div><h1>${esc(title)}</h1>${sub?`<p>${esc(sub)}</p>`:''}</section>`;
const cover=p=>p.previewImage&&safeUrl(p.previewImage)?`<div class="cover has-preview"><img src="${esc(safeUrl(p.previewImage))}" alt="${esc(p.title)} preview" loading="lazy"><span>${esc(p.title)}</span></div>`:`<div class="cover"><span>${esc(p.title)}</span></div>`;
const favorites=()=>{try{return JSON.parse(localStorage.getItem(favoritesKey)||'[]')}catch{return []}};
const setFavorites=arr=>{try{localStorage.setItem(favoritesKey,JSON.stringify(arr))}catch{}};
const favKey=p=>p.id||p.title;

const cards=(onlyFav=false)=>{
 const favs=favorites();
 const pubMode=inPublicMode();
 const list=visibleProjects().filter(p=>!onlyFav||favs.includes(favKey(p))||favs.includes(p.title));
 if(!list.length)return '';
 return `<div class="projects stagger">${list.map(p=>{
  const i=db.projects.indexOf(p), isLiked=favs.includes(favKey(p))||favs.includes(p.title);
  const visTag=!pubMode&&p.visibility==='public'?'<span class="vis-pill">Public</span>':'';
  return `<article class="project"><button class="project-open" data-detail="${i}">${cover(p)}<div class="projectline"><strong>${esc(p.title)} ${visTag}</strong><span class="meta">${esc(p.type||'Project')} ↗</span></div></button>${pubMode?'':`<button class="heart ${isLiked?'liked':''}" data-fav="${i}" aria-label="Toggle favorite" aria-pressed="${isLiked}">♥</button>`}</article>`;
 }).join('')}</div>`;
};
const overview=()=>{
 const approvedCount=visibleProjects().length;
 const otherCount=['files','timeline','achievements','notes'].reduce((n,k)=>n+db[k].length,0);
 const drafts=draftProjects().length;
 const pubCount=publicProjects().length;
 const grid=sections.map(k=>`<div><b>${k==='projects'?approvedCount:db[k].length}</b><span>${k}</span></div>`).join('');
 return `<details class="archive-card"><summary><span><small>Archive overview / 01</small><strong>${approvedCount+otherCount} entries</strong></span><span class="expand-icon">+</span></summary><div class="overview-grid">${grid}${drafts?`<div><b>${drafts}</b><span><button class="mono textbtn" data-go="inbox">drafts ↗</button></span></div>`:''}<div><b>${pubCount}</b><span>public</span></div></div></details>`;
};
function homeCollections(){
 return ['files','timeline','achievements','notes'].filter(s=>db[s].length).map(s=>`<div class="sectionhead"><h2>${esc(s)}</h2>${btn('View index ↗',s)}</div><div class="collection-grid">${db[s].map(r=>`<article class="collection-card" tabindex="0"><span class="meta">${esc(s)} / ${esc(r.year||'')}</span><h3>${esc(r.title)}</h3><p>${esc(r.description||r.type||'')}</p>${link(r.url,r.linkLabel)}</article>`).join('')}</div>`).join('');
}

function renderGateway(){
 const hasPublic=publicProjects().length>0;
 const pendingShare=typeof window.rkivHasPendingShare==='function'&&window.rkivHasPendingShare();
 const shareNotice=pendingShare?'<div class="notice">Shared link queued — unlock to save it to your Approval Inbox.</div>':'';
 const backPublic=hasPublic?'<button type="button" class="mono textbtn" data-act="back-public" style="margin-top:12px">← View public showcase</button>':'';
 app.innerHTML=`<main class="shell">${nav()}<section class="gateway">${shareNotice}<h1 class="wordmark"><span>RKIV<span class="accent-dot">.</span></span></h1><div class="gatebottom"><div><div class="eyebrow">Access / 001</div><p>A private collection of projects, work and milestones.</p>${backPublic}</div><form id="unlock"><div class="mono">Private access · 30-day session</div><div class="unlock"><input id="password" type="password" required placeholder="Password" aria-label="Password"><button class="send-btn" aria-label="Unlock">→</button></div><div class="error" role="alert"></div></form></div></section>${foot()}</main>`;
 document.querySelector('#unlock').onsubmit=async e=>{
  e.preventDefault();
  const pw=document.querySelector('#password').value;
  const err=document.querySelector('.error');
  const result=await syncServerSession(pw);
  if(result.ok)activate();
  else{err.textContent='Incorrect password. Try again.';document.querySelector('#password').select();}
 };
}

function renderPublicShowcase(){
 const pub=publicProjects();
 let body='';
 if(page.startsWith('project:')){
  const p=findProjectByRef(page.slice(8));
  if(p&&(!p.status||p.status==='approved')&&p.visibility==='public'){
   body=projectPage(p,db.projects.indexOf(p),{publicView:true});
  }else{
   page='home';
   body=hero('Selected work.','Curated public projects from rkiv.')+cards();
  }
 }else{
  body=hero('Selected work.',`Curated public index (${pub.length} published). Private archive, drafts and notes remain protected.`)+cards();
 }
 const previewBanner=previewPublic?'<div class="notice public-preview-banner"><span>Viewing public showcase as a visitor sees it.</span><button class="mono action-btn" data-act="exit-preview">Return to Private Archive</button></div>':'';
 app.innerHTML=`<main class="shell">${nav()}<div id="page-body" style="flex:1">${previewBanner}${body}</div>${foot()}</main>`;
}

function renderBase(){
 if(!unlocked){
  if(publicProjects().length&&!showAccessGate){
   renderPublicShowcase();
   return;
  }
  renderGateway();
  return;
 }
 if(previewPublic){
  renderPublicShowcase();
  return;
 }
 let body='';
 if(page==='home'){
  const projectCards=cards();
  body=hero('Work, collected.','Projects, experiments and milestones. A living record of the work behind the journey.')+overview()+`<div class="sectionhead"><h2>Selected projects</h2>${btn('View index ↗','projects')}</div>`+(projectCards||'<p class="notice">No published projects yet. Add one in Admin studio or approve drafts in the Inbox.</p>')+homeCollections();
 }
 else if(page==='projects'){
  body=hero('Projects.')+(cards()||'<p class="notice">No published projects yet.</p>');
 }
 else if(page==='favorites'){
  const favCards=cards(true);
  body=hero('Favorites.','Saved on this browser.')+(favCards||'<p class="notice">No favorites yet. Use the heart on a project to save it.</p>');
 }
 else if(page.startsWith('project:')){
  const ref=page.slice(8), p=findProjectByRef(ref);
  if(!p){go('projects');return}
  body=projectPage(p,db.projects.indexOf(p));
 }
 else if(page==='inbox'&&isAdmin){
  body=typeof window.inboxPage==='function'?window.inboxPage():hero('Inbox.','Discovery module unavailable.');
 }
 else if(page==='admin'&&isAdmin){
  const hasUndo=Boolean(readLocal('rkiv-undo-v1',null));
  const pubCount=publicProjects().length;
  body=hero('Admin studio.','Manage your archive, visibility split and backups. Changes are saved in this browser.')
   +`<div class="toolbar">${btn('Export backup','export')}${btn('Import backup','import')} ${btn('Restore previous save','recover')}${pubCount?` ${btn(`Preview public (${pubCount})`,'preview-public')}`:''}${hasUndo?` <button class="mono textbtn" data-studio="undo">Undo last deletion ↶</button>`:''}<input hidden type="file" id="importfile" accept="application/json"></div>`
   +sections.map(s=>{
    const rows=s==='projects'?db.projects.filter(p=>p.status!=='rejected'):db[s];
    return `<div class="sectionhead"><h2>${s} (${rows.length})</h2>${btn('+ Add','add',`data-section="${s}"`)}</div>`
     +rows.map(r=>{
      const i=db[s].indexOf(r);
      const badge=s==='projects'&&r.status==='draft'?' <span class="source-tag">Draft</span>':'';
      const visBtn=s==='projects'&&r.status!=='draft'?`<button class="mono vis-toggle ${r.visibility==='public'?'is-public':''}" data-toggle-vis="${i}" title="Toggle public vs private visibility">${r.visibility==='public'?'Public':'Private'}</button> `:'';
      return `<div class="listrow adminrow" tabindex="0"><span class="admin-name">${esc(r.title)}${badge}<span class="admin-preview"><span>${esc(r.description||'No description yet.')}</span>${safeUrl(r.url)?`<a href="${esc(safeUrl(r.url))}" target="_blank" rel="noopener noreferrer" aria-label="Open project link">↗</a>`:''}</span></span><span class="admin-row-actions">${visBtn}${btn('Edit','edit',`data-section="${s}" data-i="${i}"`)} ${s==='projects'?'':btn('Delete','delete',`data-section="${s}" data-i="${i}"`)}</span></div>`;
     }).join('');
   }).join('');
 }
 else if(page==='search'){body=searchPage();}
 else if(sections.includes(page)){
  body=hero(page+'.')+(db[page].length?db[page].map((r,i)=>`<article class="listrow" id="entry-${i}"><h2>${esc(r.title)}</h2><div class="meta">${esc(r.type)} ${esc(r.year)}${r.project?` · ${esc(r.project)}`:''}</div><p>${esc(r.description)}</p>${link(r.url,r.linkLabel)}</article>`).join(''):'<p class="notice">Nothing here yet. Add an entry in Admin studio.</p>');
 }
 app.innerHTML=`<main class="shell">${nav()}<div id="page-body" style="flex:1">${body}</div>${foot()}</main>`;
 if(page==='admin')document.querySelector('#importfile').onchange=importFile;
 if(page==='inbox'&&typeof window.bindInboxPage==='function')window.bindInboxPage();
}

function closeModal(fromPop=false){
 const o=document.querySelector('.overlay');
 if(o)o.remove();
 if(!fromPop&&typeof history!=='undefined'&&history.state?.overlay){
  suppressNextPop=true;
  history.back();
 }
}
function go(p,after,opts={}){
 closeModal(Boolean(opts.fromHistory));
 if(!opts.fromHistory&&unlocked&&typeof history!=='undefined'&&typeof history.pushState==='function'){
  try{
   ensureHistoryAnchor(page);
   if(history.state?.page!==p){
    history.pushState({rkiv:true,page:p},'','#'+p);
   }
  }catch{}
 }
 transitionTo(p,()=>{page=p;render();window.scrollTo(0,0);if(after)after();});
}
function modal(html){
 closeModal(true);
 let o=document.createElement('div');o.className='overlay';
 o.innerHTML=`<div class="dialog" role="dialog" aria-modal="true">${html}</div>`;
 document.body.append(o);enhanceUI(o);
 if(unlocked&&typeof history!=='undefined'&&typeof history.pushState==='function'){
  try{
   if(!history.state?.overlay)history.pushState({rkiv:true,page,overlay:true},'','#'+page);
  }catch{}
 }
 o.onclick=e=>{if(e.target===o)closeModal()};
 o.querySelector('input')?.focus();
 return o;
}

function editor(s,i){
 const r=i===null?{}:db[s][i];
 const prefill={...r};
 if(s==='projects'&&!prefill.repository&&prefill.github)prefill.repository=prefill.github;
 const fields=[
  ['title','Title'],
  ['type','Category'],
  ['year','Year / date'],
  ['description','Description'],
  ...(s==='projects'?[
   ['problem','Problem / goal'],
   ['solution','Solution'],
   ['stack','Tech stack'],
   ['challenges','Challenges & solutions'],
   ['milestones','Milestones'],
   ['repository','Repository URL']
  ]:[]),
  ['url','External URL'],
  ['linkLabel','Link label'],
  ...((s==='files'||s==='timeline')?[['project','Project name (exact match)']]:[])
 ];
 const visSelect=s==='projects'
  ?`<div class="field field-select"><label for="edit-visibility">Archive visibility</label><select id="edit-visibility" name="visibility"><option value="private" ${prefill.visibility!=='public'?'selected':''}>Private (behind 30-day sign-in)</option><option value="public" ${prefill.visibility==='public'?'selected':''}>Public showcase (visible at root domain)</option></select></div>`
  :'';
 const manualNote=s==='projects'&&i!==null&&Array.isArray(r.sources)&&r.sources.length
  ?'<p class="meta manual-lock-note">Manual edits are automatically locked and preserved during future discovery syncs.</p>':'';
 const o=modal(`<div class="sectionhead"><h2>${i===null?'Add':'Edit'} ${esc(s)}</h2>${btn('Close ×','close')}</div>${manualNote}<form id="editform">${fields.map(([k,l])=>`<div class="field">${l}${['description','problem','solution','challenges','milestones'].includes(k)?`<textarea name="${k}">${esc(prefill[k]||'')}</textarea>`:`<input name="${k}" value="${esc(prefill[k]||'')}" ${k==='title'?'required':''}>`}</div>`).join('')}${visSelect}<div class="editor-actions"><button class="savebtn" type="submit">Save entry</button>${s==='projects'&&i!==null?'<button type="button" class="ark-delete" aria-label="Delete project" title="Delete project"><svg class="bin-top" viewBox="0 0 69 14" aria-hidden="true"><path d="M20.8 2.6 20 4.75H5C2 4.75 0 7 0 9.5s2 4.5 5 4.5h59c3 0 5-2 5-4.5s-2-4.75-5-4.75H49l-1-2.15C47 1 45 0 44 0H25c-2 0-3 1-4.2 2.6Z"/></svg><svg viewBox="0 0 69 57" aria-hidden="true"><path d="M64 1H5l3 48c.3 5 4 8 8 8h37c4 0 8-3 8-8Z"/></svg></button>':''}</div></form>`);
 o.querySelector('.ark-delete')?.addEventListener('click',async()=>{
  if(!confirm('Delete project “'+r.title+'”?'))return;
  if(typeof recordDeletion==='function')recordDeletion(s,i,structuredClone(r));
  db[s].splice(i,1);
  if(await persist()){closeModal();render();}
 });
 o.querySelector('form').onsubmit=async e=>{
  e.preventDefault();
  const v=Object.fromEntries(new FormData(e.target));
  if(!v.title.trim())return;
  if(v.repository&&!safeUrl(v.repository)){alert('Use a valid http or https repository URL.');return}
  if(v.url&&!safeUrl(v.url)){alert('Use a valid http or https URL.');return}
  if(s==='projects'&&i!==null&&r.title!==v.title){
   db.files.forEach(f=>{if(f.project===r.title)f.project=v.title});
   db.timeline.forEach(t=>{if(t.project===r.title)t.project=v.title});
  }
  if(i===null){
   const next=s==='projects'?{id:genId('proj'),status:'approved',visibility:v.visibility||'private',...v}:v;
   db[s].push(next);
  }else if(s==='projects'){
   const manual=new Set(Array.isArray(r.manualFields)?r.manualFields:[]);
   for(const [k,val] of Object.entries(v)){
    const prevVal=String(prefill[k]??'');
    if(val!==prevVal)manual.add(k);
   }
   const merged={...r,...v,manualFields:[...manual],updatedAt:new Date().toISOString()};
   if(typeof window.computeNeedsReview==='function')merged.needsReview=window.computeNeedsReview(merged);
   db[s][i]=merged;
  }else{
   db[s][i]={...r,...v};
  }
  if(await persist()){closeModal();render();}
 };
}

let searchQuery='', searchFilter='all';
function search(initial=''){
 if(page!=='home'){go('home');return;}
 const f=document.querySelector('.quick-search');
 if(f){f.classList.add('expanded');f.querySelector('input').value=initial;f.querySelector('input').focus();f.querySelector('input').dispatchEvent(new Event('input'));}
}
function searchPage(){
 return `<section class="search-page enter"><div class="eyebrow">Archive / Global search</div><h1>Search.</h1><label class="search-main"><span class="sr-only">Search all archive entries</span><input id="global-query" type="search" placeholder="Search the entire archive…" value="${esc(searchQuery)}" autocomplete="off"></label><div class="search-filters" aria-label="Filter results">${['all',...sections].map(s=>`<button type="button" data-filter="${s}" aria-pressed="${s===searchFilter}">${s}</button>`).join('')}</div><div id="search-results" aria-live="polite"></div></section>`;
}
function updateSearch(){
 let out=document.querySelector('#search-results');if(!out)return;
 let terms=searchQuery.trim().toLowerCase().split(/\s+/).filter(Boolean);
 let rows=sections.flatMap(s=>{
  const list=s==='projects'?visibleProjects():db[s];
  return list.map(r=>({s,r,i:db[s].indexOf(r)}));
 }).filter(({s,r})=>(searchFilter==='all'||s===searchFilter)&&terms.every(t=>[s,r.title,r.type,r.year,r.description,r.stack,(r.languages||[]).join(' '),(r.frameworks||[]).join(' '),r.repository,r.url].join(' ').toLowerCase().includes(t)));
 out.innerHTML=`<div class="search-count">${rows.length} ${rows.length===1?'result':'results'} / ${esc(searchFilter)}</div>`+(rows.length?rows.map(({s,r,i})=>`<button class="search-hit" data-hit="${s}:${i}"><span class="hit-type">${esc(s)}</span><strong>${esc(r.title)}</strong><span class="hit-meta">${esc(r.type||'')} ${esc(r.year||'')}</span><span class="hit-desc">${esc(r.description||'')}</span><span class="hit-arrow">↗</span></button>`).join(''):'<p class="notice">No matching entries.</p>');
}
function bindSearchPage(){
 let q=document.querySelector('#global-query');if(!q)return;
 q.addEventListener('input',()=>{searchQuery=q.value;updateSearch()});
 document.querySelector('.search-filters').addEventListener('click',e=>{let b=e.target.closest('[data-filter]');if(!b)return;searchFilter=b.dataset.filter;document.querySelectorAll('[data-filter]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));updateSearch()});
 updateSearch();
}
function exportDb(){
 const payload=Object.fromEntries(sections.map(s=>[s,db[s]]));
 payload.rejected=db.rejected||[];
 let a=document.createElement('a');
 let u=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}));
 a.href=u;a.download='rkiv-backup.json';a.click();
 setTimeout(()=>URL.revokeObjectURL(u),1000);
}
async function importFile(e){
 let f=e.target.files[0];if(!f)return;
 try{
  let d=JSON.parse(await f.text());
  if(!validate(d))throw Error();
  if(confirm('Replace the current archive with this backup?')){
   db=ensureProjectIds({...Object.fromEntries(sections.map(s=>[s,d[s]])),rejected:d.rejected||[]});
   migrateFavoritesToIds();
   await persist();render();
  }
 }catch{alert('Invalid RKIV. backup.')}
 e.target.value='';
}

document.addEventListener('click',async e=>{
 let b=e.target.closest('button');if(!b)return;let d=b.dataset;
 if(d.toggleVis!==undefined&&isAdmin){
  const idx=+d.toggleVis, p=db.projects[idx];if(!p)return;
  const next=p.visibility==='public'?'private':'public';
  const manual=new Set(Array.isArray(p.manualFields)?p.manualFields:[]);
  manual.add('visibility');
  db.projects[idx]={...p,visibility:next,manualFields:[...manual],updatedAt:new Date().toISOString()};
  if(await persist()){showToast(`${p.title} → ${next}`);render();}
  return;
 }
 if(d.fav!==undefined){
  let p=db.projects[+d.fav];if(!p)return;
  let f=favorites().filter(x=>x!==p.title),k=favKey(p);
  f=f.includes(k)?f.filter(x=>x!==k):[...f,k];
  setFavorites(f);
  b.classList.toggle('liked',f.includes(k));
  b.setAttribute('aria-pressed',String(f.includes(k)));
  return;
 }
 if(d.act==='menu'){let n=document.querySelector('.nav');n.hidden=!n.hidden;b.setAttribute('aria-expanded',String(!n.hidden));return}
 if(d.go){go(d.go);return}
 if(d.detail!==undefined){go('project:'+d.detail);return}
 if(d.hit){let [s,i]=d.hit.split(':');if(s==='projects')go('project:'+i);else{go(s,()=>document.getElementById('entry-'+i)?.scrollIntoView({block:'center',behavior:'smooth'}))}return}
 let a=d.act;if(!a)return;
 if(a==='close')closeModal();
 else if(a==='show-access'){showAccessGate=true;render();document.querySelector('#password')?.focus();}
 else if(a==='back-public'){showAccessGate=false;page='home';render();}
 else if(a==='preview-public'){previewPublic=true;go('home');}
 else if(a==='exit-preview'){previewPublic=false;go('admin');}
 else if(a==='lock'){
  clearPersistentAuth();
  clearServerSession();
  window.rkivClearDiscoveryTokens?.();
  unlocked=false;isAdmin=false;previewPublic=false;showAccessGate=false;
  try{if(typeof history!=='undefined'&&history.replaceState)history.replaceState({rkiv:true,locked:true},'','#access')}catch{}
  go('home',null,{fromHistory:true});
 }
 else if(a==='search')search();
 else if(sections.includes(a)||a==='inbox')go(a);
 else if(a==='add')editor(d.section,null);
 else if(a==='edit')editor(d.section,+d.i);
 else if(a==='delete'&&confirm('Delete this entry?')){
  if(typeof recordDeletion==='function')recordDeletion(d.section,+d.i,structuredClone(db[d.section][+d.i]));
  db[d.section].splice(+d.i,1);await persist();render();
 }
 else if(a==='recover'){
  try{
   const old=JSON.parse(localStorage.getItem(recoveryKey)||localStorage.getItem('arkive-recovery-v1'));
   if(!validate(old))throw Error();
   if(confirm('Restore the previous saved archive?')){db=ensureProjectIds(old);migrateFavoritesToIds();await persist();render();}
  }catch{alert('No previous save available.')}
 }
 else if(a==='export')exportDb();
 else if(a==='import')document.querySelector('#importfile').click();
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape')closeModal();
 if(unlocked&&!previewPublic&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();search();}
});
if(typeof window.addEventListener==='function'){
 window.addEventListener('popstate',e=>{
  if(suppressNextPop){suppressNextPop=false;return;}
  if(!unlocked)return;
  if(document.querySelector('.overlay')){closeModal(true);return;}
  const navEl=document.querySelector('.nav');
  if(navEl&&!navEl.hidden){
   navEl.hidden=true;
   document.querySelector('.menu-toggle')?.setAttribute('aria-expanded','false');
   try{history.pushState({rkiv:true,page},'','#'+page)}catch{}
   return;
  }
  const st=e.state;
  if(st&&st.guard){
   const now=Date.now();
   if(now-lastBackAttempt<2200){
    lastBackAttempt=0;
    history.back();
    return;
   }
   lastBackAttempt=now;
   try{history.pushState({rkiv:true,page:'home'},'','#home')}catch{}
   if(page!=='home')go('home',null,{fromHistory:true});
   else showToast('Swipe back again to exit RKIV.');
   return;
  }
  const target=isValidRoute(st?.page)?st.page:routeFromHash();
  if(target!==page)go(target,null,{fromHistory:true});
 });
}
function render(){renderBase();enhanceUI(document.querySelector('#app'));window.mountThemeSwitch(document.querySelector('#app'));bindSearchPage();}
boot();
