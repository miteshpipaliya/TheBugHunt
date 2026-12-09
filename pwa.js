'use strict';
let installEvent=null;
const installButton=document.getElementById('install-app'),installDialog=document.getElementById('install-dialog'),installHelp=document.getElementById('install-help');
function installed(){return matchMedia('(display-mode: standalone)').matches||navigator.standalone===true}
function updateInstall(){installButton.hidden=false}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e;updateInstall()});
window.addEventListener('appinstalled',()=>{installEvent=null;updateInstall()});
installButton.addEventListener('click',()=>{location.hash='android'});
document.getElementById('install-android')?.addEventListener('click',()=>installDialog.close());
function openInstallHelp(){installHelp.textContent='Install the Android APK or add the web app to your home screen.';if(!installDialog.open)installDialog.showModal();}
window.openKiroInstall=openInstallHelp;
document.getElementById('install-pwa').addEventListener('click',async()=>{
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

if('serviceWorker' in navigator){let controlled=!!navigator.serviceWorker.controller;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(controlled){const t=document.getElementById('update-toast');if(t)t.hidden=false}controlled=true});document.getElementById('update-reload')?.addEventListener('click',()=>{if(document.querySelector('dialog[open]')||typeof life==='function'&&life().timer){document.querySelector('#update-toast span').textContent='Close dialogs and finish or cancel your timer before reloading.';return}location.reload()})}
async function requestStorageProtection(){try{window.kiroStorageProtected=!!(await navigator.storage?.persisted?.()||await navigator.storage?.persist?.())}catch{window.kiroStorageProtected=false}const el=document.getElementById('storage-protection');if(el)el.textContent=window.kiroStorageProtected?'Yes':'No'}
if(document.readyState==='complete')requestStorageProtection();else window.addEventListener('load',requestStorageProtection,{once:true});
const editableSelection='input,textarea,select,[contenteditable="true"],.selectable';
const allowsSelection=node=>!!(node?.nodeType===1?node:node?.parentElement)?.closest(editableSelection);
for(const name of ['selectstart','contextmenu','dragstart'])document.addEventListener(name,e=>{if(!allowsSelection(e.target))e.preventDefault()});
document.addEventListener('selectionchange',()=>{const s=window.getSelection?.();if(!s||s.isCollapsed||allowsSelection(document.activeElement)||allowsSelection(s.anchorNode)&&allowsSelection(s.focusNode))return;s.removeAllRanges()});
