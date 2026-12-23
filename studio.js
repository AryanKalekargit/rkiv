/* rkiv. 05.6 — local workspace enhancements, project profile & development history. */
function caseStudy(p){
 const fields=[['stack','Tech stack'],['problem','Problem'],['solution','Solution'],['challenges','Challenges'],['milestones','Milestones']].filter(([k])=>p[k]);
 const ghOnly=p.github&&p.repository&&p.github!==p.repository?link(p.github,'GitHub'):'';
 return (fields.length?`<section class="case-study"><div class="sectionhead"><h2>Case study</h2></div><div class="case-grid">${fields.map(([k,l])=>`<article><span class="meta">${l}</span><p>${esc(p[k])}</p></article>`).join('')}</div></section>`:'')+ghOnly;
}
const activityKey='rkiv-activity-v1', backupKey='rkiv-recovery-v1', undoKey='rkiv-undo-v1';
function readLocal(k,fallback){try{return JSON.parse(localStorage.getItem(k))??fallback}catch{return fallback}}
function writeLocal(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}
migrateStorageKey(activityKey,'arkive-activity-v1');
migrateStorageKey(undoKey,'arkive-undo-v1');
let previous=JSON.stringify(db);
const originalPersist=persist;
persist=async function(){
 const before=previous, after=JSON.stringify(db);
 const ok=await originalPersist();if(!ok)return false;
 if(before!==after){
  writeLocal(backupKey,JSON.parse(before));
  let old=JSON.parse(before),changes=[];
  for(const s of sections){const a=old[s]||[],b=db[s];if(JSON.stringify(a)!==JSON.stringify(b))changes.push(`${s} updated`)}
  if(changes.length){
   const log=readLocal(activityKey,[]);
   log.unshift({label:changes.join(' · '),time:new Date().toISOString()});
   writeLocal(activityKey,log.slice(0,20));
  }
  previous=after;
 }
 return true;
};
function recordDeletion(s,i,r){writeLocal(undoKey,{s,i,r});}
function dashboard(){
 const log=readLocal(activityKey,[]).slice(0,4), undo=readLocal(undoKey,null);
 const pinned=visibleProjects().filter(p=>favorites().includes(favKey(p)));
 return `<section class="workspace-strip"><div class="sectionhead"><h2>Workspace</h2><span class="meta">Local activity</span></div><div class="workspace-grid"><article><span class="meta">Pinned projects</span>${pinned.length?pinned.map(p=>`<button class="workspace-link" data-detail="${db.projects.indexOf(p)}">${esc(p.title)} ↗</button>`).join(''):'<p>Save a project with the heart to pin it here.</p>'}</article><article><span class="meta">Recent activity</span>${log.length?log.map(x=>`<p>${esc(x.label)} <small>${esc(new Date(x.time).toLocaleDateString())}</small></p>`).join(''):'<p>Changes to your archive will appear here.</p>'}</article></div>${undo?'<button class="workspace-link" data-studio="undo">Undo last deletion ↶</button>':''}</section>`;
}
function quickView(s,i){
 const r=db[s]?.[i];if(!r)return;
 const o=modal(`<div class="sectionhead"><span class="meta">Quick view / ${esc(s)}</span>${btn('Close ×','close')}</div><h2 class="preview-title">${esc(r.title)}</h2><p>${esc(r.description||'No description yet.')}</p><div class="meta">${esc(r.type||'')} ${esc(r.year||'')}</div>${s==='projects'?caseStudy(r):''}${link(r.url,r.linkLabel)}${s==='projects'?`<button class="workspace-link" data-detail="${i}">Open case study ↗</button>`:''}`);
 o.classList.add('quick-view');
}
function palette(){
 const o=modal(`<div class="sectionhead"><h2>Command palette</h2>${btn('Close ×','close')}</div><input class="palette-input" aria-label="Search commands" placeholder="Search archive or actions…"><div class="palette-list"></div>`);
 o.classList.add('palette');
 const input=o.querySelector('input'),list=o.querySelector('.palette-list');
 const items=[
  ...sections.flatMap(s=>{
   const rows=s==='projects'?visibleProjects():db[s];
   return rows.map(r=>({label:r.title,sub:s,s,i:db[s].indexOf(r)}));
  }),
  ...(isAdmin?[{label:'Approval inbox ('+draftProjects().length+' drafts)',sub:'Discovery',action:'inbox'},{label:'Add project',sub:'Action',action:'add'}]:[]),
  {label:'Switch theme',sub:'Action',action:'theme'},
  {label:'Home',sub:'Navigation',action:'home'}
 ];
 let visible=[],index=0;
 function draw(){
  const q=input.value.toLowerCase().trim();
  visible=items.filter(x=>(x.label+' '+x.sub).toLowerCase().includes(q));
  index=Math.min(index,Math.max(0,visible.length-1));
  list.innerHTML=visible.map((x,i)=>`<button class="palette-item ${i===index?'chosen':''}" data-palette="${i}"><strong>${esc(x.label)}</strong><span class="meta">${esc(x.sub)}</span></button>`).join('')||'<p>No matches.</p>';
 }
 function run(i){
  let x=visible[i];if(!x)return;o.remove();
  if(x.action==='add'){editor('projects',null)}
  else if(x.action==='inbox'){go('inbox')}
  else if(x.action==='theme'){document.querySelector('.arkive-theme-switch')?.click()}
  else if(x.action==='home'){go('home')}
  else quickView(x.s,x.i);
 }
 input.addEventListener('input',()=>{index=0;draw()});
 o.addEventListener('keydown',e=>{
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();index=(index+(e.key==='ArrowDown'?1:-1)+Math.max(1,visible.length))%Math.max(1,visible.length);draw();list.children[index]?.scrollIntoView({block:'nearest'})}
  if(e.key==='Enter'&&e.target===input){e.preventDefault();run(index)}
 });
 list.addEventListener('click',e=>{const b=e.target.closest('[data-palette]');if(b)run(+b.dataset.palette)});
 draw();input.focus();
}
// Add quick-view affordances after every render, without changing routes.
const baseRender=render;
render=function(){
 baseRender();if(!unlocked||previewPublic)return;const body=document.querySelector('#page-body');if(!body)return;
 if(page==='home'||page==='projects'||page==='favorites')body.querySelectorAll('.project').forEach(c=>{const i=c.querySelector('[data-detail]')?.dataset.detail;if(i!==undefined)c.insertAdjacentHTML('beforeend',`<button class="quick-peek" data-peek="projects:${i}" aria-label="Quick view project">↗</button>`)});
 if(page==='home')body.querySelectorAll('.collection-grid').forEach(grid=>{const s=grid.previousElementSibling?.querySelector('[data-act]')?.dataset.act;grid.querySelectorAll('.collection-card').forEach((c,i)=>{if(s)c.insertAdjacentHTML('beforeend',`<button class="quick-peek" data-peek="${s}:${i}" aria-label="Quick view">↗</button>`)})});
 if(sections.includes(page)&&page!=='projects')body.querySelectorAll('.listrow').forEach((c,i)=>c.insertAdjacentHTML('beforeend',`<button class="workspace-link" data-peek="${page}:${i}">Quick view ↗</button>`));
};
document.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.peek){const [s,i]=b.dataset.peek.split(':');quickView(s,+i)}
 if(b.dataset.studio==='undo'){
  const u=readLocal(undoKey,null);if(!u||!sections.includes(u.s))return;
  db[u.s].splice(u.i,0,u.r);
  if(await persist()){writeLocal(undoKey,null);render();}
 }
});
document.addEventListener('keydown',e=>{if(unlocked&&!previewPublic&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();e.stopImmediatePropagation();palette()}},true);

function developmentHistoryBlock(p,publicView){
 const repo=p.repository||p.github||'';
 const hasGitHub=Boolean(repo&&/github\.com\//i.test(repo)||(p.sources||[]).some(s=>s.provider==='github'||s.repoKey));
 const linkedMilestones=db.timeline
  .filter(t=>t.project===p.title)
  .map(t=>({kind:'Milestone',title:t.title,date:t.year||'',detail:t.description||t.type||'',url:t.url||''}));
 const gitFeed=Array.isArray(p.changelog)?p.changelog.map(c=>({kind:c.kind||'Commit',title:c.title,date:c.date||'',sha:c.sha||'',detail:c.author||'',url:c.url||''})):[];
 const items=[...linkedMilestones,...gitFeed].sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')));
 if(!items.length&&(!hasGitHub||publicView))return '';
 const syncBtn=!publicView&&isAdmin&&hasGitHub?`<button class="mono textbtn" data-history-sync="${esc(p.id)}">Sync GitHub history ↻</button>`:'';
 const listHtml=items.length
  ?`<div class="history-feed">${items.map(it=>`<div class="history-item">
    <div class="history-meta">
     <span class="source-tag">${esc(it.kind)}</span>
     ${it.sha?`<span class="meta">${esc(it.sha)}</span>`:''}
     ${it.date?`<span class="meta">${esc(it.date.slice(0,10))}</span>`:''}
    </div>
    <div class="history-body">
     <strong>${esc(it.title)}</strong>
     ${it.detail?`<p>${esc(it.detail)}</p>`:''}
    </div>
    ${safeUrl(it.url)?`<a class="history-link" href="${esc(safeUrl(it.url))}" target="_blank" rel="noopener noreferrer" aria-label="Open entry">↗</a>`:''}
   </div>`).join('')}</div>`
  :`<p class="notice">No timeline milestones or GitHub commits synced yet. ${hasGitHub?'Click <strong>Sync GitHub history ↻</strong> to pull recent commits &amp; releases.':''}</p>`;
 return `<section class="dev-history"><div class="sectionhead"><h2>Development history</h2>${syncBtn}</div>${listHtml}</section>`;
}

function projectPage(p,i,opts={}){
 const publicView=Boolean(opts.publicView);
 const repo=p.repository||p.github||'';
 const isDraft=p.status==='draft';
 const sources=Array.isArray(p.sources)?p.sources:[];
 const langs=Array.isArray(p.languages)?p.languages:[];
 const fws=Array.isArray(p.frameworks)?p.frameworks:[];
 const topics=Array.isArray(p.topics)?p.topics:[];
 const manual=Array.isArray(p.manualFields)?p.manualFields:[];
 const needs=Array.isArray(p.needsReview)?p.needsReview:[];
 const metaTags=[...langs,...fws,...topics];
 const hasMeta=Boolean(p.statusLabel||p.createdAt||p.updatedAt||metaTags.length||(!publicView&&(manual.length||needs.length)));
 const draftBar=!publicView&&isDraft?`<div class="notice draft-banner"><div><strong>Draft pending approval</strong> — Review metadata before publishing to the main archive.${p.matchNote?`<br><small>${esc(p.matchNote)}</small>`:''}</div><div class="draft-actions"><button class="mono action-btn primary" data-disc-approve="${esc(p.id)}">Approve &amp; publish</button><button class="mono action-btn" data-act="edit" data-section="projects" data-i="${i}">Edit profile</button><button class="mono action-btn danger" data-disc-reject="${esc(p.id)}">Reject draft</button></div></div>`:'';
 const profileMeta=hasMeta?`<section class="profile-meta"><div class="sectionhead"><h2>Profile record</h2><span class="meta">${esc(isDraft?'Draft':(p.visibility==='public'?'Public showcase':(p.statusLabel||'Approved')))}</span></div><div class="meta-grid">${p.createdAt?`<div><span class="meta">Created</span><p>${esc(p.createdAt.slice(0,10))}</p></div>`:''}${p.updatedAt?`<div><span class="meta">Last updated</span><p>${esc(p.updatedAt.slice(0,10))}</p></div>`:''}${!publicView&&manual.length?`<div><span class="meta">Manual edits locked</span><p>${esc(manual.join(', '))}</p></div>`:''}${!publicView&&needs.length?`<div><span class="meta">Needs review</span><p>${esc(needs.join(', '))}</p></div>`:''}</div>${metaTags.length?`<div class="tag-strip">${metaTags.map(t=>`<span class="source-tag">${esc(t)}</span>`).join('')}</div>`:''}</section>`:'';
 const sourceBlock=!publicView&&sources.length?`<section class="profile-sources"><div class="sectionhead"><h2>Connected sources</h2>${isAdmin?`<button class="mono textbtn" data-disc-refresh="${esc(p.id)}">Refresh imported metadata ↻</button>`:''}</div>${sources.map(src=>`<div class="listrow source-row"><div><span class="source-tag">${esc(src.provider)}</span> <strong>${esc(src.name||src.externalId)}</strong>${src.repoKey?`<span class="meta"> · ${esc(src.repoKey)}</span>`:''}</div>${link(src.url,'Open source')}</div>`).join('')}</section>`:'';
 const readmeBlock=p.readme?`<section class="case-study"><div class="sectionhead"><h2>README excerpt</h2></div><pre class="readme-box">${esc(p.readme)}</pre></section>`:'';
 const previewBlock=p.previewImage&&safeUrl(p.previewImage)?`<div class="detail-preview"><img src="${esc(safeUrl(p.previewImage))}" alt="${esc(p.title)} preview"></div>`:'';
 const adminEdit=!publicView&&!isDraft&&isAdmin?`<button class="mono textbtn" data-act="edit" data-section="projects" data-i="${i}">Edit profile</button> `:'';
 const backTarget=publicView?'home':(isDraft?'inbox':'projects');
 const backLabel=publicView?'← Public showcase':(isDraft?'← Approval inbox':'← All projects');
 return `<section class="project-detail">${draftBar}${hero(p.title+'.',p.description||'')}${previewBlock}
 <div class="sectionhead"><span class="meta">${esc(p.type||'Project')} / ${esc(p.year||'')}</span><div>${adminEdit}<button class="mono textbtn" data-go="${backTarget}">${backLabel}</button></div></div>
 ${profileMeta}${caseStudy(p)}${link(p.url,p.linkLabel)}${link(repo,'Repository')}${developmentHistoryBlock(p,publicView)}${sourceBlock}${readmeBlock}
 ${!publicView?db.files.filter(f=>f.project===p.title).map(f=>`<article class="listrow"><h2>${esc(f.title)}</h2><p>${esc(f.description||'')}</p>${link(f.url,f.linkLabel)}</article>`).join(''):''}
 </section>`;
}
