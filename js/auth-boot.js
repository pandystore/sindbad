/* =====================================================
   الإقلاع
   ===================================================== */
/* ==================================================
   الإقلاع
   ================================================== */
async function boot(){
 let shown=false;
 /* لا توجد رسالة انتظار: شاشة الدخول تظهر فوراً (أو شعار فقط لو كان هناك جلسة سابقة)، والاتصال يكتمل في الخلفية */
 let had=false;try{had=localStorage.getItem('funpark-had')==='1';const c=JSON.parse(localStorage.getItem('funpark-pub')||'null');if(c){FB.locked=!!c.locked;FB.pub=c.pub||null}}catch(e){}
 const typing=()=>{const f=document.querySelector('#auth form');return !!f&&[...f.querySelectorAll('input:not([type=checkbox])')].some(i=>i.value)};
 const sig=()=>JSON.stringify([FB.locked,FB.pub,S.company,(S.logo||'').length,S.names,AU.mode]);
 const sig0=sig();
 const back=(async()=>{
  if(!(AUTH.fb&&navigator.onLine))return;
  try{
   await fbApp();
   if(await readLock()){
    await loadPublic();
    const user=await Promise.race([new Promise(res=>{const off=FB.auth.onAuthStateChanged(u=>{off();res(u)})}),new Promise(r=>setTimeout(()=>r(null),8000))]);
    if(user&&!user.isAnonymous){const msg=await enterFromUser(user);if(msg)auErr=msg}
   }else{
    try{localStorage.setItem('funpark-pub',JSON.stringify({locked:false,pub:null}))}catch(e){}
    await cloudBoot();
   }
  }catch(e){}
  if(AU.mode==='lock'&&!typing()&&sig()!==sig0){try{authUI()}catch(e){}}else if(AU.mode!=='lock'){try{render()}catch(e){}}
 })();
 window.bootBack=back;
 if(!(had&&FB.locked)){
  const s0=FB.locked?null:sessGet();
  if(!s0)try{authUI()}catch(e){}
 }else{
  const a=document.getElementById('auth');
  if(a)a.innerHTML='<div class="auSplash"><img src="'+((FB.pub&&FB.pub.logo)||FPLOGO)+'" alt=""></div>';
  await Promise.race([back,new Promise(r=>setTimeout(r,6000))]);
 }
 if(!had||!FB.locked)await Promise.race([back,new Promise(r=>setTimeout(r,2500))]);
 const s=FB.locked?null:sessGet();
 if(s&&s.kind==='admin'){
  const u=AUTH.users.find(x=>x.id===s.id&&x.active);
  if(u){AU.mode='admin';AU.user=u;authHide()}
 }else if(s&&s.kind==='partner'){
  const c=AUTH.partners[s.i];
  if(c&&c.pinHash&&s.i<S.names.length){AU.mode='partner';AU.i=s.i;authHide()}
 }
 if(AU.mode==='lock')authUI();else render();
 shown=true;
 handleHash();guardOnline()}
document.body.insertAdjacentHTML('beforeend','<div id="offbar"><div class="auCard" style="text-align:center"><h2 class="auH">⚠ لا يوجد اتصال بالإنترنت</h2><p class="auSub">هذا البرنامج يعمل أون لاين فقط. اتصل بالإنترنت ثم اضغط «إعادة المحاولة».</p><button class="btn pri" data-au="offretry">إعادة المحاولة</button></div></div>');
boot();
document.fonts&&document.fonts.ready&&document.fonts.ready.then(()=>{try{render()}catch(e){}});
if(!navigator.onLine&&AUTH.fb){/* يعمل محلياً */}
