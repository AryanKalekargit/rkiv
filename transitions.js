/* Destination transfer: one glyph, instrument graphics, guaranteed route commit. */
let routeMotion=0, routeTimers=[], routeCurtain=null, pendingRoute=null;
const routeIcons={
 home:'<path d="M4 11 12 4l8 7v9h-6v-6h-4v6H4z"/>',
 projects:'<path d="M3 7h7l3 3h8v10H3zM3 7V4h7l3 3h6v3"/>',
 project:'<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 5 8-5M12 12.5V21"/>',
 files:'<path d="M6 3h9l4 4v14H6zM15 3v5h4M9 12h7M9 16h7"/>',
 timeline:'<path d="M3 12h18M8 4v16M16 4v16"/>',
 achievements:'<path d="m12 3 3 5 6 1-4 4 1 7-6-3-6 3 1-7-4-4 6-1z"/>',
 notes:'<path d="M5 4h14v16H5zM8 8h8M8 12h8M8 16h5"/>',
 favorites:'<path d="M12 20 4 12C0 6 8 2 12 8c4-6 12-2 8 4z"/>',
 admin:'<path d="M4 7h16M4 12h16M4 17h16"/><circle cx="9" cy="7" r="2"/><circle cx="15" cy="12" r="2"/>',
 inbox:'<path d="M4 13h4l2 3h4l2-3h4M5 5h14l2 8v6H3v-6z"/>',
 search:'<circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/>'
};
function transitionTo(p,commit){
 // Finish the previous navigation before replacing its overlay.
 if(pendingRoute){pendingRoute();pendingRoute=null;}
 routeTimers.forEach(clearTimeout);routeTimers=[];routeCurtain?.remove();
 const token=++routeMotion; let done=false;
 const finish=()=>{if(done)return;done=true;pendingRoute=null;try{commit()}catch(e){console.error('Navigation failed',e)} };
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){finish();return;}
 const key=p.startsWith('project:')?'project':p;
 const labels={home:'Home',projects:'Projects',files:'File archive',timeline:'Timeline',achievements:'Certifications',notes:'Notes',favorites:'Favorites',inbox:'Approval inbox',admin:'Admin studio',project:'Project detail',search:'Search'};
 const resolvedProject=key==='project'?(typeof findProjectByRef==='function'?findProjectByRef(p.slice(8)):db.projects[+p.split(':')[1]]):null;
 const title=key==='project'?(resolvedProject?.title||'Project detail'):(labels[key]||key);
 const icon=routeIcons[key]||routeIcons.projects;
 const c=document.createElement('div');routeCurtain=c;c.className='ark-transfer';c.setAttribute('aria-hidden','true');
 c.innerHTML=`<div class="transfer-art">${instrumentArt()}</div><div class="transfer-top"><span class="rkiv-mark">RKIV<span class="accent-dot">.</span> / TRANSFER</span><span>ARCHIVE LINK · ACTIVE</span></div><div class="transfer-center"><div class="transfer-glyph"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round">${icon}</svg></div><div class="transfer-title"></div></div><div class="transfer-bottom"><span>ROUTE / ${String(key).replace(/[^a-z0-9-]/gi,'').toUpperCase()}</span><span>SYNC → READY</span></div>`;
 c.querySelector('.transfer-title').textContent=title;document.body.append(c);pendingRoute=finish;
 routeTimers.push(setTimeout(()=>{if(token===routeMotion)finish()},750));
 routeTimers.push(setTimeout(()=>{if(token===routeMotion)c.classList.add('transfer-exit')},1500));
 routeTimers.push(setTimeout(()=>{if(!done)finish();c.remove();if(routeCurtain===c)routeCurtain=null},2000));
}
function instrumentArt(){
 let ticks='', traces='', nodes='';
 for(let i=0;i<72;i++){let a=i*5*Math.PI/180,r= i%6===0?171:177;let x=300+Math.cos(a)*r,y=300+Math.sin(a)*r,x2=300+Math.cos(a)*184,y2=300+Math.sin(a)*184;ticks+=`<path d="M${x.toFixed(1)} ${y.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}"/>`}
 for(let i=0;i<12;i++){let a=i*Math.PI/6, x=300+Math.cos(a)*205,y=300+Math.sin(a)*205,x2=300+Math.cos(a)*255,y2=300+Math.sin(a)*255;traces+=`<path d="M${x.toFixed(1)} ${y.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}"/>`;nodes+=`<circle cx="${x2.toFixed(1)}" cy="${y2.toFixed(1)}" r="2"/>`}
 return `<svg viewBox="0 0 600 600" fill="none" preserveAspectRatio="xMidYMid meet"><g class="instrument-ticks">${ticks}</g><g class="instrument-traces">${traces}${nodes}</g><g class="instrument-arcs"><circle cx="300" cy="300" r="195" stroke-dasharray="110 22 30 80"/><circle cx="300" cy="300" r="218" stroke-dasharray="3 14"/><path d="M300 65a235 235 0 0 1 235 235M65 300a235 235 0 0 0 235 235"/></g><g class="instrument-cross"><path d="M20 300h55m450 0h55M300 20v55m0 450v55"/></g></svg>`;
}
