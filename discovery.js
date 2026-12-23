/* rkiv. 05.6 — Project Discovery System, Profile Generator, Share Target & Proxy Client.
 * Supports Server-Side Proxy (/api/discover/*) on Vercel AND local session-only fallback.
 */
(function(){
 const prefsKey='rkiv-discovery-prefs-v1';
 const pendingShareKey='rkiv-pending-share-v1';
 const tokenKeys={github:'rkiv-tok-github',vercel:'rkiv-tok-vercel',drive:'rkiv-tok-drive'};
 const editableFields=['title','type','year','description','problem','solution','stack','challenges','milestones','repository','url','linkLabel'];
 let inboxTab='drafts';
 let lastSyncSummary=null;
 let syncBusy=false;
 let proxyStatus={checked:false,available:false,serverAuthEnabled:false,authorized:false,providers:{github:false,vercel:false,drive:false},githubUsername:''};

 function getPrefs(){
  try{return JSON.parse(localStorage.getItem(prefsKey)||'{}')||{}}catch{return {}}
 }
 function savePrefs(p){
  try{localStorage.setItem(prefsKey,JSON.stringify(p))}catch{}
 }
 function getToken(provider){
  try{return sessionStorage.getItem(tokenKeys[provider])||''}catch{return ''}
 }
 function setToken(provider,val){
  try{
   const clean=String(val||'').trim();
   if(clean)sessionStorage.setItem(tokenKeys[provider],clean);
   else sessionStorage.removeItem(tokenKeys[provider]);
  }catch{}
 }
 window.rkivClearDiscoveryTokens=function(){
  Object.values(tokenKeys).forEach(k=>{try{sessionStorage.removeItem(k)}catch{}});
 };

 async function refreshProxyStatus(force=false){
  if(proxyStatus.checked&&!force)return proxyStatus;
  if(typeof fetch!=='function'){proxyStatus.checked=true;return proxyStatus;}
  try{
   const res=await fetch('/api/discover/status',{credentials:'same-origin'});
   if(res.ok){
    const d=await res.json();
    if(d&&d.available){
     proxyStatus={checked:true,available:true,serverAuthEnabled:Boolean(d.serverAuthEnabled),authorized:Boolean(d.authorized),providers:d.providers||{github:false,vercel:false,drive:false},githubUsername:d.githubUsername||''};
     return proxyStatus;
    }
   }
  }catch{}
  proxyStatus={checked:true,available:false,serverAuthEnabled:false,authorized:false,providers:{github:false,vercel:false,drive:false},githubUsername:''};
  return proxyStatus;
 }

 // ---------- Normalization & Deduplication ----------
 function normUrl(raw){
  const u=safeUrl(raw);if(!u)return '';
  try{
   const parsed=new URL(u);
   return (parsed.hostname+parsed.pathname).toLowerCase().replace(/^www\./,'').replace(/\.git$/,'').replace(/\/+$/,'');
  }catch{return ''}
 }
 function normRepoKey(raw){
  const s=String(raw||'').trim().toLowerCase().replace(/^https?:\/\/github\.com\//,'').replace(/\.git$/,'').replace(/^\/+|\/+$/g,'');
  return /^[a-z0-9_.-]+\/[a-z0-9_.-]+$/.test(s)?s:'';
 }
 function humanizeName(name){
  const cleaned=String(name||'').trim().replace(/[-_]+/g,' ').replace(/\s+/g,' ');
  if(!cleaned)return '';
  return cleaned.replace(/\b\w/g,c=>c.toUpperCase());
 }
 function computeNeedsReview(p){
  const missing=[];
  if(!String(p.description||'').trim())missing.push('description');
  if(!String(p.type||'').trim())missing.push('type');
  if(!String(p.stack||'').trim()&&!(p.languages||[]).length&&!(p.frameworks||[]).length)missing.push('stack');
  if(!String(p.repository||p.github||'').trim())missing.push('repository');
  if(!String(p.url||'').trim())missing.push('live URL');
  return missing;
 }
 window.computeNeedsReview=computeNeedsReview;

 function sourceSignature(src){
  return {
   provider:String(src.provider||'custom').toLowerCase(),
   externalId:String(src.externalId||src.url||src.name||'').trim(),
   repoKey:normRepoKey(src.repoKey||''),
   url:normUrl(src.url||''),
   title:slugify(src.name||src.title||'')
  };
 }
 function isRejected(src){
  const list=Array.isArray(db.rejected)?db.rejected:[];
  const sig=sourceSignature(src);
  return list.some(r=>
   (r.provider===sig.provider&&r.externalId&&r.externalId===sig.externalId)
   ||(sig.repoKey&&r.repoKey&&r.repoKey===sig.repoKey)
   ||(sig.url&&r.url&&r.url===sig.url)
  );
 }
 function projectRepoKeys(p){
  const keys=new Set();
  const r=normRepoKey(p.repository||p.github||'');if(r)keys.add(r);
  (p.sources||[]).forEach(s=>{const k=normRepoKey(s.repoKey||s.url||'');if(k)keys.add(k)});
  return keys;
 }
 function projectUrls(p){
  const urls=new Set();
  [p.repository,p.github,p.url].forEach(u=>{const n=normUrl(u);if(n)urls.add(n)});
  (p.sources||[]).forEach(s=>{const n=normUrl(s.url);if(n)urls.add(n)});
  return urls;
 }
 function findMatchingProject(candidate){
  const src=candidate.source;
  const sig=sourceSignature(src);
  const candRepo=sig.repoKey||normRepoKey(candidate.fields.repository||'');
  const candUrls=new Set([sig.url,normUrl(candidate.fields.repository),normUrl(candidate.fields.url)].filter(Boolean));
  const candSlug=slugify(candidate.fields.title||src.name||'');

  let hit=db.projects.find(p=>(p.sources||[]).some(s=>s.provider===sig.provider&&s.externalId===sig.externalId));
  if(hit)return {project:hit,reason:`Matched existing ${sig.provider} source`};
  if(candRepo){
   hit=db.projects.find(p=>projectRepoKeys(p).has(candRepo));
   if(hit)return {project:hit,reason:`Matched repository ${candRepo}`};
  }
  if(candUrls.size){
   hit=db.projects.find(p=>{const u=projectUrls(p);for(const c of candUrls){if(u.has(c))return true}return false});
   if(hit)return {project:hit,reason:'Matched existing URL'};
  }
  if(candSlug&&candSlug!=='project'){
   hit=db.projects.find(p=>slugify(p.title)===candSlug);
   if(hit)return {project:hit,reason:`Matched project name “${hit.title}”`};
  }
  return null;
 }

 // ---------- Profile Generation & Manual-Edit Preservation ----------
 function normalizeCandidate(raw){
  const provider=String(raw.provider||'custom').toLowerCase();
  const repoKey=normRepoKey(raw.repoKey||raw.repository||'');
  const repoUrl=safeUrl(raw.repository||(repoKey?'https://github.com/'+repoKey:''));
  const liveUrl=safeUrl(raw.url||raw.liveUrl||'');
  const createdAt=typeof raw.createdAt==='string'?raw.createdAt:'';
  const updatedAt=typeof raw.updatedAt==='string'?raw.updatedAt:'';
  const year=(updatedAt||createdAt).slice(0,4)||String(raw.year||'');
  const languages=Array.isArray(raw.languages)?raw.languages.filter(x=>typeof x==='string'&&x.trim()):[];
  const frameworks=Array.isArray(raw.frameworks)?raw.frameworks.filter(x=>typeof x==='string'&&x.trim()):[];
  const topics=Array.isArray(raw.topics)?raw.topics.filter(x=>typeof x==='string'&&x.trim()):[];
  const stackParts=[...new Set([...frameworks,...languages])];
  const title=String(raw.title||humanizeName(raw.name||'')).trim();
  const source={
   provider,
   externalId:String(raw.externalId||raw.id||raw.url||raw.name||title).trim(),
   name:String(raw.name||title).trim(),
   url:safeUrl(raw.sourceUrl||raw.url||repoUrl||''),
   repoKey,
   syncedAt:new Date().toISOString()
  };
  const fields={
   title,
   type:String(raw.type||'').trim(),
   year,
   description:String(raw.description||'').trim(),
   stack:String(raw.stack||stackParts.join(', ')).trim(),
   repository:repoUrl,
   url:liveUrl,
   linkLabel:liveUrl?(String(raw.linkLabel||'').trim()||(provider==='vercel'?'Live deployment':provider==='drive'?'Drive document':'Open link')):''
  };
  const meta={
   languages,
   frameworks,
   topics,
   readme:typeof raw.readme==='string'?raw.readme.slice(0,2500):'',
   statusLabel:String(raw.statusLabel||'').trim(),
   createdAt,
   updatedAt,
   previewImage:safeUrl(raw.previewImage||'')
  };
  return {source,fields,meta};
 }
 function buildDraftProfile(cand,matchNote=''){
  const draft={
   id:genId('draft'),
   status:'draft',
   visibility:'private',
   title:cand.fields.title||cand.source.name||'Untitled project',
   type:cand.fields.type,
   year:cand.fields.year,
   description:cand.fields.description,
   stack:cand.fields.stack,
   repository:cand.fields.repository,
   url:cand.fields.url,
   linkLabel:cand.fields.linkLabel,
   sources:[cand.source],
   imported:{...cand.fields,languages:cand.meta.languages,frameworks:cand.meta.frameworks,topics:cand.meta.topics},
   manualFields:[],
   languages:cand.meta.languages,
   frameworks:cand.meta.frameworks,
   topics:cand.meta.topics,
   readme:cand.meta.readme,
   statusLabel:cand.meta.statusLabel,
   createdAt:cand.meta.createdAt,
   updatedAt:cand.meta.updatedAt||new Date().toISOString(),
   previewImage:cand.meta.previewImage,
   matchNote
  };
  draft.needsReview=computeNeedsReview(draft);
  return draft;
 }
 function mergeIntoProject(existing,cand,reason=''){
  const manual=new Set(Array.isArray(existing.manualFields)?existing.manualFields:[]);
  const sources=Array.isArray(existing.sources)?[...existing.sources]:[];
  const srcIdx=sources.findIndex(s=>s.provider===cand.source.provider&&s.externalId===cand.source.externalId);
  const sameSourceUpdate=srcIdx>=0;
  if(sameSourceUpdate)sources[srcIdx]=cand.source;
  else sources.push(cand.source);

  const imported={...(existing.imported||{})};
  for(const [k,v] of Object.entries(cand.fields)){if(v)imported[k]=v;}
  if(cand.meta.languages.length)imported.languages=[...new Set([...(imported.languages||[]),...cand.meta.languages])];
  if(cand.meta.frameworks.length)imported.frameworks=[...new Set([...(imported.frameworks||[]),...cand.meta.frameworks])];
  if(cand.meta.topics.length)imported.topics=[...new Set([...(imported.topics||[]),...cand.meta.topics])];

  let updatedFields=[];
  const next={...existing,sources,imported};
  for(const k of editableFields){
   const incoming=cand.fields[k];
   if(!incoming||manual.has(k))continue;
   const current=String(existing[k]??'').trim();
   if(!current||(sameSourceUpdate&&current!==incoming)){
    next[k]=incoming;
    updatedFields.push(k);
   }
  }
  if(cand.meta.languages.length)next.languages=[...new Set([...(existing.languages||[]),...cand.meta.languages])];
  if(cand.meta.frameworks.length)next.frameworks=[...new Set([...(existing.frameworks||[]),...cand.meta.frameworks])];
  if(cand.meta.topics.length)next.topics=[...new Set([...(existing.topics||[]),...cand.meta.topics])];
  if(cand.meta.readme&&(!existing.readme||sameSourceUpdate))next.readme=cand.meta.readme;
  if(cand.meta.statusLabel&&!manual.has('statusLabel'))next.statusLabel=cand.meta.statusLabel;
  if(cand.meta.createdAt&&!existing.createdAt)next.createdAt=cand.meta.createdAt;
  if(cand.meta.updatedAt)next.updatedAt=cand.meta.updatedAt;
  if(cand.meta.previewImage&&!existing.previewImage)next.previewImage=cand.meta.previewImage;
  if(reason&&existing.status==='draft')next.matchNote=reason;
  next.needsReview=computeNeedsReview(next);
  return {merged:next,updatedFields,addedSource:!sameSourceUpdate};
 }

 function ingestCandidates(rawItems){
  const summary={discovered:rawItems.length,created:0,merged:0,skippedRejected:0,unchanged:0};
  for(const raw of rawItems){
   const cand=normalizeCandidate(raw);
   if(!cand.source.externalId||!cand.fields.title)continue;
   if(isRejected(cand.source)){summary.skippedRejected++;continue;}
   const match=findMatchingProject(cand);
   if(match){
    const idx=db.projects.indexOf(match.project);
    const {merged,updatedFields,addedSource}=mergeIntoProject(match.project,cand,match.reason);
    db.projects[idx]=merged;
    if(addedSource||updatedFields.length)summary.merged++;
    else summary.unchanged++;
   }else{
    db.projects.push(buildDraftProfile(cand,`Discovered via ${cand.source.provider}`));
    summary.created++;
   }
  }
  return summary;
 }

 // ---------- Quick URL & PWA Share Target Parsing ----------
 function candidateFromSharedUrl(rawUrl,sharedTitle=''){
  const cleanUrl=safeUrl(rawUrl);
  if(!cleanUrl)throw Error('Enter a valid http or https URL (GitHub, Vercel, or Google Drive).');
  const u=new URL(cleanUrl);
  const host=u.hostname.toLowerCase().replace(/^www\./,'');
  const parts=u.pathname.split('/').filter(Boolean);
  if(host==='github.com'&&parts.length>=2){
   const repoKey=`${parts[0]}/${parts[1].replace(/\.git$/,'')}`;
   return {
    provider:'github',
    externalId:repoKey.toLowerCase(),
    name:parts[1].replace(/\.git$/,''),
    title:sharedTitle||humanizeName(parts[1].replace(/\.git$/,'')),
    repoKey,
    repository:`https://github.com/${repoKey}`,
    sourceUrl:cleanUrl,
    year:String(new Date().getFullYear())
   };
  }
  if(host.endsWith('.vercel.app')||host==='vercel.com'){
   const slug=host.endsWith('.vercel.app')?host.split('.')[0]:(parts[1]||parts[0]||'vercel-project');
   return {
    provider:'vercel',
    externalId:host.endsWith('.vercel.app')?host:cleanUrl,
    name:slug,
    title:sharedTitle||humanizeName(slug),
    url:cleanUrl,
    sourceUrl:cleanUrl,
    linkLabel:'Live deployment',
    year:String(new Date().getFullYear())
   };
  }
  if(host==='drive.google.com'||host==='docs.google.com'){
   const driveId=(u.searchParams.get('id')||parts[parts.indexOf('d')+1]||parts[parts.indexOf('folders')+1]||cleanUrl);
   const name=sharedTitle||'Shared Drive Project';
   return {
    provider:'drive',
    externalId:String(driveId),
    name,
    title:name,
    type:'Documentation',
    url:cleanUrl,
    sourceUrl:cleanUrl,
    linkLabel:'Drive item',
    year:String(new Date().getFullYear())
   };
  }
  const fallbackName=sharedTitle||humanizeName(parts[parts.length-1]||host);
  return {
   provider:'custom',
   externalId:cleanUrl,
   name:fallbackName,
   title:fallbackName,
   url:cleanUrl,
   sourceUrl:cleanUrl,
   linkLabel:'Open link',
   year:String(new Date().getFullYear())
  };
 }

 function extractUrlFromShareParams(sp){
  const direct=safeUrl(sp.get('url')||'');
  if(direct)return direct;
  const text=sp.get('text')||'';
  const match=text.match(/https?:\/\/[^\s<>"']+/i);
  return match?safeUrl(match[0]):'';
 }

 function captureIncomingShare(){
  if(typeof location==='undefined'||!location.search)return;
  const sp=new URLSearchParams(location.search);
  const url=extractUrlFromShareParams(sp);
  const title=(sp.get('title')||'').trim();
  const isShare=sp.has('share-target')||Boolean(url);
  if(!isShare||!url)return;
  const payload={url,title,receivedAt:new Date().toISOString()};
  try{
   const cleanUrl=location.pathname+(location.hash||'');
   if(typeof history!=='undefined'&&history.replaceState)history.replaceState(history.state,'',cleanUrl);
  }catch{}
  if(unlocked){
   try{
    const cand=candidateFromSharedUrl(payload.url,payload.title);
    const summary=ingestCandidates([cand]);
    lastSyncSummary={...summary,errors:[],running:false,time:new Date().toISOString(),source:'share'};
    persist();
    inboxTab='drafts';
    page='inbox';
    if(typeof window.rkivToast==='function')window.rkivToast('Captured shared link into Approval Inbox');
   }catch{}
  }else{
   try{sessionStorage.setItem(pendingShareKey,JSON.stringify(payload))}catch{}
  }
 }
 window.rkivHasPendingShare=function(){
  try{return Boolean(sessionStorage.getItem(pendingShareKey))}catch{return false}
 };
 window.rkivConsumePendingShare=function(){
  try{
   const raw=sessionStorage.getItem(pendingShareKey);
   if(!raw)return false;
   sessionStorage.removeItem(pendingShareKey);
   const payload=JSON.parse(raw);
   const cand=candidateFromSharedUrl(payload.url,payload.title);
   const summary=ingestCandidates([cand]);
   lastSyncSummary={...summary,errors:[],running:false,time:new Date().toISOString(),source:'share'};
   persist();
   inboxTab='drafts';
   return true;
  }catch{return false}
 };

 // ---------- Provider Fetch Adapters (Proxy-first, Local fallback) ----------
 async function fetchViaProxy(endpoint,query={}){
  const qs=new URLSearchParams(Object.entries(query).filter(([,v])=>v!==''&&v!==undefined));
  const url=`/api/discover/${endpoint}${qs.toString()?'?'+qs.toString():''}`;
  const res=await fetch(url,{credentials:'same-origin'});
  if(!res.ok){
   let msg=`Proxy error (${res.status})`;
   try{const err=await res.json();if(err?.error)msg=err.error;}catch{}
   throw Error(msg);
  }
  return res.json();
 }

 async function fetchGitHubProjects({username='',token='',skipForks=true}={}){
  const st=await refreshProxyStatus();
  if(st.available&&st.providers.github&&!token){
   const data=await fetchViaProxy('github',{username,skipForks:skipForks?'1':'0'});
   return Array.isArray(data.items)?data.items:[];
  }
  const headers={'Accept':'application/vnd.github+json'};
  if(token)headers['Authorization']='Bearer '+token;
  let url='';
  if(token&&!username)url='https://api.github.com/user/repos?per_page=50&sort=updated';
  else if(username)url=`https://api.github.com/users/${encodeURIComponent(username.trim())}/repos?per_page=50&sort=updated`;
  else throw Error('Enter a GitHub username/token or configure GITHUB_TOKEN in Vercel.');
  const res=await fetch(url,{headers});
  if(!res.ok)throw Error(`GitHub API error (${res.status}). Check username or token permissions.`);
  const repos=await res.json();
  if(!Array.isArray(repos))throw Error('Unexpected GitHub response.');
  const out=[];
  for(const r of repos){
   if(skipForks&&r.fork)continue;
   let languages=r.language?[r.language]:[];
   let readme='';
   if(out.length<20){
    try{
     const lr=await fetch(r.languages_url,{headers});
     if(lr.ok){const ld=await lr.json();const keys=Object.keys(ld);if(keys.length)languages=keys.slice(0,8);}
    }catch{}
    try{
     const rr=await fetch(`https://api.github.com/repos/${r.full_name}/readme`,{headers:{...headers,'Accept':'application/vnd.github.raw+json'}});
     if(rr.ok)readme=(await rr.text()).slice(0,2500);
    }catch{}
   }
   out.push({
    provider:'github',
    externalId:String(r.id),
    name:r.name,
    repoKey:r.full_name,
    repository:r.html_url,
    sourceUrl:r.html_url,
    url:r.homepage||'',
    linkLabel:r.homepage?'Live site':'',
    description:r.description||'',
    languages,
    topics:Array.isArray(r.topics)?r.topics:[],
    statusLabel:r.archived?'Archived':(r.private?'Private repo':'Public repo'),
    createdAt:r.created_at||'',
    updatedAt:r.updated_at||''
   });
   if(readme)out[out.length-1].readme=readme;
  }
  return out;
 }

 async function fetchVercelProjects({token='',teamId=''}={}){
  const st=await refreshProxyStatus();
  if(st.available&&st.providers.vercel&&!token){
   const data=await fetchViaProxy('vercel',{teamId});
   return Array.isArray(data.items)?data.items:[];
  }
  if(!token)throw Error('Enter a read-only Vercel token or configure VERCEL_TOKEN in Vercel.');
  const qs=new URLSearchParams({limit:'50'});
  if(teamId.trim())qs.set('teamId',teamId.trim());
  const res=await fetch(`https://api.vercel.com/v9/projects?${qs.toString()}`,{
   headers:{'Authorization':'Bearer '+token}
  });
  if(!res.ok)throw Error(`Vercel API error (${res.status}). Check token and team ID.`);
  const data=await res.json();
  const list=Array.isArray(data.projects)?data.projects:[];
  return list.map(p=>{
   const alias=p.targets?.production?.alias?.[0]||p.latestDeployments?.[0]?.url||'';
   const liveUrl=alias?(alias.startsWith('http')?alias:'https://'+alias):'';
   const linkObj=p.link||{};
   const repoKey=(linkObj.org&&linkObj.repo)?`${linkObj.org}/${linkObj.repo}`:'';
   const repoUrl=linkObj.type==='github'&&repoKey?`https://github.com/${repoKey}`:'';
   return {
    provider:'vercel',
    externalId:String(p.id),
    name:p.name,
    repoKey,
    repository:repoUrl,
    url:liveUrl,
    sourceUrl:`https://vercel.com/dashboard`,
    linkLabel:'Live deployment',
    frameworks:p.framework?[p.framework]:[],
    statusLabel:p.latestDeployments?.[0]?.readyState||'Connected',
    createdAt:p.createdAt?new Date(p.createdAt).toISOString():'',
    updatedAt:p.updatedAt?new Date(p.updatedAt).toISOString():''
   };
  });
 }

 async function fetchDriveProjects({token='',folderId=''}={}){
  const st=await refreshProxyStatus();
  if(st.available&&st.providers.drive&&!token){
   const data=await fetchViaProxy('drive',{folderId});
   return Array.isArray(data.items)?data.items:[];
  }
  if(!token)throw Error('Enter a Google Drive OAuth token or configure GOOGLE_DRIVE_TOKEN / OAuth env vars in Vercel.');
  const qParts=['trashed = false'];
  if(folderId.trim()){
   const safeFolder=folderId.trim().replace(/[^a-zA-Z0-9_-]/g,'');
   qParts.push(`'${safeFolder}' in parents`);
  }else{
   qParts.push("mimeType = 'application/vnd.google-apps.folder'");
  }
  const qs=new URLSearchParams({
   q:qParts.join(' and '),
   pageSize:'50',
   fields:'files(id,name,description,mimeType,webViewLink,createdTime,modifiedTime)'
  });
  const res=await fetch(`https://www.googleapis.com/drive/v3/files?${qs.toString()}`,{
   headers:{'Authorization':'Bearer '+token}
  });
  if(!res.ok)throw Error(`Google Drive API error (${res.status}). Ensure token has drive.readonly scope.`);
  const data=await res.json();
  const files=Array.isArray(data.files)?data.files:[];
  return files.map(f=>({
   provider:'drive',
   externalId:String(f.id),
   name:f.name,
   description:f.description||'',
   type:f.mimeType==='application/vnd.google-apps.folder'?'Project folder':'Documentation',
   url:f.webViewLink||'',
   sourceUrl:f.webViewLink||'',
   linkLabel:'Drive item',
   createdAt:f.createdTime||'',
   updatedAt:f.modifiedTime||''
  }));
 }

 async function syncGitHubHistory(projectId){
  const p=findProjectByRef(projectId);if(!p)return;
  const repoKey=normRepoKey(p.repository||p.github||(p.sources||[]).find(s=>s.repoKey)?.repoKey||'');
  if(!repoKey){alert('No GitHub repository URL linked to this project.');return;}
  loading(true);
  let changelog=[];
  try{
   const st=await refreshProxyStatus();
   if(st.available&&st.providers.github){
    const d=await fetchViaProxy('github-history',{repo:repoKey});
    changelog=Array.isArray(d.items)?d.items:[];
   }else{
    const tok=getToken('github');
    const headers={'Accept':'application/vnd.github+json'};
    if(tok)headers['Authorization']='Bearer '+tok;
    const [cRes,rRes]=await Promise.all([
     fetch(`https://api.github.com/repos/${repoKey}/commits?per_page=8`,{headers}),
     fetch(`https://api.github.com/repos/${repoKey}/releases?per_page=5`,{headers})
    ]);
    if(!cRes.ok)throw Error(`GitHub history error (${cRes.status})`);
    const commits=await cRes.json();
    const releases=rRes.ok?await rRes.json():[];
    const relItems=(Array.isArray(releases)?releases:[]).map(rel=>({
     kind:'Release',
     title:rel.name||rel.tag_name||'Release',
     date:rel.published_at||rel.created_at||'',
     sha:rel.tag_name||'',
     author:rel.author?.login||'',
     url:rel.html_url||''
    }));
    const comItems=(Array.isArray(commits)?commits:[]).map(c=>({
     kind:'Commit',
     title:(c.commit?.message||'Commit').split('\n')[0].slice(0,120),
     date:c.commit?.author?.date||'',
     sha:String(c.sha||'').slice(0,7),
     author:c.commit?.author?.name||c.author?.login||'',
     url:c.html_url||''
    }));
    changelog=[...relItems,...comItems].sort((a,b)=>String(b.date).localeCompare(String(a.date))).slice(0,12);
   }
   const idx=db.projects.indexOf(p);
   db.projects[idx]={...db.projects[idx],changelog,updatedAt:new Date().toISOString()};
   if(await persist()){
    if(typeof window.rkivToast==='function')window.rkivToast(`Synced ${changelog.length} GitHub history entries`);
    render();
   }
  }catch(e){
   alert('History sync failed: '+e.message);
  }finally{
   loading(false);
  }
 }

 // ---------- Approval & Sync Actions ----------
 async function approveDraft(id){
  const idx=db.projects.findIndex(p=>p.id===id);
  if(idx<0)return;
  db.projects[idx]={...db.projects[idx],status:'approved',approvedAt:new Date().toISOString()};
  if(await persist())render();
 }
 async function rejectDraft(id){
  const idx=db.projects.findIndex(p=>p.id===id);
  if(idx<0)return;
  const p=db.projects[idx];
  if(!confirm(`Reject draft “${p.title}”? It won’t reappear on future syncs.`))return;
  if(!Array.isArray(db.rejected))db.rejected=[];
  const srcs=Array.isArray(p.sources)&&p.sources.length?p.sources:[{provider:'manual',externalId:p.id,name:p.title,url:p.url||p.repository||''}];
  srcs.forEach(s=>{
   const sig=sourceSignature(s);
   db.rejected.unshift({...sig,title:p.title,rejectedAt:new Date().toISOString()});
  });
  db.projects.splice(idx,1);
  if(await persist()){
   if(page.startsWith('project:'))go('inbox');
   else render();
  }
 }
 async function restoreRejected(index){
  if(!Array.isArray(db.rejected)||!db.rejected[index])return;
  db.rejected.splice(index,1);
  if(await persist())render();
 }
 async function runProviderSync(providers){
  if(syncBusy)return;
  syncBusy=true;lastSyncSummary={running:true,message:'Scanning connected sources…',errors:[],created:0,merged:0,skippedRejected:0,discovered:0};
  render();
  const prefs=getPrefs();
  const errors=[];
  let allItems=[];
  for(const prov of providers){
   try{
    if(prov==='github')allItems.push(...await fetchGitHubProjects({username:prefs.githubUser||'',token:getToken('github'),skipForks:prefs.skipForks!==false}));
    else if(prov==='vercel')allItems.push(...await fetchVercelProjects({token:getToken('vercel'),teamId:prefs.vercelTeam||''}));
    else if(prov==='drive')allItems.push(...await fetchDriveProjects({token:getToken('drive'),folderId:prefs.driveFolder||''}));
   }catch(e){
    errors.push(`${prov.toUpperCase()}: ${e.message}`);
   }
  }
  const summary=ingestCandidates(allItems);
  lastSyncSummary={...summary,errors,running:false,time:new Date().toISOString()};
  if(summary.created||summary.merged)await persist();
  syncBusy=false;
  if(summary.created>0&&inboxTab==='sources')inboxTab='drafts';
  render();
 }
 async function refreshProjectMetadata(projectId){
  const p=findProjectByRef(projectId);if(!p||!Array.isArray(p.sources)||!p.sources.length)return;
  const provs=[...new Set(p.sources.map(s=>s.provider).filter(x=>['github','vercel','drive'].includes(x)))];
  if(!provs.length){alert('No refreshable external source is linked to this project.');return;}
  loading(true);
  const prefs=getPrefs();
  let fetched=[], errors=[];
  for(const prov of provs){
   try{
    if(prov==='github')fetched.push(...await fetchGitHubProjects({username:prefs.githubUser||'',token:getToken('github'),skipForks:false}));
    else if(prov==='vercel')fetched.push(...await fetchVercelProjects({token:getToken('vercel'),teamId:prefs.vercelTeam||''}));
    else if(prov==='drive')fetched.push(...await fetchDriveProjects({token:getToken('drive'),folderId:prefs.driveFolder||''}));
   }catch(e){errors.push(`${prov}: ${e.message}`);}
  }
  loading(false);
  const pKeys=projectRepoKeys(p), pUrls=projectUrls(p), pSrcIds=new Set(p.sources.map(s=>s.provider+':'+s.externalId));
  const matching=fetched.filter(raw=>{
   const c=normalizeCandidate(raw);
   return pSrcIds.has(c.source.provider+':'+c.source.externalId)||(c.source.repoKey&&pKeys.has(c.source.repoKey))||(c.source.url&&pUrls.has(normUrl(c.source.url)));
  });
  if(!matching.length){
   alert(errors.length?'Refresh failed:\n'+errors.join('\n'):'No matching items returned from linked sources. Check tokens or Vercel env vars.');
   return;
  }
  const idx=db.projects.indexOf(p);
  let changed=0;
  for(const raw of matching){
   const {merged,updatedFields,addedSource}=mergeIntoProject(db.projects[idx],normalizeCandidate(raw));
   db.projects[idx]=merged;
   if(updatedFields.length||addedSource)changed++;
  }
  if(await persist()){
   const locked=(db.projects[idx]?.manualFields||[]).length;
   alert(changed?`Refreshed metadata while preserving ${locked} manual field(s).`:'Everything is already up to date (manual edits preserved).');
   render();
  }
 }
 async function importDiscoveryManifest(file){
  if(!file)return;
  try{
   const parsed=JSON.parse(await file.text());
   const items=Array.isArray(parsed)?parsed:(Array.isArray(parsed.projects)?parsed.projects:(Array.isArray(parsed.items)?parsed.items:null));
   if(!items)throw Error('Expected a JSON array or { "projects": [...] } object.');
   const summary=ingestCandidates(items);
   lastSyncSummary={...summary,errors:[],running:false,time:new Date().toISOString(),source:'manifest'};
   await persist();
   inboxTab='drafts';
   render();
  }catch(e){
   alert('Manifest import failed: '+e.message);
  }
 }

 // ---------- Inbox UI ----------
 function renderSummaryBanner(){
  if(!lastSyncSummary)return '';
  if(lastSyncSummary.running)return `<div class="notice sync-banner"><span class="uv-loader" aria-hidden="true">${uvTemplates.loader}</span><span>${esc(lastSyncSummary.message)}</span></div>`;
  const errs=(lastSyncSummary.errors||[]).map(e=>`<div class="sync-err">${esc(e)}</div>`).join('');
  const mode=lastSyncSummary.source==='manifest'?' (JSON manifest)':(lastSyncSummary.source==='share'?' (Quick capture / Share)':'');
  return `<div class="notice sync-banner-done"><div class="meta">Last sync${mode}</div><p>${lastSyncSummary.created} draft(s) created · ${lastSyncSummary.merged} merged/updated · ${lastSyncSummary.skippedRejected} rejected skipped · ${lastSyncSummary.unchanged} unchanged</p>${errs}</div>`;
 }
 function renderOneTapBar(){
  const prefs=getPrefs();
  const ghReady=Boolean(proxyStatus.providers.github||prefs.githubUser||getToken('github'));
  const vcReady=Boolean(proxyStatus.providers.vercel||getToken('vercel'));
  const drReady=Boolean(proxyStatus.providers.drive||getToken('drive'));
  const readyCount=[ghReady,vcReady,drReady].filter(Boolean).length;
  const proxyLabel=proxyStatus.available
   ?(proxyStatus.serverAuthEnabled&&!proxyStatus.authorized
    ?'Server Proxy detected — Lock & sign in once to authorize your 30-day HttpOnly proxy cookie.'
    :`Server Proxy Active · ${Object.values(proxyStatus.providers).filter(Boolean).length}/3 env vars configured`)
   :'Local Mode · Use public GitHub username, session token, or deploy on Vercel for one-tap proxy';
  return `<div class="notice proxy-bar">
   <div><div class="meta">Discovery engine</div><p>${esc(proxyLabel)}</p></div>
   <div class="draft-actions"><button class="mono action-btn primary" data-disc-sync="all">${readyCount?`One-tap sync (${readyCount})`:'Sync configured'}</button></div>
  </div>`;
 }
 function renderQuickCaptureBar(){
  return `<form id="quick-capture-form" class="quick-capture">
   <div class="meta">Quick capture / Android Share Target</div>
   <div class="qc-row">
    <input id="qc-url" type="url" placeholder="Paste any GitHub, Vercel, or Google Drive URL…" aria-label="Project URL to capture" required>
    <button type="submit" class="mono action-btn primary">Capture draft ↗</button>
   </div>
  </form>`;
 }
 function renderDraftsTab(){
  const drafts=draftProjects();
  const capture=renderQuickCaptureBar();
  if(!drafts.length){
   return capture+`<p class="notice">No drafts awaiting review. Use <strong>One-tap sync</strong> above, share a link from mobile Chrome, or open <strong>Sources &amp; Sync</strong>.</p>`;
  }
  return capture+`<div class="draft-list">${drafts.map(p=>{
   const i=db.projects.indexOf(p);
   const srcs=(p.sources||[]).map(s=>`<span class="source-tag">${esc(s.provider)}</span>`).join(' ');
   const needs=(p.needsReview||[]).length?`<div class="meta needs-review">Needs review: ${esc(p.needsReview.join(', '))}</div>`:'';
   return `<article class="draft-card">
    <div class="draft-top"><div class="draft-tags">${srcs}${p.year?`<span class="meta">${esc(p.year)}</span>`:''}</div><span class="meta">Draft</span></div>
    <h3>${esc(p.title)}</h3>
    <p>${esc(p.description||'No description extracted — edit before publishing.')}</p>
    ${p.stack?`<div class="meta">Stack: ${esc(p.stack)}</div>`:''}
    ${p.matchNote?`<div class="meta">${esc(p.matchNote)}</div>`:''}
    ${needs}
    <div class="draft-actions">
     <button class="mono action-btn primary" data-disc-approve="${esc(p.id)}">Approve &amp; publish</button>
     <button class="mono action-btn" data-detail="${i}">Open profile</button>
     <button class="mono action-btn" data-act="edit" data-section="projects" data-i="${i}">Edit</button>
     <button class="mono action-btn danger" data-disc-reject="${esc(p.id)}">Reject</button>
    </div>
   </article>`;
  }).join('')}</div>`;
 }
 function renderSourcesTab(){
  const prefs=getPrefs();
  const hasGH=Boolean(getToken('github')), envGH=Boolean(proxyStatus.providers.github);
  const hasVC=Boolean(getToken('vercel')), envVC=Boolean(proxyStatus.providers.vercel);
  const hasDR=Boolean(getToken('drive')),  envDR=Boolean(proxyStatus.providers.drive);
  const configured=[Boolean(envGH||prefs.githubUser||hasGH),Boolean(envVC||hasVC),Boolean(envDR||hasDR)].filter(Boolean).length;
  return `<div class="notice security-note"><div class="meta">Server proxy &amp; session security</div><p>On Vercel, set <code>GITHUB_TOKEN</code>, <code>VERCEL_TOKEN</code>, and <code>GOOGLE_DRIVE_TOKEN</code> (or Google OAuth refresh vars) in encrypted environment variables for one-tap sync. Local session tokens stay in <code>sessionStorage</code> only and clear on Lock.</p></div>
  <div class="source-grid">
   <article class="source-card">
    <div class="source-card-head"><h3>GitHub</h3><span class="meta">${envGH?'Server proxy ready':(hasGH?'Token active':(prefs.githubUser?'Public mode':'Not configured'))}</span></div>
    <p>Discover repos, languages, topics, README &amp; commit/release history. Server proxy uses <code>GITHUB_TOKEN</code>.</p>
    <div class="field"><label for="disc-gh-user">GitHub username (optional if token set)</label><input id="disc-gh-user" type="text" value="${esc(prefs.githubUser||proxyStatus.githubUsername||'')}" placeholder="e.g. AryanKalekargit" autocomplete="off"></div>
    <div class="field"><label for="disc-gh-tok">Local override token (optional, session only)</label><input id="disc-gh-tok" type="password" value="" placeholder="${hasGH?'•••••••• (saved in session)':(envGH?'Handled by Vercel env':'ghp_…')}" autocomplete="off"></div>
    <label class="disc-check"><input id="disc-gh-forks" type="checkbox" ${prefs.skipForks!==false?'checked':''}> Skip forked repositories</label>
    <div class="draft-actions"><button class="mono action-btn primary" data-disc-sync="github">Sync GitHub</button></div>
   </article>
   <article class="source-card">
    <div class="source-card-head"><h3>Vercel</h3><span class="meta">${envVC?'Server proxy ready':(hasVC?'Token active':'Env / token required')}</span></div>
    <p>Discover deployments, live URLs &amp; frameworks. Merges automatically with matching GitHub repos.</p>
    <div class="field"><label for="disc-vc-team">Team ID (optional)</label><input id="disc-vc-team" type="text" value="${esc(prefs.vercelTeam||'')}" placeholder="team_…" autocomplete="off"></div>
    <div class="field"><label for="disc-vc-tok">Local override token (optional, session only)</label><input id="disc-vc-tok" type="password" value="" placeholder="${hasVC?'•••••••• (saved in session)':(envVC?'Handled by Vercel env':'Vercel token')}" autocomplete="off"></div>
    <div class="draft-actions"><button class="mono action-btn primary" data-disc-sync="vercel">Sync Vercel</button></div>
   </article>
   <article class="source-card">
    <div class="source-card-head"><h3>Google Drive</h3><span class="meta">${envDR?'Server proxy ready':(hasDR?'Token active':'Env / token required')}</span></div>
    <p>Discover project folders or docs via Drive API v3 (<code>drive.readonly</code>). Server proxy supports OAuth refresh tokens.</p>
    <div class="field"><label for="disc-dr-folder">Folder ID (optional)</label><input id="disc-dr-folder" type="text" value="${esc(prefs.driveFolder||'')}" placeholder="Root project folders" autocomplete="off"></div>
    <div class="field"><label for="disc-dr-tok">Local override token (optional, session only)</label><input id="disc-dr-tok" type="password" value="" placeholder="${hasDR?'•••••••• (saved in session)':(envDR?'Handled by Vercel env':'ya29.…')}" autocomplete="off"></div>
    <div class="draft-actions"><button class="mono action-btn primary" data-disc-sync="drive">Sync Drive</button></div>
   </article>
  </div>
  <div class="sectionhead"><h2>Actions &amp; offline manifest</h2><span class="meta">${configured}/3 ready</span></div>
  <div class="toolbar disc-toolbar">
   <button class="mono action-btn primary" data-disc-sync="all">Run discovery (all ready)</button>
   <button class="mono action-btn" data-disc-manifest>Import JSON manifest</button>
   <button class="mono action-btn" data-disc-clear>Clear session tokens</button>
   <input hidden type="file" id="disc-manifest-file" accept="application/json">
  </div>`;
 }
 function renderRejectedTab(){
  const list=Array.isArray(db.rejected)?db.rejected:[];
  if(!list.length)return '<p class="notice">No rejected discoveries. Rejected items are remembered here so they do not reappear on future syncs.</p>';
  return `<div class="rejected-list">${list.map((r,i)=>`<div class="listrow adminrow"><div><span class="source-tag">${esc(r.provider)}</span> <strong>${esc(r.title||r.externalId)}</strong><div class="meta">${esc(r.repoKey||r.url||r.externalId)}${r.rejectedAt?' · '+esc(r.rejectedAt.slice(0,10)):''}</div></div><button class="mono action-btn" data-disc-restore="${i}">Allow again</button></div>`).join('')}</div>`;
 }
 window.inboxPage=function(){
  const drafts=draftProjects().length, rej=(db.rejected||[]).length;
  return `<section class="inbox-page enter">
   ${hero('Inbox.','Discovered projects wait here as drafts. Review, edit, approve or reject before publication.')}
   ${renderOneTapBar()}
   ${renderSummaryBanner()}
   <div class="inbox-tabs" role="tablist" aria-label="Inbox sections">
    <button role="tab" class="mono ${inboxTab==='drafts'?'active':''}" aria-selected="${inboxTab==='drafts'}" data-inbox-tab="drafts">Drafts (${drafts})</button>
    <button role="tab" class="mono ${inboxTab==='sources'?'active':''}" aria-selected="${inboxTab==='sources'}" data-inbox-tab="sources">Sources &amp; Sync</button>
    <button role="tab" class="mono ${inboxTab==='rejected'?'active':''}" aria-selected="${inboxTab==='rejected'}" data-inbox-tab="rejected">Rejected (${rej})</button>
   </div>
   <div class="inbox-panel">${inboxTab==='drafts'?renderDraftsTab():inboxTab==='sources'?renderSourcesTab():renderRejectedTab()}</div>
  </section>`;
 };
 function flushSourceInputs(){
  const prefs=getPrefs();
  const ghU=document.querySelector('#disc-gh-user');if(ghU)prefs.githubUser=ghU.value.trim();
  const ghF=document.querySelector('#disc-gh-forks');if(ghF)prefs.skipForks=ghF.checked;
  const vcT=document.querySelector('#disc-vc-team');if(vcT)prefs.vercelTeam=vcT.value.trim();
  const drF=document.querySelector('#disc-dr-folder');if(drF)prefs.driveFolder=drF.value.trim();
  savePrefs(prefs);
  const ghK=document.querySelector('#disc-gh-tok');if(ghK&&ghK.value.trim())setToken('github',ghK.value);
  const vcK=document.querySelector('#disc-vc-tok');if(vcK&&vcK.value.trim())setToken('vercel',vcK.value);
  const drK=document.querySelector('#disc-dr-tok');if(drK&&drK.value.trim())setToken('drive',drK.value);
 }
 window.bindInboxPage=function(){
  if(!proxyStatus.checked){
   refreshProxyStatus().then(st=>{if(st.available&&page==='inbox')render()});
  }
  const f=document.querySelector('#disc-manifest-file');
  if(f)f.onchange=async e=>{await importDiscoveryManifest(e.target.files[0]);e.target.value='';};
  const qc=document.querySelector('#quick-capture-form');
  if(qc)qc.onsubmit=async e=>{
   e.preventDefault();
   const input=document.querySelector('#qc-url');
   try{
    const cand=candidateFromSharedUrl(input.value.trim());
    const summary=ingestCandidates([cand]);
    lastSyncSummary={...summary,errors:[],running:false,time:new Date().toISOString(),source:'share'};
    await persist();
    render();
   }catch(err){alert(err.message);}
  };
 };
 document.addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b)return;
  const d=b.dataset;
  if(d.inboxTab){if(inboxTab==='sources')flushSourceInputs();inboxTab=d.inboxTab;render();return;}
  if(d.discApprove){await approveDraft(d.discApprove);return;}
  if(d.discReject){await rejectDraft(d.discReject);return;}
  if(d.discRestore!==undefined){await restoreRejected(+d.discRestore);return;}
  if(d.discRefresh){await refreshProjectMetadata(d.discRefresh);return;}
  if(d.historySync){await syncGitHubHistory(d.historySync);return;}
  if(d.discManifest!==undefined){document.querySelector('#disc-manifest-file')?.click();return;}
  if(d.discClear!==undefined){
   if(!confirm('Clear all session discovery tokens?'))return;
   window.rkivClearDiscoveryTokens();render();return;
  }
  if(d.discSync){
   flushSourceInputs();
   await refreshProxyStatus();
   const prefs=getPrefs();
   if(d.discSync==='all'){
    const ready=[];
    if(proxyStatus.providers.github||prefs.githubUser||getToken('github'))ready.push('github');
    if(proxyStatus.providers.vercel||getToken('vercel'))ready.push('vercel');
    if(proxyStatus.providers.drive||getToken('drive'))ready.push('drive');
    if(!ready.length){alert('Configure at least one source first (or add env vars in Vercel).');return;}
    await runProviderSync(ready);
   }else{
    await runProviderSync([d.discSync]);
   }
  }
 });

 captureIncomingShare();
 window.rkivDiscovery={ingestCandidates,buildDraftProfile,mergeIntoProject,findMatchingProject,approveDraft,rejectDraft,restoreRejected,refreshProjectMetadata,candidateFromSharedUrl,syncGitHubHistory};
})();
