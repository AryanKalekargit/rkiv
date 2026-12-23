/* ARKIVE — liquid motion, shared across the application. */
(function(){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const ease='cubic-bezier(.16,1,.3,1)';
 // Wheel smoothing only for the document; native touch, keyboard and nested scroll areas stay native.
 let target=0, position=0, raf=0, last=0;
 const fine=matchMedia('(pointer:fine)');
 function stop(){if(raf)cancelAnimationFrame(raf);raf=0;last=0}
 function frame(t){if(!last)last=t;const dt=Math.min(40,t-last);last=t;position+=(target-position)*(1-Math.exp(-dt/75));
  if(Math.abs(target-position)<.6){window.scrollTo(0,target);stop();return}window.scrollTo(0,position);raf=requestAnimationFrame(frame);
 }
 window.addEventListener('wheel',e=>{
  if(reduced.matches||!fine.matches||e.ctrlKey||e.metaKey||e.shiftKey||e.deltaX||!e.deltaY||document.querySelector('.overlay,.ark-intro'))return;
  if(e.target.closest('textarea,input,select,[contenteditable],.dialog'))return;
  for(let n=e.target;n&&n!==document.body;n=n.parentElement){const s=getComputedStyle(n);if(/auto|scroll/.test(s.overflowY)&&n.scrollHeight>n.clientHeight)return}
  if(!e.cancelable)return;e.preventDefault();if(!raf){position=window.scrollY;target=position}
  const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1);
  target=Math.max(0,Math.min(document.documentElement.scrollHeight-innerHeight,target+delta));
  if(!raf)raf=requestAnimationFrame(frame);
 },{passive:false});
 // Cancel interpolation on navigation, touch, keyboard, or scrollbar interaction.
 ['keydown','pointerdown','touchstart','popstate','resize'].forEach(n=>window.addEventListener(n,stop,{passive:true}));
 document.addEventListener('click',e=>{if(e.target.closest('[data-go],[data-detail],[data-hit],[data-peek],[data-act]'))stop()},true);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
})();
