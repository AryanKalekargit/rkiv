/* ARKIVE 04.2.6 — local workspace enhancements. */
function caseStudy(p){
 const fields=[['stack','Tech stack'],['problem','Problem'],['solution','Solution'],['challenges','Challenges'],['milestones','Milestones']].filter(([k])=>p[k]);
 return (fields.length?`<section class="case-study"><div class="sectionhead"><h2>Case study</h2></div><div class="case-grid">${fields.map(([k,l])=>`<article><span class="meta">${l}</span><p>${esc(p[k])}</p></article>`).join('')}</div></section>`:'')+link(p.github,'GitHub');
}
const activityKey='arkive-activity-v1', backupKey='arkive-recovery-v1';
function readLocal(k,fallback){try{return JSON.parse(localStorage.getItem(k))??fallback}catch{return fallback}}
function writeLocal(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}
let previous=JSON.stringify(db);
const originalPersist=persist;
persist=async function(){
 const before=previous, after=JSON.stringify(db);
 const ok=await originalPersist();if(!ok)return false;
 if(before!==after){writeLocal(backupKey,JSON.parse(before));let old=JSON.parse(before),changes=[];
 for(const s of sections){const a=old[s]||[],b=db[s];if(JSON.stringify(a)!==JSON.stringify(b))changes.push(`${s} updated`)}
 const log=readLocal(activityKey,[]);log.unshift({label:changes.join(' · '),time:new Date().toISOString()});writeLocal(activityKey,log.slice(0,20));previous=after;}
 return true;
};
function recordDeletion(s,i,r){writeLocal('arkive-undo-v1',{s,i,r});}
function dashboard(){
 const log=readLocal(activityKey,[]).slice(0,4), undo=readLocal('arkive-undo-v1',null);
 const pinned=db.projects.filter(p=>favorites().includes(favKey(p)));
 return `<section class="workspace-strip"><div class="sectionhead"><h2>Workspace</h2><span class="meta">Local activity</span></div><div class="workspace-grid"><article><span class="meta">Pinned projects</span>${pinned.length?pinned.map(p=>`<button class="workspace-link" data-detail="${db.projects.indexOf(p)}">${esc(p.title)} ↗</button>`).join(''):'<p>Save a project with the heart to pin it here.</p>'}</article><article><span class="meta">Recent activity</span>${log.length?log.map(x=>`<p>${esc(x.label)} <small>${esc(new Date(x.time).toLocaleDateString())}</small></p>`).join(''):'<p>Changes to your archive will appear here.</p>'}</article></div>${undo?'<button class="workspace-link" data-studio="undo">Undo last deletion ↶</button>':''}</section>`;
}
function quickView(s,i){const r=db[s]?.[i];if(!r)return;const o=modal(`<div class="sectionhead"><span class="meta">Quick view / ${esc(s)}</span>${btn('Close ×','close')}</div><h2 class="preview-title">${esc(r.title)}</h2><p>${esc(r.description||'No description yet.')}</p><div class="meta">${esc(r.type||'')} ${esc(r.year||'')}</div>${s==='projects'?caseStudy(r):''}${link(r.url,r.linkLabel)}${s==='projects'?`<button class="workspace-link" data-detail="${i}">Open case study ↗</button>`:''}`);o.classList.add('quick-view');}
function palette(){const o=modal(`<div class="sectionhead"><h2>Command palette</h2>${btn('Close ×','close')}</div><input class="palette-input" aria-label="Search commands" placeholder="Search archive or actions…"><div class="palette-list"></div>`);o.classList.add('palette');const input=o.querySelector('input'),list=o.querySelector('.palette-list');
 const items=[...sections.flatMap(s=>db[s].map((r,i)=>({label:r.title,sub:s,s,i}))),{label:'Add project',sub:'Action',action:'add'},{label:'Switch theme',sub:'Action',action:'theme'},{label:'Home',sub:'Navigation',action:'home'}];
 let visible=[],index=0;function draw(){const q=input.value.toLowerCase().trim();visible=items.filter(x=>(x.label+' '+x.sub).toLowerCase().includes(q));index=Math.min(index,Math.max(0,visible.length-1));list.innerHTML=visible.map((x,i)=>`<button class="palette-item ${i===index?'chosen':''}" data-palette="${i}"><strong>${esc(x.label)}</strong><span class="meta">${esc(x.sub)}</span></button>`).join('')||'<p>No matches.</p>';}
 function run(i){let x=visible[i];if(!x)return;o.remove();if(x.action==='add'){editor('projects',null)}else if(x.action==='theme'){document.querySelector('.arkive-theme-switch')?.click()}else if(x.action==='home'){go('home')}else quickView(x.s,x.i)}
 input.addEventListener('input',()=>{index=0;draw()});o.addEventListener('keydown',e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();index=(index+(e.key==='ArrowDown'?1:-1)+Math.max(1,visible.length))%Math.max(1,visible.length);draw();list.children[index]?.scrollIntoView({block:'nearest'})}if(e.key==='Enter'&&e.target===input){e.preventDefault();run(index)}});list.addEventListener('click',e=>{const b=e.target.closest('[data-palette]');if(b)run(+b.dataset.palette)});draw();input.focus();}
// Add dashboard and quick-view affordances after every render, without changing routes.
const baseRender=render;render=function(){baseRender();if(!unlocked)return;const body=document.querySelector('#page-body');
 if(page==='home'||page==='projects'||page==='favorites')body.querySelectorAll('.project').forEach(c=>{const i=c.querySelector('[data-detail]')?.dataset.detail;if(i!==undefined)c.insertAdjacentHTML('beforeend',`<button class="quick-peek" data-peek="projects:${i}" aria-label="Quick view project">↗</button>`)});
 if(page==='home')body.querySelectorAll('.collection-grid').forEach(grid=>{const s=grid.previousElementSibling?.querySelector('[data-act]')?.dataset.act;grid.querySelectorAll('.collection-card').forEach((c,i)=>{if(s)c.insertAdjacentHTML('beforeend',`<button class="quick-peek" data-peek="${s}:${i}" aria-label="Quick view">↗</button>`)})});
 if(sections.includes(page)&&page!=='projects')body.querySelectorAll('.listrow').forEach((c,i)=>c.insertAdjacentHTML('beforeend',`<button class="workspace-link" data-peek="${page}:${i}">Quick view ↗</button>`));
};
document.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.peek){const [s,i]=b.dataset.peek.split(':');quickView(s,+i)}if(b.dataset.studio==='undo'){const u=readLocal('arkive-undo-v1',null);if(!u||!sections.includes(u.s))return;db[u.s].splice(u.i,0,u.r);if(await persist()){writeLocal('arkive-undo-v1',null);render()}}});
// Replace the older Ctrl+K home-search shortcut with the command palette.
document.addEventListener('keydown',e=>{if(unlocked&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();e.stopImmediatePropagation();palette()}},true);
// Native selection remains fully functional; a short, non-interactive glint follows it.
let glints=[],frame=0;
function clearGlints(){glints.forEach(n=>n.remove());glints=[]}
document.addEventListener('selectionchange',()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{clearGlints();const sel=window.getSelection();if(!sel||sel.isCollapsed||!sel.rangeCount||matchMedia('(prefers-reduced-motion: reduce)').matches)return;const node=sel.anchorNode?.parentElement;if(!node||node.closest('input,textarea,[contenteditable],.route-curtain'))return;const rects=sel.getRangeAt(0).getClientRects();for(const r of rects){if(!r.width||!r.height)continue;const el=document.createElement('span');el.className='selection-glint';Object.assign(el.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});document.body.append(el);glints.push(el);el.addEventListener('animationend',()=>el.remove(),{once:true})}})});
window.addEventListener('scroll',clearGlints,{passive:true});
render();

function projectPage(p,i){
 return `<section class="project-detail">${hero(p.title+'.',p.description||'') }
 <div class="sectionhead"><span class="meta">${esc(p.type||'Project')} / ${esc(p.year||'')}</span><button class="mono textbtn" data-go="projects">← All projects</button></div>
 ${caseStudy(p)}${link(p.url,p.linkLabel)}${link(p.repository,'Repository')}
 ${db.files.filter(f=>f.project===p.title).map(f=>`<article class="listrow"><h2>${esc(f.title)}</h2><p>${esc(f.description||'')}</p>${link(f.url,f.linkLabel)}</article>`).join('')}
 </section>`;
}
