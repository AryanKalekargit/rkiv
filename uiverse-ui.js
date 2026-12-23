
/* ARKIVE integration. Original Uiverse credits and MIT notices: uiverse.css. */
function enhanceUI(root) {
  // Original Uiverse checkbox / heart, one unique control per project.
  root.querySelectorAll('button[data-fav]').forEach(old=>{
    const i=old.dataset.fav, wrap=document.createElement('span');
    wrap.className='uv-heart';
    wrap.innerHTML=uvTemplates.heart;
    const input=wrap.querySelector('input'), label=wrap.querySelector('label');
    input.id='uv-heart-'+i; label.htmlFor=input.id;
    input.checked=old.getAttribute('aria-pressed')==='true';
    input.setAttribute('aria-label','Favorite '+db.projects[+i].title);
    wrap.querySelector('.one').textContent='0';
    wrap.querySelector('.two').textContent='1';
    wrap.querySelector('.like-text').textContent='Likes';
    input.addEventListener('change',()=>{
      const p=db.projects[+i], k=favKey(p);
      let f=favorites().filter(x=>x!==k);
      if(input.checked) f.push(k);
      try{localStorage.setItem('arkive-favorites',JSON.stringify(f))}catch{}
    });
    old.replaceWith(wrap);
  });
  // Restore the previous animated navigation toggle and panel.
  const searchForm=root.querySelector('.quick-search');
  if(searchForm) bindHomeSearch(searchForm);
  const nav=root.querySelector('.nav');
  if(nav){
    nav.addEventListener('wheel',e=>{const item=e.target.closest('button');if(item){nav.querySelectorAll('button').forEach(b=>b.classList.toggle('nav-focus',b===item))}},{passive:true});
    nav.addEventListener('pointermove',e=>{const item=e.target.closest('button');nav.querySelectorAll('.nav-focus').forEach(b=>{if(b!==item)b.classList.remove('nav-focus')})});
    nav.addEventListener('pointerleave',()=>nav.querySelectorAll('.nav-focus').forEach(b=>b.classList.remove('nav-focus')));
  }
  // Floating staggered labels, with the original per-letter timing.
  root.querySelectorAll('input#password, #editform input:not([type=file]), #editform textarea').forEach(input=>{
    if(input.closest('.uv-input'))return;
    const field=input.closest('.field');
    const label=input.getAttribute('aria-label')||field?.firstChild?.textContent?.trim()||input.closest('label')?.firstChild?.textContent?.trim()||input.placeholder||input.name||'Value';
    if(field){[...field.childNodes].filter(n=>n.nodeType===3).forEach(n=>n.remove());}
    const wrap=document.createElement('span');wrap.className='uv-input';
    wrap.innerHTML='<span class="form-control"></span>';
    const control=wrap.firstElementChild;
    input.replaceWith(wrap);control.append(input);
    input.placeholder=' ';input.setAttribute('aria-label',label);
    const lab=document.createElement('label');
    if(!input.id)input.id='uv-field-'+input.name; lab.htmlFor=input.id;
    [...label].forEach((ch,i)=>{const s=document.createElement('span');s.style.transitionDelay=(i*50)+'ms';s.textContent=ch===' '?'\u00a0':ch;lab.append(s)});
    control.append(lab);
  });

}
