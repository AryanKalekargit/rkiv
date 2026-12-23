/* RKIV 05.6 — shared motion lifecycle. */
(function(){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const ease='cubic-bezier(.16,1,.3,1)';
 let observer, introCleanup=null, routeToken=0;
 const top=document.createElement('button');top.type='button';top.className='ark-backtop';top.setAttribute('aria-label','Back to top');top.title='Back to top';
 top.innerHTML='<svg class="ark-backtop-icon" viewBox="0 0 384 512" aria-hidden="true"><path d="M214.6 41.4c-12.5-12.5-32.8-12.5-45.3 0l-160 160c-12.5 12.5-12.5 32.8 0 45.3s32.8 12.5 45.3 0L160 141.2V448c0 17.7 14.3 32 32 32s32-14.3 32-32V141.2L329.4 246.6c12.5 12.5 32.8 12.5 45.3 0s12.5-32.8 0-45.3l-160-160z"/></svg><span>Back to Top</span>';
 document.body.append(top);
 function updateTop(){const show=unlocked&&window.scrollY>450;top.classList.toggle('is-visible',show);top.tabIndex=show?0:-1;top.setAttribute('aria-hidden',String(!show))}
 window.addEventListener('scroll',updateTop,{passive:true});top.onclick=()=>window.scrollTo({top:0,behavior:reduced.matches?'instant':'smooth'});
 function reveals(){observer?.disconnect();if(reduced.matches||!('IntersectionObserver'in window))return;
  observer=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('motion-visible');observer.unobserve(e.target)}}),{threshold:0,rootMargin:'0px 0px 20px 0px'});
  document.querySelectorAll('#page-body .hero, #page-body .sectionhead, #page-body .project, #page-body .collection-card, #page-body .archive-card, #page-body .listrow, #page-body .archive-map, #page-body .project-detail, #page-body .case-study, #page-body .notice, #page-body .resource, #page-body .search-page, #page-body .toolbar, #page-body .draft-card, #page-body .source-card, #page-body .profile-meta, #page-body .dev-history, #page-body .history-item').forEach((el,i)=>{el.classList.add('motion-reveal');el.style.setProperty('--motion-delay',Math.min(i%3,2)*80+'ms');observer.observe(el)});
 }
 const oldRender=render;render=function(){oldRender();if(!unlocked){introCleanup?.();observer?.disconnect()}else reveals();updateTop()};
 // Restore the original architectural opening reveal; no shared giant logo.
 function intro(){
  if(reduced.matches)return;
  const o=document.createElement('div');o.className='ark-intro';o.setAttribute('aria-hidden','true');
  o.innerHTML='<div class="intro-grid-v2"></div><div class="intro-scan-v2"></div><div class="intro-meta"><span class="rkiv-mark">RKIV<span class="accent-dot">.</span> / SYSTEM</span><span>PRIVATE ARCHIVE</span></div><div class="intro-core"><div class="intro-orbit"></div><div class="intro-word">RKIV<span class="accent-dot">.</span></div><div class="intro-caption">PERSONAL DIGITAL ARCHIVE</div></div><div class="intro-foot"><span>INITIALIZING</span><div class="intro-progress"><b></b></div><span class="intro-percent">000%</span></div>';
  document.body.append(o);window.mountIntroTelemetry?.();let start=performance.now(),frame;
  const pctEl=o.querySelector('.intro-percent');
  function tick(now){if(!o.isConnected)return;let t=Math.min(1,(now-start)/2100);let pct=t<=0.7?(t/0.7)*95:95+((t-0.7)/0.3)*5;pctEl.textContent=String(Math.floor(pct)).padStart(3,'0')+'%';if(t<1)frame=requestAnimationFrame(tick)}frame=requestAnimationFrame(tick);
  const exit=setTimeout(()=>o.classList.add('intro-out'),2100),end=setTimeout(clean,2800);
  function clean(){clearTimeout(exit);clearTimeout(end);cancelAnimationFrame(frame);o.remove();introCleanup=null}introCleanup=clean;
 }

 // Run on every document entry, including refresh, before the gateway is usable.
 render();
 intro();
})();
