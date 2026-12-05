/* =====================================================
   شاشة تسجيل الدخول وتدفقاتها
   ===================================================== */
/* ==================================================
   شاشة الدخول
   ================================================== */
let auTab='',auName=-1,auErr='',auStep='login';
function auMark(){const el=$('#auM');if(!el)return;const pw=el.dataset.pw||'';const s=strength(pw);el.style.width=[0,34,67,100][s]+'%';el.style.background=['#eef1f7','#c23b55','#e6b012','#178f68'][s]}
const LI={
 user:'<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.2 3.6-7 8-7s8 2.8 8 7"/></svg>',
 users:'<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.3c2.2.7 3.5 2.6 3.5 5.7"/></svg>',
 lock:'<svg viewBox="0 0 24 24"><rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></svg>',
 eye:'<svg viewBox="0 0 24 24"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
 eyeOff:'<svg viewBox="0 0 24 24"><path d="M3 3l18 18M10.6 5.1A9.7 9.7 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4M6.5 6.6C3.8 8.4 2 12 2 12s3.6 7 10 7c1.7 0 3.2-.4 4.5-1"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>',
 check:'<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'};
function pwField(label,name,ph){return`<label class="lg-field auPw"><span>${label}</span><div class="lg-input">${LI.lock}<input type="password" name="${name}" required autocomplete="new-password" readonly onfocus="this.removeAttribute('readonly')" autocapitalize="off" spellcheck="false" placeholder="${ph||label}" data-meter="1"><button type="button" class="lg-eye" data-au="eye" aria-label="إظهار كلمة المرور">${LI.eye}</button></div></label>`}
function lgField(label,inner,icon){return`<label class="lg-field"><span>${label}</span><div class="lg-input">${icon||LI.user}${inner}</div></label>`}
function authUI(){
 const left=Math.max(0,Math.ceil((AUTH.lockUntil-Date.now())/1000));
 const P0=(FB.locked&&FB.pub)||null,logo=(P0&&P0.logo)||S.logo||FPLOGO,coName=(P0&&P0.company)||S.company,pNames=P0?P0.names:S.names;
 brandHead(coName,logo);
 const lg=`<div class="lg-logo has-img"><img src="${logo}" alt=""></div>`;
 const shell=(title,hint,body)=>`<div class="lg"><div class="lg-card">
  <div class="lg-side">${lg}<h2>${esc(coName)}</h2><p>نظام إدارة الملاهي المتكامل</p>
   <ul><li>${LI.check}داشبورد شامل ورسوم بيانية وتحليلات دقيقة</li><li>${LI.check}بوابة شركاء آمنة — عرض فقط مع تصدير PDF</li><li>${LI.check}مزامنة سحابية وحسابات مشفّرة</li></ul></div>
  <div class="lg-main"><div class="lg-mob-brand">${lg}<div class="lg-bt"><b>${esc(coName)}</b><small>نظام إدارة الملاهي</small></div></div>
   <h1>${title}</h1>${hint?`<p class="lg-sub">${hint}</p>`:''}${body}</div></div></div>`;
 const errs=(left?`<div class="lg-err">تم قفل الدخول مؤقتاً بعد محاولات فاشلة. انتظر <b>${left}</b> ثانية.</div>`:'')+(auErr?`<div class="lg-err">${auErr}</div>`:'');
 if(location.protocol==='file:'){
  $('#auth').innerHTML=shell('البرنامج يعمل أون لاين فقط','هذا النظام لا يعمل محلياً على الجهاز — افتحه من الرابط الإلكتروني الخاص بموقعك بعد رفع الملفات.',`<p class="auNote">خطوات النشر السريعة موجودة في ملف <b>deploy/README.md</b> — ارفع الملفات على GitHub وفعّل Firebase من الإعدادات.</p>`);return}
 const linkM=(location.hash||'').match(/^#p=(\d+)$/);
 if(linkM){auName=+linkM[1];auTab='partner'}
 if(auStep==='setup'){
  $('#auth').innerHTML=shell('إنشاء حساب المدير','خطوة أخيرة — أنشئ حساب المدير الذي له كل الصلاحيات',`${errs}
  <form class="auForm" id="auSetupForm">
  ${lgField('الاسم الكامل','<input name="name" required placeholder="الاسم كما يظهر في النظام">')}
  ${lgField('اسم المستخدم (بدون إيميل)','<input name="username" required autocomplete="off" readonly onfocus="this.readOnly=false" autocapitalize="off" placeholder="كلمة أو كلمتين بدون أرقام">')}
  ${pwField('كلمة المرور','pw')}${pwField('تأكيد كلمة المرور','pw2')}
  <div class="auMeter"><i id="auM" data-pw=""></i></div>
  <p class="auNote">اسم المستخدم: <b>كلمة أو كلمتين بينهما مسافة</b> بدون أرقام.<br>كلمة المرور: <b>أرقام فقط أو أرقام وحروف</b> (6 أحرف على الأقل). احفظها في مكان آمن.</p>
  <button class="lg-btn">إنشاء حساب المدير والدخول</button></form>`);auMark();return}
 if(!auTab&&!linkM){
  $('#auth').innerHTML=shell('مرحباً بك','اختر نوع الدخول للمتابعة.',`${errs}<div class="lg-roles">
   <button type="button" class="lg-rolebtn" data-au="atab" data-id="admin">${LI.lock}<b>دخول المدير</b><small>الإدارة والموظفون بالصلاحيات المحددة</small></button>
   <button type="button" class="lg-rolebtn" data-au="atab" data-id="partner">${LI.users}<b>دخول شريك</b><small>عرض الأرباح والتقارير فقط</small></button></div>`);return}
 const back=linkM?'':`<button type="button" class="lg-link" data-au="atab" data-id="">رجوع</button>`;
 if(auTab==='partner'){
  $('#auth').innerHTML=shell('دخول الشريك','اختر اسمك وأدخل الرقم السري الذي حدّده لك المدير.',`${errs}
  <form class="auForm" id="auPForm">
   <label class="lg-field"><span>اختر اسمك</span><div class="lg-input">${LI.user}<select name="idx">${pNames.map((n,i)=>`<option value="${i}" ${i===auName?'selected':''}>${esc(n)}</option>`).join('')}</select></div></label>
   ${lgField('الرقم السري','<input type="password" name="pin" required inputmode="numeric" maxlength="8" autocomplete="new-password" readonly onfocus="this.readOnly=false" placeholder="الرقم السري">',LI.lock)}
   <button class="lg-btn">دخول</button>${back}
   <p class="auNote">الدخول <b>عرض فقط</b> مع إمكانية التصدير. إذا لم يكن لديك رقم سري تواصل مع المدير.</p></form>`);return}
 $('#auth').innerHTML=shell('دخول المدير','أدخل اسم المستخدم وكلمة المرور للمتابعة.',`${errs}
  <form class="auForm" id="auAForm">
   ${lgField('اسم المستخدم','<input name="username" required autocomplete="off" readonly onfocus="this.readOnly=false" autocapitalize="off" spellcheck="false" placeholder="اسم المستخدم">')}
   ${pwField('كلمة المرور','password')}
   <label class="lg-remember"><input type="checkbox" name="remember" checked><span>ابقَ مسجلاً على هذا الجهاز</span></label>
   <button class="lg-btn">تسجيل الدخول</button>${back}</form>`)}

/* ---------- رسائل الأخطاء ---------- */
function authErrMsg(e){const c=(e&&e.code)||'';
 if(/invalid-credential|wrong-password|user-not-found|invalid-email|invalid-login/.test(c))return 'اسم المستخدم أو كلمة المرور غير صحيحة';
 if(c==='auth/too-many-requests')return 'محاولات كثيرة خاطئة — حاول لاحقاً بعد دقائق';
 if(c==='auth/network-request-failed'||!navigator.onLine)return 'تعذر الاتصال بالإنترنت';
 if(c==='permission-denied'||c==='auth/user-disabled'||/permission/i.test((e&&e.message)||''))return 'لا تملك صلاحية الدخول — تواصل مع المدير';
 return (e&&e.message)||'تعذر تسجيل الدخول'}
const isBadCred=e=>/invalid-credential|wrong-password|user-not-found|invalid-login/.test((e&&e.code)||'');
function authBusy(){document.querySelectorAll('#auth .lg-btn').forEach(b=>b.disabled=true)}
function failMark(){AUTH.fails=(AUTH.fails||0)+1;if(AUTH.fails>=5){AUTH.lockUntil=Date.now()+[30,60,300][Math.min(2,Math.floor(AUTH.fails/5)-1)]*1000;AUTH.fails=0}saveAuth()}

/* ---------- الدخول بعد نجاح Firebase Auth ---------- */
async function enterFromUser(user){
 const p=await loadProfile(user.uid).catch(()=>null);
 if(!p||p.active===false){try{await FB.auth.signOut()}catch(e){}return 'الحساب غير مفعّل أو موقوف — تواصل مع المدير'}
 AU.fbUser=user;AU.profile=p;AU.legacy=false;
 if(p.role==='partner'){
  AU.mode='partner';AU.user=null;AU.i=-1;pmSel=[];
  await fbPull(true).catch(()=>{});pReconcile();
  let i=AUTH.partners.findIndex(c=>c.uid===user.uid);if(i<0)i=AUTH.partners.findIndex(c=>c.pid===p.pid);
  if(i<0){try{await FB.auth.signOut()}catch(e){}AU.mode='lock';return 'تعذر العثور على حسابك في قائمة الشركاء — تواصل مع المدير'}
  AU.i=i;tab='dash';auErr='';authHide();render();cloudBoot();return ''}
 AU.mode='admin';
 await cloudBoot();
 AU.user=AUTH.users.find(x=>x.uid===user.uid)||AUTH.users.find(x=>x.username&&p.username&&x.username.toLowerCase()===String(p.username).toLowerCase())||{id:user.uid,uid:user.uid,name:p.name||'',username:p.username||'',role:p.role==='admin'?'admin':'user',tabs:null,active:true};
 if(!AU.user.uid)AU.user.uid=user.uid;
 auErr='';authHide();render();return ''}
function enterLegacy(u,remember){AU.mode='admin';AU.user=u;AU.i=-1;AU.legacy=true;auErr='';sessSet({kind:'admin',id:u.id,remember});authHide();render();cloudBoot()}
async function logout(){sessClear();try{localStorage.removeItem('funpark-had')}catch(e){}try{if(FB.auth)await FB.auth.signOut()}catch(e){}AU.mode='lock';AU.user=null;AU.i=-1;AU.fbUser=null;AU.profile=null;auErr='';auStep='login';auTab='';document.documentElement.classList.remove('authed');document.body.classList.remove('menu');rtStop();FB.booted=false;if(FB.locked)await loadPublic();authUI()}
function authHide(){document.documentElement.classList.add('authed');try{localStorage.setItem('funpark-had','1')}catch(e){}}

async function doAdminLogin(f){
 if(AUTH.lockUntil>Date.now()){auErr='';authUI();return}
 const un=String(f.username||'').trim().replace(/\s+/g,' '),pw=String(f.password||'');
 if(!AUTH.fb){auErr='لم يتم إعداد Firebase — الصق إعداداتك في ملف js/firebase-config.js';authUI();return}
 authBusy();
 try{
  await fbApp();await readLock();
  await Promise.race([window.bootBack||0,new Promise(r=>setTimeout(r,8000))]); /* انتظر اكتمال جلب الحسابات من السحابة */
  const key=await keyOfUser(un);
  let cred=null;
  try{cred=await accSignIn(key,pw,!!f.remember)}catch(e){if(!isBadCred(e))throw e}
  if(cred){
   const p=await loadProfile(cred.user.uid).catch(()=>null);
   if(!p&&!FB.locked){return await migrateAdmin(un,pw,'',true)}   /* حساب أُنشئ ولم يكتمل ملفه */
   const msg=await enterFromUser(cred.user);
   if(msg){auErr=msg;authUI()}
   AUTH.fails=0;saveAuth();return}
  if(!FB.locked)return await legacyLogin(un,pw,!!f.remember);
  failMark();auErr='اسم المستخدم أو كلمة المرور غير صحيحة';authUI()
 }catch(e){auErr=authErrMsg(e);authUI()}}

/* الدخول القديم (قبل الترقية) — يعمل فقط طالما لم تُقفل القواعد القديمة */
async function legacyLogin(un,pw,remember){
 const u=AUTH.users.find(x=>x.username&&x.username.toLowerCase()===un.toLowerCase()&&x.active&&x.hash);
 if(!u||hashPw(pw,u.salt)!==u.hash){failMark();auErr='اسم المستخدم أو كلمة المرور غير صحيحة';authUI();return}
 AUTH.fails=0;saveAuth();
 if(u.role==='admin'){
  if(!AUTH.bootstrapped&&u.username==='admin'){AU.user=u;auStep='setup';authUI();return}
  if(!confirm('ترقية الأمان: سيتحول حسابك إلى حساب Firebase حقيقي وتُقفل الصلاحيات المفتوحة القديمة.\nبعد الترقية يحتاج بقية المستخدمين والشركاء إلى كلمة مرور / رقم سري جديد تحدده لهم من الإعدادات.\nمتابعة؟')){authUI();return}
  return await migrateAdmin(u.username,pw,u.name,false,u)}
 enterLegacy(u,remember)}
async function migrateAdmin(un,pw,name,existing,u){
 try{
  const user=await bootstrapAdmin(un.toLowerCase(),pw,name||(u&&u.name)||un);
  AU.mode='admin';
  const rec=u||AUTH.users.find(x=>x.username&&x.username.toLowerCase()===un.toLowerCase())||{id:uid(),name:name||un,username:un.toLowerCase(),role:'admin',tabs:null,active:true};
  rec.uid=user.uid;rec.role='admin';if(!AUTH.users.includes(rec))AUTH.users.push(rec);
  AUTH.users.forEach(x=>{if(!x.uid)x.pending=true});
  AUTH.partners.forEach(c=>{if(!c.uid)c.pending=true});
  stripSecrets();AUTH.bootstrapped=true;saveAuth();
  AU.fbUser=user;AU.user=rec;AU.profile={role:'admin'};AU.legacy=false;
  authHide();render();await fbPush(true);cloudBoot();
  alert('تمت ترقية الأمان بنجاح ✔\nالدخول الآن بحسابات Firebase حقيقية.\nالمستخدمون والشركاء الآخرون: عيّن لكل منهم كلمة مرور / رقماً سرياً جديداً من الإعدادات.')
 }catch(e){auErr=authErrMsg(e)+' — '+(e&&e.code||'');authUI()}}
async function doSetup(f){
 const name=String(f.name||'').trim(),un=String(f.username||'').trim().replace(/\s+/g,' ').toLowerCase(),pw=String(f.pw||''),pw2=String(f.pw2||'');
 if(!name){auErr='اكتب اسم المدير';authUI();return}
 if(!unameOk(un)){auErr='اسم المستخدم: كلمة أو كلمتين بينهما مسافة (حروف بدون أرقام)';authUI();return}
 if(un==='admin'){auErr='اسم المستخدم مستخدم بالفعل — اختر اسماً آخر';authUI();return}
 if(!pwOk(pw)){auErr='كلمة المرور: أرقام فقط أو أرقام وحروف — 6 أحرف على الأقل';authUI();return}
 if(pw!==pw2){auErr='تأكيد كلمة المرور غير مطابق';authUI();return}
 authBusy('جارٍ إنشاء الحساب…');
 try{
  await fbApp();
  if(!FB.auth.currentUser){await FB.auth.signInAnonymously()}
  const user=await bootstrapAdmin(un,pw,name);
  const rec={id:uid(),uid:user.uid,name,username:un,role:'admin',tabs:null,active:true};
  AUTH.users=[rec];AUTH.partners.forEach(c=>{c.uid=''});stripSecrets();AUTH.bootstrapped=true;AUTH.fails=0;saveAuth();auStep='login';
  AU.mode='admin';AU.fbUser=user;AU.user=rec;AU.profile={role:'admin'};authHide();render();await fbPush(true);cloudBoot();
  alert('تم إنشاء حساب المدير بنجاح ✔\nاسم المستخدم: '+un+'\nاحتفظ بكلمة المرور في مكان آمن.')
 }catch(e){auErr=authErrMsg(e);auStep='setup';authUI()}}
async function doPartnerLogin(f){
 if(AUTH.lockUntil>Date.now()){authUI();return}
 const i=+f.idx,pin=String(f.pin||'');
 if(!AUTH.fb){auErr='لم يتم إعداد Firebase';authUI();return}
 authBusy();
 try{
  await fbApp();await readLock();
  if(FB.locked){
   await loadPublic();const P0=FB.pub||{},pid=(P0.pids||[])[i];
   if(!pid||!(P0.active||[])[i]){auErr='الدخول غير مفعّل لهذا الشريك بعد. تواصل مع المدير لتحديد الرقم السري.';authUI();return}
   const cred=await accSignIn(keyOfPartner(pid),pinX(pin),true);
   const msg=await enterFromUser(cred.user);if(msg){auErr=msg;authUI()}
   AUTH.fails=0;saveAuth();return}
  const c=AUTH.partners[i];
  if(!c||!c.pinHash){auErr='الدخول غير مفعّل لهذا الشريك بعد. تواصل مع المدير لتحديد الرقم السري.';authUI();return}
  if(hashPin(pin,c.pinSalt)!==c.pinHash){failMark();auErr='الرقم السري غير صحيح';authUI();return}
  AU.mode='partner';AU.i=i;AU.user=null;AU.legacy=true;auErr='';pmSel=[];
  sessSet({kind:'partner',i,remember:true});authHide();tab='dash';render();cloudBoot()
 }catch(e){if(isBadCred(e)){failMark();auErr='الرقم السري غير صحيح'}else auErr=authErrMsg(e);authUI()}}
