/* Home-only instant search. No route changes or network requests. */
function bindHomeSearch(form){
 const trigger=form.querySelector('button'), input=form.querySelector('input');
 if(page!=='home'){form.hidden=true;return;}
 const expand=()=>{form.classList.add('expanded');trigger.setAttribute('aria-expanded','true');input.focus()};
 trigger.addEventListener('click',expand);
 form.addEventListener('submit',e=>{e.preventDefault();expand()});
 input.addEventListener('input',()=>{searchQuery=input.value;searchFilter='all';paintHomeSearch()});
 form.addEventListener('focusout',e=>{if(!form.contains(e.relatedTarget)&&!input.value){form.classList.remove('expanded');trigger.setAttribute('aria-expanded','false')}});
 form.addEventListener('keydown',e=>{if(e.key==='Escape'){input.value='';searchQuery='';searchFilter='all';paintHomeSearch();form.classList.remove('expanded');trigger.setAttribute('aria-expanded','false');trigger.focus()}});
}
function scoreEntry(r,s,q){
 const norm=x=>String(x||'').toLowerCase().normalize('NFKD').replace(/\p{M}/gu,'');
 const title=norm(r.title), type=norm(r.type), desc=norm(r.description);
 const other=norm([s,r.year,r.project,r.linkLabel,r.url,r.repository,r.stack,(r.languages||[]).join(' '),(r.frameworks||[]).join(' '),(r.topics||[]).join(' ')].join(' '));
 const terms=norm(q).trim().split(/\s+/).filter(Boolean);if(!terms.length)return 0;
 let score=0;for(const t of terms){let n=title===t?120:title.startsWith(t)?90:title.includes(t)?65:type.includes(t)?35:desc.includes(t)?20:other.includes(t)?10:0;
 if(!n){ // modest typo tolerance for title words only
  const distance=(a,b)=>{let v=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){let w=[i];for(let j=1;j<=b.length;j++)w[j]=Math.min(w[j-1]+1,v[j]+1,v[j-1]+(a[i-1]!==b[j-1]));v=w}return v[b.length]};
  if(t.length>=4&&title.split(/\W+/).some(w=>Math.abs(w.length-t.length)<=1&&distance(t,w)<=1))n=25;
 }if(!n)return 0;score+=n;}return score;
}
function paintHomeSearch(){
 if(page!=='home')return;const body=document.querySelector('#page-body');if(!body)return;
 let panel=body.querySelector('.live-search');const q=searchQuery.trim();
 if(!q){panel?.remove();body.classList.remove('search-active');body.querySelectorAll('.project').forEach(c=>{c.classList.remove('search-match','search-best');c.style.removeProperty('order')});return;}
 if(!panel){panel=document.createElement('section');panel.className='live-search';body.prepend(panel)}
 body.classList.add('search-active');
 const rows=sections.flatMap(s=>{
  const list=s==='projects'?visibleProjects():db[s];
  return list.map(r=>({s,r,i:db[s].indexOf(r),score:scoreEntry(r,s,q)}));
 }).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||a.r.title.localeCompare(b.r.title));
 const visible=rows.filter(x=>searchFilter==='all'||x.s===searchFilter);
 panel.innerHTML=`<div class="live-head"><div><div class="eyebrow">Live archive search</div><h2>Results for “${esc(q)}”</h2></div><span class="meta">${visible.length} matches</span></div><div class="live-filters" aria-label="Filter search results">${['all',...sections].map(s=>`<button type="button" data-live-filter="${s}" aria-pressed="${s===searchFilter}">${s}</button>`).join('')}</div><div class="live-results">${visible.length?visible.map(({s,r,i},n)=>`<button class="live-hit" data-hit="${s}:${i}"><span class="meta">${esc(s)}${n===0?' / Best match':''}</span><strong>${esc(r.title)}</strong><span class="live-desc">${esc(r.type||r.description||'')}</span><span aria-hidden="true">↗</span></button>`).join(''):'<p class="notice">No matching entries in this category.</p>'}</div>`;
 // Rank the existing home cards too; nonmatches stay visible but subdued.
 const projectRows=rows.filter(x=>x.s==='projects');
 body.querySelectorAll('.projects .project').forEach(c=>{const i=Number(c.querySelector('[data-detail]')?.dataset.detail);const rank=projectRows.findIndex(x=>x.i===i);c.classList.toggle('search-match',rank>=0);c.classList.toggle('search-best',rank===0);c.style.order=rank>=0?rank:projectRows.length+i;});
 panel.querySelectorAll('[data-live-filter]').forEach(b=>{b.addEventListener('pointerenter',()=>body.dataset.preview=b.dataset.liveFilter);b.addEventListener('pointerleave',()=>delete body.dataset.preview);b.addEventListener('focus',()=>body.dataset.preview=b.dataset.liveFilter);b.addEventListener('blur',()=>delete body.dataset.preview)});
 panel.querySelectorAll('[data-live-filter]').forEach(b=>b.addEventListener('click',()=>{searchFilter=b.dataset.liveFilter;paintHomeSearch();panel.querySelector(`[data-live-filter="${searchFilter}"]`)?.focus()}));
}
