/* Non-interactive, deterministic monochrome opening instrumentation. */
window.mountIntroTelemetry=function(){
 const intro=document.querySelector('.ark-intro');if(!intro||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const layer=document.createElement('div');layer.className='intro-telemetry';layer.setAttribute('aria-hidden','true');
 let ticks='', traces='', nodes='', micro='';
 for(let i=0;i<60;i++){let x=30+i*19;let h=i%5===0?13:5;ticks+=`<path d="M${x} 32v${h}M${x} 668v-${h}"/>`}
 for(let i=0;i<12;i++){let y=95+i*45;let d=i%2?1:-1;let x=i%2?0:1200;let end=x+d*(105+(i%4)*35);traces+=`<path class="telemetry-trace" style="animation-delay:${i*28}ms" d="M${x} ${y}H${end}l${d*30} ${i%3===0?30:-30}h${d*55}"/>`;nodes+=`<circle class="telemetry-pulse" cx="${end+d*85}" cy="${y+(i%3===0?30:-30)}" r="2"/>`}
 for(let i=0;i<8;i++){let y=100+i*65;micro+=`<path d="M22 ${y}h14m-7 -4v8M1178 ${y}h-14m7 -4v8"/>`}
 layer.innerHTML=`<svg viewBox="0 0 1200 700" preserveAspectRatio="none"><defs><pattern id="ark-grid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" opacity=".18"/></pattern><linearGradient id="ark-scan" x1="0" y1="0" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity="0"/><stop offset=".9" stop-color="currentColor" stop-opacity=".12"/><stop offset="1" stop-color="currentColor" stop-opacity=".45"/></linearGradient></defs><rect width="1200" height="700" fill="url(#ark-grid)" stroke="none"/><g opacity=".55">${ticks}${micro}</g><g opacity=".7">${traces}${nodes}</g><g class="telemetry-trace" opacity=".6"><path d="M60 100V60h80M1060 60h80v40M60 600v40h80M1060 640h80v-40M390 245h-40v45m460-45h40v45M350 410v45h40m460-45v45h-40"/><path d="M0 350h180m840 0h180M600 0v80m0 540v80" stroke-dasharray="4 8"/></g><rect class="telemetry-sweep" x="0" y="0" width="1200" height="700" fill="url(#ark-scan)" stroke="none"/></svg>`;
 intro.prepend(layer);
};
