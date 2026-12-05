/* =====================================================
   Firebase: الحسابات والمزامنة السحابية
   ===================================================== */
/* ==================================================
   Firebase — مزامنة سحابية
   ================================================== */
const FB={db:null,auth:null,ok:false,err:'',booted:false,locked:false,pub:null,ver:{},pubSig:''};
function fbLoad(){
 return new Promise((res,rej)=>{
  if(window.firebase&&firebase.firestore)return res();
  if(!AUTH.fb)return rej(new Error('لم يتم إعداد Firebase بعد.'));
  const base='https://www.gstatic.com/firebasejs/10.12.2/';
  const load=src=>new Promise((r,j)=>{const s=document.createElement('script');s.src=src;s.onload=r;s.onerror=()=>j(new Error('تعذر تحميل مكتبة Firebase — تحقق من الإنترنت'));document.head.appendChild(s)});
  load(base+'firebase-app-compat.js').then(()=>load(base+'firebase-auth-compat.js')).then(()=>load(base+'firebase-firestore-compat.js')).then(res).catch(rej)})}
async function fbApp(){
 await fbLoad();
 if(!firebase.apps.length)firebase.initializeApp(JSON.parse(AUTH.fb));
 if(!FB.db){FB.db=firebase.firestore();FB.auth=firebase.auth()}
 return FB.db}
async function fbInit(){
 const db=await fbApp();
 if(!FB.auth.currentUser){
  if(FB.locked)throw new Error('يلزم تسجيل الدخول أولاً');
  try{await FB.auth.signInAnonymously()}catch(e){FB.err='تعذّر تسجيل الدخول المجهول إلى Firebase — فعّل Anonymous من Firebase Console ← Authentication ← Sign-in method ثم أعد المحاولة.';throw new Error(FB.err)}}
 FB.ok=true;FB.err='';return db}

/* ---------- حسابات حقيقية (Firebase Authentication) ---------- */
const hex256=async s=>{const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')};
const normU=u=>String(u).normalize('NFC').replace(/\s+/g,' ').trim().toLowerCase();
const keyOfUser=async u=>'u'+(await hex256('fp|'+normU(u))).slice(0,40);
const keyOfPartner=pid=>'p'+pid;
const emailFor=(key,n)=>key+(n>0?'v'+n:'')+'@'+ACC_DOMAIN;
const pub=()=>FB.db.collection('funpark_public');
const profs=()=>FB.db.collection('funpark_profiles');
async function readLock(){try{await fbApp();const s=await pub().doc('lock').get();FB.locked=s.exists&&s.data().locked===true}catch(e){/* يبقى الوضع السابق */}return FB.locked}
async function loadPublic(){try{await fbApp();const s=await pub().doc('login').get();FB.pub=s.exists?s.data():null;try{localStorage.setItem('funpark-pub',JSON.stringify({locked:FB.locked,pub:FB.pub}))}catch(e){}}catch(e){}return FB.pub}
async function loadVer(){try{await fbApp();const s=await pub().doc('ver').get();FB.ver=s.exists?(s.data().m||{}):{}}catch(e){}}
async function setVer(key,n){if(!(n>0)||FB.ver[key]===n)return;await pub().doc('ver').set({m:{[key]:n}},{merge:true});FB.ver[key]=n}
async function accSignIn(key,password,remember){
 await fbApp();await loadVer();
 await FB.auth.setPersistence(remember?firebase.auth.Auth.Persistence.LOCAL:firebase.auth.Auth.Persistence.SESSION);
 return FB.auth.signInWithEmailAndPassword(emailFor(key,FB.ver[key]||0),password)}
async function loadProfile(uid){const s=await profs().doc(uid).get();return s.exists?s.data():null}
/* إنشاء/إعادة تعيين حساب لمستخدم أو شريك (يُنفَّذ بواسطة المدير) — الحساب القديم يُستبدل بنسخة أحدث */
async function provision(key,password,profile,oldUid){
 await fbApp();await loadVer();
 let n=(FB.ver[key]||0)+(oldUid?1:0),uid='';
 const sapp=firebase.initializeApp(JSON.parse(AUTH.fb),'sec'+Date.now());
 try{
  const sa=sapp.auth();
  for(let t=0;t<10&&!uid;t++){
   try{const c=await sa.createUserWithEmailAndPassword(emailFor(key,n),password);uid=c.user.uid}
   catch(e){if(e.code==='auth/email-already-in-use')n++;else throw e}}
  if(!uid)throw new Error('تعذّر إنشاء الحساب');
  await sa.signOut();
  await profs().doc(uid).set(Object.assign({},profile,{key,at:Date.now()}));
  if(oldUid&&oldUid!==uid){try{await profs().doc(oldUid).delete()}catch(e){}}
  await setVer(key,n);
  return uid}
 finally{try{await sapp.delete()}catch(e){}}}
async function changeOwnPassword(cur,nw){const u=FB.auth.currentUser;if(!u||!u.email)throw new Error('لا يوجد حساب');
 await u.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(u.email,cur));await u.updatePassword(nw)}
/* ترقية أول مدير من النظام القديم إلى حساب حقيقي ثم قفل القواعد القديمة */
async function bootstrapAdmin(username,password,name){
 await fbApp();await loadVer();
 const key=await keyOfUser(username);let user=FB.auth.currentUser;
 if(!user||user.isAnonymous){
  let n=FB.ver[key]||0;
  for(let t=0;t<10;t++){
   try{
    const em=emailFor(key,n);
    if(user&&user.isAnonymous)user=(await user.linkWithCredential(firebase.auth.EmailAuthProvider.credential(em,password))).user;
    else user=(await FB.auth.createUserWithEmailAndPassword(em,password)).user;
    FB.pendingVer=n>0?{key,n}:null;break}
   catch(e){if(e.code==='auth/email-already-in-use'){n++;continue}throw e}}}
 await user.getIdToken(true);
 await profs().doc(user.uid).set({role:'admin',name,username,key,active:true,at:Date.now()});
 if(FB.pendingVer)await setVer(FB.pendingVer.key,FB.pendingVer.n);
 await pub().doc('lock').set({locked:true,at:Date.now()});
 FB.locked=true;return user}
/* نشر بيانات شاشة الدخول العامة (اسم الشركة وقائمة الشركاء) — للمدير فقط */
async function publishPublic(){
 if(!(AU.user&&AU.user.role==='admin')||!FB.locked)return;
 pReconcile();
 const logo=S.logo||'',doc={company:S.company||'',names:S.names.slice(),pids:AUTH.partners.map(p=>p.pid),active:AUTH.partners.map(p=>!!p.uid),logo:logo.length<400000?logo:''},sig=JSON.stringify(doc);
 if(sig===FB.pubSig)return;
 await pub().doc('login').set(doc);FB.pubSig=sig;FB.pub=doc}
async function fbPush(silent){
 if(!AUTH.fb)return;if(AU.mode==='partner')return;if(!navigator.onLine){guardOnline();if(!silent)alert('لا يوجد اتصال بالإنترنت — البرنامج يعمل أون لاين فقط.');return}
 try{
  const db=await fbInit(),clean=JSON.parse(JSON.stringify(S)),imgs=clean.images||{};delete clean.images;delete clean.logo;
  const ts=Date.now(),batch=db.batch();
  batch.set(db.collection('funpark').doc('state'),{data:clean,ts});
  batch.set(db.collection('funpark').doc('meta'),{logo:S.logo||'',ts});
  const isAdm=!FB.locked||(AU.user&&AU.user.role==='admin');
  if(FB.locked)stripSecrets();
  if(isAdm)batch.set(db.collection('funpark').doc('users'),{users:AUTH.users.map(x=>Object.assign({},x)),partners:AUTH.partners.map(x=>Object.assign({},x)),ts});
  await batch.commit();
  if(isAdm)await publishPublic();
  const keys=Object.keys(imgs);
  for(let i=0;i<keys.length;i+=20){const b2=db.batch();keys.slice(i,i+20).forEach(k=>b2.set(db.collection('funpark_blobs').doc('img_'+k),{v:imgs[k],ts}));await b2.commit()}
  const old=(AUTH.blobKeys||[]).filter(k=>!(k in imgs));
  for(let i=0;i<old.length;i+=20){const b3=db.batch();old.slice(i,i+20).forEach(k=>b3.delete(db.collection('funpark_blobs').doc('img_'+k)));await b3.commit()}
  AUTH.blobKeys=keys;AUTH.lastSync=ts;AUTH.lastPushTs=ts;FB.booted=true;FBNO=true;saveAuth();FBNO=false;
  if(!silent){alert('تم رفع البيانات إلى السحابة ✔');render()}
 }catch(e){FB.ok=false;FB.err='فشلت المزامنة: '+e.message;if(!silent)alert(FB.err)}}
async function fbPull(silent){
 if(!AUTH.fb){if(!silent)alert('إعدادات Firebase غير موجودة في ملف js/firebase-config.js.');return false}
 try{
  const db=await fbInit();
  const snap=await db.collection('funpark').doc('state').get();
  if(!snap.exists){if(!silent)alert('لا توجد بيانات على السحابة بعد.');return false}
  const d=snap.data();
  if(!silent&&!confirm('سيتم استبدال البيانات الحالية ببيانات السحابة (آخر تحديث: '+new Date(d.ts).toLocaleString('ar-EG')+').\nينصح بأخذ نسخة احتياطية أولاً. متابعة؟'))return false;
  const meta=(await db.collection('funpark').doc('meta').get()).data()||{};
  const blobs=await db.collection('funpark_blobs').get(),images={};
  blobs.forEach(doc=>{if(doc.id.startsWith('img_'))images[doc.id.slice(4)]=doc.data().v});
  const data=d.data||{};data.logo=meta.logo||'';data.images=images;
  S=upgrade(data);rc={};RT.last=Math.max(RT.last,d.ts||0);
  const udoc=(await db.collection('funpark').doc('users').get()).data();
  if(udoc&&Array.isArray(udoc.users)&&udoc.users.length){AUTH.users=udoc.users;AUTH.partners=udoc.partners||[];RT.ulast=Math.max(RT.ulast,udoc.ts||0)}
  AUTH.lastSync=Date.now();FB.booted=true;FBNO=true;saveAuth();FBNO=false;_save();
  if(!silent){alert('تم جلب البيانات من السحابة ✔');render()}
  return true
 }catch(e){FB.ok=false;FB.err='فشل الجلب: '+e.message;if(!silent)alert(FB.err);return false}}
let fbTimer=null,FBNO=false;
function fbSchedule(){if(!AUTH.auto||!AUTH.fb||!FB.booted)return;clearTimeout(fbTimer);fbTimer=setTimeout(()=>{if(navigator.onLine)fbPush(true);else guardOnline()},600)}
function fbPushNow(){if(!AUTH.fb||!FB.booted)return;clearTimeout(fbTimer);if(navigator.onLine)fbPush(true);else guardOnline()}
/* ---------- المزامنة اللحظية: أي تعديل من المدير يظهر فوراً لدى الشركاء ---------- */
const RT={subs:[],last:0,ulast:0};
const rtDenied=e=>{if(e&&e.code==='permission-denied'&&FB.locked&&AU.mode!=='lock'){alert('تم إيقاف حسابك أو حذفه من قبل المدير.');logout()}};
async function rtStart(){
 if(!AUTH.fb||RT.subs.length)return;
 try{
  const db=await fbInit();
  RT.subs.push(db.collection('funpark').doc('state').onSnapshot(snap=>{
   if(!snap.exists)return;const d=snap.data();if(!d||typeof d.ts!=='number'||d.ts<=RT.last)return;
   RT.last=d.ts;if(d.ts===AUTH.lastPushTs)return;
   const data=d.data||{};
   Promise.all([db.collection('funpark').doc('meta').get(),db.collection('funpark_blobs').get()]).then(([m,b])=>{
    data.logo=(m.exists?(m.data().logo||''):'');data.images={};
    b.forEach(doc=>{if(doc.id.startsWith('img_'))data.images[doc.id.slice(4)]=doc.data().v});
    S=upgrade(data);rc={};_save();render()}).catch(()=>{})},rtDenied));
  RT.subs.push(db.collection('funpark').doc('users').onSnapshot(snap=>{
   const d=snap.exists?snap.data():null;if(!d||typeof d.ts!=='number'||d.ts<=RT.ulast||d.ts===AUTH.lastPushTs)return;
   RT.ulast=d.ts;
   if(Array.isArray(d.users)&&d.users.length){AUTH.users=d.users;AUTH.partners=d.partners||AUTH.partners;FBNO=true;saveAuth();FBNO=false;
    if(AU.mode==='admin'&&AU.user&&FB.locked&&!AUTH.users.find(u=>u.id===AU.user.id&&u.active!==false)){alert('تم إيقاف حسابك أو حذفه من قبل المدير.');logout();return}
    if(AU.mode==='partner'&&!(AUTH.partners[AU.i]||{}).uid&&FB.locked)logout();else render()}},rtDenied));
  FB.ok=true;FB.err='';
 }catch(e){}}
function rtStop(){RT.subs.forEach(s=>{try{s()}catch(e){}});RT.subs=[]}
function syncBadge(){const el=document.getElementById('syncb');if(!el)return;
 if(!AUTH.fb){el.style.display='none';return}
 el.style.display='inline';
 el.textContent=FB.ok?'☁️':(FB.err?'⚠️':'⏳');
 el.title=FB.ok?'متصل بالسحابة — آخر مزامنة: '+(AUTH.lastSync?new Date(AUTH.lastSync).toLocaleString('ar-EG'):''):(FB.err||'جارٍ الاتصال بالسحابة…')}
function guardOnline(){
 const el=document.getElementById('offbar');
 const bad=!!AUTH.fb&&!navigator.onLine;
 if(el)el.style.display=bad?'flex':'none';
 syncBadge();
 return !bad}
async function cloudBoot(){
 guardOnline();
 if(!AUTH.fb||!navigator.onLine||FB.booted)return;
 try{
  const db=await fbInit();
  const snap=await db.collection('funpark').doc('state').get();
  const d=snap.exists?(snap.data()||{}):null;
  const localHas=((S.entries||[]).length+(S.gameDaily||[]).length)>0;
  const cloudHas=!!(d&&d.data&&(((d.data.entries||[]).length+(d.data.gameDaily||[]).length)>0));
  /* السحابة أحدث من آخر رفع لنا → اجلب. غير ذلك (أول مرة / المحلي أحدث / السحابة فارغة) → ارفع المحلي */
  if(AU.mode!=='partner'&&(!d||(d.ts||0)<=(AUTH.lastPushTs||0)||(localHas&&!cloudHas)))await fbPush(true);
  else await fbPull(true);
  guardOnline();rtStart();
 }catch(e){if(!FB.err)FB.err='فشلت المزامنة: '+e.message}}
const fbPullSil=()=>fbPull(true);
addEventListener('online',()=>{guardOnline();if(AUTH.fb){rtStart();fbPullSil()}});
addEventListener('offline',()=>guardOnline());

