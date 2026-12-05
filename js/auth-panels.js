/* =====================================================
   لوحات الإعدادات: المستخدمون / صلاحيات الشركاء / المزامنة
   ===================================================== */
/* ==================================================
   لوحات الإعدادات: المستخدمون / صلاحيات الشركاء / المزامنة
   ================================================== */
function usersPanel(){
 const u=AU.user;
 let h=card('تغيير كلمة مرور حسابي',`<form id="auPwForm" class="row">
  <label>كلمة المرور الحالية<input type="password" name="cur" required autocomplete="current-password"></label>
  <label>كلمة المرور الجديدة<input type="password" name="pw" required autocomplete="new-password" data-meter="1"></label>
  <label>تأكيد كلمة المرور<input type="password" name="pw2" required autocomplete="new-password"></label>
  <button class="btn pri">تغيير كلمة المرور</button></form><div class="auMeter"><i id="auM"></i></div>
  <p class="note">كلمة المرور: <b>أرقام فقط أو أرقام وحروف</b> (6 أحرف على الأقل). التغيير يسري على هذا الحساب فقط.</p>`);
 h+=card('إضافة مستخدم جديد',`<form id="auUserForm" class="grid">
  <label>الاسم<input name="name" required></label>
  <label>اسم المستخدم (بدون إيميل)<input name="username" required autocomplete="off" placeholder="كلمة أو كلمتين بدون أرقام"></label>
  <label>كلمة المرور<input type="password" name="pw" required autocomplete="new-password" data-meter="1" placeholder="أرقام أو أرقام وحروف"></label>
  <label>تأكيد كلمة المرور<input type="password" name="pw2" required autocomplete="new-password"></label>
  <label>الصلاحية<select name="role"><option value="user">مستخدم — شاشات محددة</option><option value="admin">مدير — كل الصلاحيات</option></select></label>
  <div style="grid-column:1/-1"><div class="auSec">الشاشات المسموحة (للمستخدم المخصص)</div><div class="auGrp">
  ${Object.entries(TABS).filter(([k])=>k!=='set').map(([k,v])=>`<label class="auChk"><input type="checkbox" data-newut="${k}" ${k==='dash'?'checked':''}> ${esc(v)}</label>`).join('')}</div></div>
  <button class="btn pri">إضافة المستخدم</button></form>
  <p class="note">المدير يرى كل الشاشات. المستخدم المخصص يرى الشاشات المحددة فقط ولا يدخل الإعدادات.</p>`);
 h+=card('المستخدمون ('+AUTH.users.length+')',AUTH.users.map(x=>`<div class="auBox"><h4>${esc(x.name)} ${u&&x.id===u.id?'<span class="note">(حسابك الحالي)</span>':''} ${x.active?'':'<span class="dsum bad">موقوف</span>'} ${(x.uid||!FB.locked)?'':'<span class="dsum bad">غير مفعّل — عيّن كلمة مرور جديدة</span>'}</h4>
  <p class="note">اسم المستخدم: <b>${esc(x.username)}</b> — ${x.role==='admin'?'مدير بكل الصلاحيات':'مستخدم مخصص'}</p>
  ${x.role!=='admin'?`<div class="auSec">الشاشات المسموحة</div><div class="auGrp">${Object.entries(TABS).filter(([k])=>k!=='set').map(([k,v])=>`<label class="auChk"><input type="checkbox" data-ut="${k}" data-id="${esc(x.id)}" ${(x.tabs||[]).includes(k)?'checked':''}> ${esc(v)}</label>`).join('')}</div>`:''}
  <div class="row" style="margin:10px 0 0">
   <button class="btn" data-au="pwreset" data-id="${esc(x.id)}">تعيين كلمة مرور</button>
   <button class="btn" data-au="utoggle" data-id="${esc(x.id)}">${x.active?'إيقاف الحساب':'تفعيل الحساب'}</button>
   ${u&&x.id!==u.id&&AUTH.users.length>1?`<button class="btn del" data-au="udel" data-id="${esc(x.id)}">حذف المستخدم</button>`:''}
  </div></div>`).join(''));
 return h}
function pAccessPanel(){
 pReconcile();
 return card('روابط دخول الشركاء والصلاحيات',`<p class="note">لكل شريك: <b>رقم سري</b> يحدده المدير (يدخل باختيار اسمه + الرقم السري فقط)، و<b>شاشات محددة</b> يراها، وما يظهر <b>بالظبط</b> في كل شاشة، و<b>شهور مسموحة</b> (شهر واحد أو عدة أشهر للمقارنة). الدخول <b>عرض فقط</b> مع تصدير PDF. انسخ الرابط وأعطه للشريك.</p>`)+
 S.names.map((n,i)=>{const c=AUTH.partners[i],on=!!(c.uid||(!FB.locked&&c.pinHash));return`<div class="auBox"><h4>${esc(n)} ${on?'<span class="dsum ok">مفعّل</span>':'<span class="dsum bad">غير مفعّل — حدد رقماً سرياً جديداً</span>'}</h4>
  <div class="row">
   <label>الرقم السري (4 إلى 8 أرقام)<input type="text" data-pin="${i}" value="" placeholder="${on?'•••• (محفوظ)':'لم يُحدد'}" inputmode="numeric" maxlength="8" style="max-width:170px"></label>
   <button class="btn pri" data-au="pinsave" data-id="${i}">حفظ الرقم السري</button>
   <button class="btn" data-au="pingen" data-id="${i}">توليد رقم عشوائي</button>
   <label style="flex:1 1 280px">رابط الدخول الخاص به<input readonly value="${esc(partnerLink(i))}" onclick="this.select()" style="direction:ltr;text-align:left"></label>
   <button class="btn" data-au="linkcopy" data-id="${i}">نسخ الرابط</button>
  </div>
  <div class="auSec">الشهور المسموحة</div>
  <div class="row"><label>النوع<select data-pmm="${i}"><option value="all" ${c.months.mode==='all'?'selected':''}>كل الشهور (تُضاف تلقائياً)</option><option value="list" ${c.months.mode==='list'?'selected':''}>شهور محددة يدوياً</option></select></label>
  ${c.months.mode==='list'?`<div class="auGrp" style="flex:1 1 100%">${months().map(m=>`<label class="auChk"><input type="checkbox" data-pmo="${i}" value="${m}" ${c.months.list.includes(m)?'checked':''}> ${mname(m)}</label>`).join('')}</div>
   <p class="note">${c.months.list.length>1?'سيظهر للشريك اختيار كل شهر على حدة أو مقارنة عدة أشهر معاً.':'حدد شهرين على الأقل للمقارنة.'}</p>`:'<p class="note">الشريك يرى كل الشهور المسجلة، ويمكنه مقارنتها.</p>'}</div>
  <div class="auSec">الشاشات — اضغط «عرض» أو «إخفاء» أمام كل عنصر (جدول أو رسم بياني)</div>
  ${Object.entries(PVT).map(([k,v])=>{const inTab=(c.tabs||[]).includes(k),secs=secOf(c,k);return`<div class="auScr">
  <div class="auScrH"><b>${esc(v)}</b>
   <button type="button" class="auTog ${inTab?'on':'off'}" data-au="ptog" data-id="${i}" data-k="${k}">${inTab?'الشاشة ظاهرة':'الشاشة مخفية'}</button>
   ${inTab?`<button type="button" class="auMini" data-au="pall" data-id="${i}" data-k="${k}">عرض الكل</button><button type="button" class="auMini" data-au="pnone" data-id="${i}" data-k="${k}">إخفاء الكل</button>`:''}</div>
  ${inTab?`<div class="auRows">${Object.entries(PVS[k]).map(([sk,sl])=>{const on=secs.includes(sk);return`<div class="auRow"><span>${esc(sl)}</span><button type="button" class="auTog ${on?'on':'off'}" data-au="psecTog" data-id="${i}" data-k="${k}" data-s="${sk}">${on?'عرض':'إخفاء'}</button></div>`}).join('')}</div>`:''}</div>`}).join('')}
  </div>`}).join('')}
function syncPanel(){
 const st=FB.ok?`<div class="al ok">✓ متصل بالسحابة — آخر مزامنة: ${AUTH.lastSync?new Date(AUTH.lastSync).toLocaleString('ar-EG'):'لم تتم بعد'}</div>`:FB.err?`<div class="al bad">${esc(FB.err)}</div>`:'<div class="al">الوضع المحلي — البيانات محفوظة على هذا الجهاز. أضف إعدادات Firebase بالأسفل ليصبح البرنامج أون لاين.</div>';
 return card('المزامنة السحابية (Firebase)',st+`<form id="auFbForm" class="grid">
  <label style="grid-column:1/-1">إعدادات Firebase (firebaseConfig) — الأسهل: افتح ملف <b>js/config.js</b> والصق الكائن فيه مباشرة (له الأولوية)، أو الصقه هنا<textarea name="cfg" rows="7" placeholder='{"apiKey":"...","authDomain":"...","projectId":"...","appId":"..."}'>${esc(AUTH.fb||'')}</textarea></label>
  <label style="flex-direction:row;align-items:center;gap:8px"><input type="checkbox" name="auto" ${AUTH.auto?'checked':''} style="width:auto;min-height:auto"> مزامنة تلقائية بعد كل تعديل</label>
  <button class="btn pri">اتصال وحفظ الإعدادات</button></form>
  <div class="row"><button class="btn pri" data-au="push">رفع البيانات إلى السحابة الآن</button><button class="btn" data-au="pull">جلب البيانات من السحابة</button>${AUTH.fb?'<button class="btn del" data-au="fbclear">فصل الاتصال</button>':''}</div>
  <p class="note">المزامنة تشمل كل الحركات والإعدادات والشركاء والمستخدمين والصور. البرنامج يعمل بالكامل بدون إنترنت (البيانات محفوظة محلياً) وتتم المزامنة تلقائياً عند عودة الاتصال.<br>⚠ إذا ظهرت البيانات على جهاز واحد فقط: تأكد من تفعيل <b>Email/Password</b> و<b>Anonymous</b> في Firebase ونشر <b>firestore.rules</b>، ثم من الجهاز الذي به البيانات اضغط «رفع البيانات إلى السحابة الآن» وتأكد من ظهور رسالة النجاح، وبعدها افتح الرابط من أي جهاز آخر.</p>`)+
 card('النشر على الإنترنت (GitHub)',`<p class="note">١. أنشئ مستودعاً (Repository) على GitHub وارفع هذا الملف باسم <b>index.html</b>.<br>
  ٢. من Settings ← Pages فعّل النشر من فرع <b>main</b> — سيصبح الموقع أون لاين على رابط GitHub Pages.<br>
  ٣. أنشئ مشروعاً على <b>Firebase</b> ← فعّل <b>Firestore</b> و<b>Authentication (Anonymous)</b> ← انسخ إعدادات التطبيق وضعها في الأعلى.<br>
  ٤. ارفع ملفات مجلد <b>deploy/</b> المرفقة (GitHub Actions + firebase.json + firestore.rules) لتفعيل النشر التلقائي وحماية قاعدة البيانات.<br>
  الخطوات الكاملة بالصور في ملف <b>deploy/README.md</b>.</p>`)}

