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
 installHelp.textContent=ios?'Open MitDev in Safari, tap Share, then Add to Home Screen. Confirm the name MitDev and tap Add.':'Open your browser menu and choose Install MitDev, Install app, or Add to Home screen. On desktop Chrome or Edge, you may also see an install icon in the address bar. If no option appears, use a supported browser over HTTPS.';
 if(!installDialog.open)installDialog.showModal();
});
document.getElementById('install-close').addEventListener('click',()=>installDialog.close());
updateInstall();
if('serviceWorker' in navigator){navigator.serviceWorker.register('./sw.js').catch(e=>console.warn('Offline setup unavailable',e))}
