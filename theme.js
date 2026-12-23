/* From Uiverse.io by cuzpq - https://uiverse.io/cuzpq/gentle-goat-72
   MIT License, Copyright (c) cuzpq */
(function(){
 const key='rkiv-theme-v1', legacyKey='arkive-theme-v1';
 let light=true;
 try{
  let saved=localStorage.getItem(key);
  if(saved===null){
   const old=localStorage.getItem(legacyKey);
   if(old!==null){saved=old;localStorage.setItem(key,old);}
  }
  light=saved!=='dark';
 }catch{}
 function apply(){
  document.documentElement.dataset.theme=light?'light':'dark';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content',light?'#f1eee7':'#232323');
 }
 apply();
 window.mountThemeSwitch=function(root){
  const top=root.querySelector('.top');if(!top)return;
  const target=top.querySelector('.navtools')||top;
  const label=document.createElement('label');label.className='theme-control';
  const input=document.createElement('input');input.type='checkbox';input.className='arkive-theme-switch';input.checked=light;
  input.setAttribute('aria-label','Light mode');input.title='Toggle light / dark mode';
  input.addEventListener('change',()=>{light=input.checked;apply();try{localStorage.setItem(key,light?'light':'dark')}catch{}});
  label.append(input);const menu=target.querySelector('.menu-toggle');if(menu)target.insertBefore(label,menu);else target.append(label);
 };
})();
