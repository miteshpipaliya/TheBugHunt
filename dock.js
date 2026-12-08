'use strict';
(()=>{
 const nav=document.getElementById('nav'),mq=matchMedia('(max-width:680px)'),reduce=matchMedia('(prefers-reduced-motion:reduce)');if(!nav)return;
 const order=['overview','today','focus','projects','curriculum','gym','goals','journal','budget','news','settings'],original=[...nav.children],items=order.map(k=>nav.querySelector('a[data-page="'+k+'"]')).filter(Boolean);
 let active=false,lock=false,held=false,raf=0,timer=0,unlock=0,candidate=null,lastTick=-Infinity;
 const current=()=>items.find(a=>a.dataset.page===location.hash.slice(1))||items[0],center=a=>a.offsetLeft+a.offsetWidth/2-nav.clientWidth/2;
 function draw(silent=false){if(!active)return;let nearest=null,best=Infinity;for(const a of items){const d=Math.abs(center(a)-nav.scrollLeft);a.style.setProperty('--d',String(Math.min(1,d/(nav.clientWidth/2||1))));if(d<best){best=d;nearest=a}}for(const a of items)a.classList.toggle('is-center',a===nearest);if(nearest!==candidate){candidate=nearest;const now=performance.now();if(!silent&&!lock&&now-lastTick>=45){lastTick=now;window.playDockTick?.()}}return nearest}
 function sync(page){if(!active)return;clearTimeout(timer);clearTimeout(unlock);lock=true;held=false;const a=items.find(x=>x.dataset.page===page)||current();nav.style.setProperty('--dock-pad',Math.max(0,(nav.clientWidth-a.offsetWidth)/2)+'px');nav.scrollTo({left:center(a),behavior:'instant'});candidate=a;draw(true);unlock=setTimeout(()=>{lock=false;draw(true)},180)}
 function settle(){if(!active||lock||held)return;const a=draw();if(!a)return;const target=center(a);if(Math.abs(nav.scrollLeft-target)>2){nav.scrollTo({left:target,behavior:reduce.matches?'instant':'smooth'});schedule();return}if(a===current())return;history.replaceState(null,'','#'+a.dataset.page);route();window.playDockSettle?.();try{navigator.vibrate?.(8)}catch{}}
 function schedule(){clearTimeout(timer);if(!lock&&!held)timer=setTimeout(settle,150)}
 nav.addEventListener('scroll',()=>{if(!active)return;if(!raf)raf=requestAnimationFrame(()=>{raf=0;draw()});schedule()},{passive:true});nav.addEventListener('scrollend',settle,{passive:true});
 function begin(){if(!active)return;clearTimeout(unlock);lock=false;held=true;window.unlockDockSound?.()}
 nav.addEventListener('pointerdown',begin,{capture:true,passive:true});nav.addEventListener('touchstart',begin,{capture:true,passive:true});
 for(const e of ['pointerup','pointercancel','touchend','touchcancel'])window.addEventListener(e,()=>{if(active&&held){held=false;schedule()}},{passive:true});
 function move(a){clearTimeout(unlock);lock=false;held=false;nav.scrollTo({left:center(a),behavior:reduce.matches?'instant':'smooth'});draw();schedule()}
 nav.addEventListener('click',e=>{if(!active||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return;const a=e.target.closest('a[data-page]');if(!a)return;e.preventDefault();window.unlockDockSound?.();move(a)});
 nav.addEventListener('keydown',e=>{if(!active||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();window.unlockDockSound?.();const i=items.indexOf(candidate||current()),n=e.key==='Home'?0:e.key==='End'?items.length-1:Math.max(0,Math.min(items.length-1,i+(e.key==='ArrowRight'?1:-1)));items[n].focus({preventScroll:true});move(items[n])});
 function layout(){if(mq.matches&&!active){active=true;window.kiroDockActive=true;for(const a of items)nav.append(a)}else if(!mq.matches&&active){active=false;window.kiroDockActive=false;clearTimeout(timer);clearTimeout(unlock);cancelAnimationFrame(raf);raf=0;for(const a of original){nav.append(a);a.classList.remove('is-center');a.style.removeProperty('--d')}nav.style.removeProperty('--dock-pad')}if(active)sync()}
 window.kiroDockSync=sync;mq.addEventListener?.('change',layout);window.addEventListener('resize',layout,{passive:true});window.addEventListener('orientationchange',layout,{passive:true});layout();
})();
