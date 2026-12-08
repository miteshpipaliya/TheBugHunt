'use strict';
let installEvent=null;
const installButton=document.getElementById('install-app'),installDialog=document.getElementById('install-dialog'),installHelp=document.getElementById('install-help');
function installed(){return matchMedia('(display-mode: standalone)').matches||navigator.standalone===true}
function updateInstall(){installButton.hidden=installed()}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e;updateInstall()});
window.addEventListener('appinstalled',()=>{installEvent=null;installButton.hidden=true});
installButton.addEventListener('click',async()=>{
 if(installEvent){const event=installEvent;installEvent=null;try{await event.prompt();const result=await event.userChoice;if(result.outcome==='accepted')installButton.hidden=true;else updateInstall();return}catch{}}
 const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 installHelp.textContent=ios?'Open Kiro in Safari, tap Share, then Add to Home Screen. Confirm the name Kiro and tap Add.':'Open your browser menu and choose Install Kiro, Install app, or Add to Home screen. On desktop Chrome or Edge, you may also see an install icon in the address bar. If no option appears, use a supported browser over HTTPS.';
 if(!installDialog.open)installDialog.showModal();
});
document.getElementById('install-close').addEventListener('click',()=>installDialog.close());
updateInstall();
if('serviceWorker' in navigator){navigator.serviceWorker.register('./sw.js').catch(e=>console.warn('Offline setup unavailable',e))}

// Show once per browser session, or for each fresh standalone document launch.
function setupSplash(){
 const splash=document.getElementById('splash');if(!splash)return;
 let show=installed();try{show=show||sessionStorage.getItem('kiroSplashShown')!=='1';sessionStorage.setItem('kiroSplashShown','1')}catch{show=true}
 if(!show)return;
 const start=Date.now(),reduce=matchMedia('(prefers-reduced-motion: reduce)').matches,fade=reduce?120:400;
 let closing=false,minTimer,maxTimer;
 function close(){if(closing)return;closing=true;clearTimeout(minTimer);clearTimeout(maxTimer);splash.classList.add('splash-out');splash.setAttribute('aria-hidden','true');setTimeout(()=>{splash.classList.remove('splash-active','splash-out');splash.hidden=true},fade)}
 function loaded(){minTimer=setTimeout(close,Math.max(0,1200-(Date.now()-start)))}
 splash.classList.add('splash-active');splash.setAttribute('aria-hidden','false');
 maxTimer=setTimeout(close,3000-fade);
 if(document.readyState==='complete')loaded();else window.addEventListener('load',loaded,{once:true});
}
setupSplash();
