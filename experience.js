/* RKIV 05.6 — architectural motion and workspace. */
(function(){
 const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
 const recentKey='rkiv-recent-v1';
 migrateStorageKey(recentKey,'arkive-recent-v1');
 // Autosize descriptions, starting at exactly one line.
 function size(t){t.style.height='0px';t.style.height=(t.scrollHeight+2)+'px'}
 const observer=new MutationObserver(()=>document.querySelectorAll('#editform textarea[name="description"]').forEach(t=>{if(t.dataset.sized)return;t.dataset.sized='1';size(t);t.addEventListener('input',()=>size(t));}));
 observer.observe(document.body,{childList:true,subtree:true});
 window.addEventListener('resize',()=>document.querySelectorAll('#editform textarea[name="description"]').forEach(size));
 // A warm amber marker sweep, while retaining native selection and copy.
 let last='';
 document.addEventListener('selectionchange',()=>{
  const s=getSelection();if(!s||s.isCollapsed){last='';return}
  const n=s.anchorNode?.parentElement;if(!n||n.closest('input,textarea,[contenteditable],.ark-intro')||reduced())return;
  const str=s.toString();if(str===last)return;last=str;
  document.querySelectorAll('.marker-sweep').forEach(x=>x.remove());
  if(!s.rangeCount)return;
  for(const r of s.getRangeAt(0).getClientRects()){
   if(!r.width||!r.height)continue;
   const el=document.createElement('i');el.className='marker-sweep';
   Object.assign(el.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});
   document.body.append(el);el.addEventListener('animationend',()=>el.remove(),{once:true});
  }
 });
 document.addEventListener('scroll',()=>document.querySelectorAll('.marker-sweep').forEach(x=>x.remove()),true);
 // Record actual recently opened entries; never store the text selection.
 document.addEventListener('click',e=>{
  const b=e.target.closest('[data-detail],[data-peek],[data-hit]');
  if(!b||!unlocked)return;
  let key=b.dataset.detail!==undefined?'projects:'+b.dataset.detail:b.dataset.peek||b.dataset.hit;
  if(!key)return;
  let a=readLocal(recentKey,[]);
  writeLocal(recentKey,[key,...a.filter(x=>x!==key)].slice(0,8));
 });
 // Linked archive graph uses explicit project associations, not inferred relationships.
 const priorRender=render;
 render=function(){
  priorRender();if(!unlocked||previewPublic||page!=='home')return;
  const body=document.querySelector('#page-body');if(!body)return;
  const approved=visibleProjects();
  if(!approved.length)return;
  const graph=document.createElement('section');graph.className='archive-map';
  graph.innerHTML='<div class="sectionhead"><h2>Archive connections</h2><span class="meta">Linked files</span></div>'+approved.map(p=>{
   const i=db.projects.indexOf(p);
   const files=db.files.filter(f=>f.project===p.title);
   return `<div class="connection-row"><button data-peek="projects:${i}">${esc(p.title)}</button><span aria-hidden="true">${files.length?'───':'·'}</span><div>${files.length?files.map(f=>`<button data-peek="files:${db.files.indexOf(f)}">${esc(f.title)}</button>`).join(''):'<small>No linked files</small>'}</div></div>`;
  }).join('');
  body.append(graph);
 };
})();
