/* تسجيل الـ service worker وزر «تثبيت التطبيق» */
"use strict";
(function(){
 if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost'))addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
 let ev=null;const hd=document.querySelector('header');
 const btn=document.createElement('button');btn.id='pwaInstall';btn.type='button';btn.textContent='⬇ تثبيت التطبيق';
 if(hd){const u=document.getElementById('userbox');hd.insertBefore(btn,u||null)}
 addEventListener('beforeinstallprompt',e=>{e.preventDefault();ev=e;btn.classList.add('show')});
 addEventListener('appinstalled',()=>{ev=null;btn.classList.remove('show')});
 btn.addEventListener('click',async()=>{if(!ev)return;ev.prompt();try{await ev.userChoice}catch(e){}ev=null;btn.classList.remove('show')});
})();
