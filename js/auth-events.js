/* =====================================================
   التفاف على دوال البرنامج الأصلية + أحداث الدخول والصلاحيات
   ===================================================== */
/* ==================================================
   التفاف على دوال البرنامج الأصلية (بدون تغيير مضمونها)
   ================================================== */
/* تصدير اللوحات لاستخدامها من شاشة الإعدادات الأصلية */
window.usersPanel=usersPanel;window.pAccessPanel=pAccessPanel;window.syncPanel=syncPanel;
window.fpPartnerRemoved=function(i){if(!Array.isArray(AUTH.partners))return;AUTH.partners.splice(i,1);AUTH.partners.forEach((p,j)=>p.i=j);saveAuth()};
window.fpResetAll=async function(){const fb=fileCfg();AUTH=authDefault();AUTH.fb=fb;saveAuth();if(fb&&navigator.onLine){try{await fbPush(true)}catch(e){}}};
window.fpResetPartners=function(){AUTH.partners=[];saveAuth()};

const _render=render,_save=save,_navDraw=navDraw;
const _sa=saveAuth;saveAuth=function(){_sa();if(!FBNO)fbSchedule()};
render=function(){
 syncBadge();
 if(AU.mode==='partner'){renderPartner();return}
 const u=AU.user;
 if(u&&u.role!=='admin'&&Array.isArray(u.tabs)&&u.tabs.length&&!u.tabs.includes(tab))tab=u.tabs.includes('dash')?'dash':u.tabs[0];
 _render();
 if(AU.mode!=='admin')return;
 const box=$('#userbox');
 if(box)box.innerHTML=`<span class="auChip">👤 <b>${esc(AU.user.name)}</b>${AU.user.role!=='admin'?' — مستخدم':''}</span>`;
 const l=$('#logo');if(l&&!S.logo){l.hidden=false;l.src=FPLOGO}
 const pb=$('#pbox');if(pb)pb.style.display=''};
save=function(){_save();fbPushNow()};
navDraw=function(){
 if(AU.mode==='partner'){navPartner(pCfg(AU.i));return}
 _navDraw();
 const u=AU.user;
 const allowed=u&&u.role!=='admin'&&Array.isArray(u.tabs)?Object.keys(TABS).filter(k=>u.tabs.includes(k)):Object.keys(TABS);
 if(u&&u.role!=='admin'&&Array.isArray(u.tabs)){
  document.querySelectorAll('#nav [data-tab]').forEach(b=>{if(!u.tabs.includes(b.dataset.tab))b.remove()});
  document.querySelectorAll('#nav .gh').forEach(g=>{const box=g.nextElementSibling;if(box&&box.classList.contains('gb')&&!box.querySelector('[data-tab]')){g.remove();box.remove()}})}
 const bn=$('#bottom');
 if(bn)bn.innerHTML=allowed.map(k=>nb(k,TABS[k]||k)).join('')+`<button type="button" class="nv" data-au="logout"><svg viewBox="0 0 24 24"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/></svg><span>خروج</span></button>`;
 const nav=$('#nav');
 if(nav&&!nav.querySelector('.auside'))nav.insertAdjacentHTML('afterbegin',`<div class="auside"><b>👤 ${esc(u?u.name:'')}</b><button class="btn" data-au="logout">تسجيل الخروج</button></div>`)};

/* ==================================================
   الأحداث
   ================================================== */
const needAdmin=()=>{if(FB.locked&&FB.auth&&FB.auth.currentUser&&!FB.auth.currentUser.isAnonymous&&AU.user&&AU.user.role==='admin')return true;alert('إدارة الحسابات تتطلب دخول المدير بحساب Firebase (بعد ترقية الأمان).');return false};
const busyBtn=(b,on)=>{if(b){b.disabled=on;if(on)b.dataset.t=b.textContent,b.textContent='⏳ …';else if(b.dataset.t)b.textContent=b.dataset.t}};
document.addEventListener('click',async ev=>{
 const b=ev.target.closest('[data-au]');if(!b)return;
 const a=b.dataset.au,id=b.dataset.id;
 if(a==='atab'){auTab=id;auErr='';authUI()}
 else if(a==='eye'){const box=b.closest('.auPw'),inp=box&&box.querySelector('input');if(inp){const show=inp.type==='password';inp.type=show?'text':'password';b.innerHTML=show?LI.eyeOff:LI.eye}}
 else if(a==='logout'||a==='plogout'){logout()}
 else if(a==='ppdf'){window.print()}
 else if(a==='pm'){const m=b.dataset.m;pmSel=pmSel.includes(m)?pmSel.filter(x=>x!==m):[...pmSel,m];render()}
 else if(a==='pmall'){pmSel=[];render()}
 else if(a==='pwreset'){const x=AUTH.users.find(t=>t.id===id);if(!x)return;const p=prompt('كلمة المرور الجديدة لـ '+x.name+' (أرقام فقط أو أرقام وحروف — 6 أحرف على الأقل):');if(!p)return;if(!pwOk(p)){alert('كلمة المرور غير مطابقة للقواعد: أرقام فقط أو أرقام وحروف — 6 أحرف على الأقل.');return}
  if(!needAdmin())return;busyBtn(b,true);
  provision(await keyOfUser(x.username),p,{role:x.role==='admin'?'admin':'user',name:x.name,username:x.username,active:x.active!==false},x.uid||'').then(async uid=>{x.uid=uid;delete x.pending;saveAuth();await fbPush(true);alert('تم تغيير كلمة المرور ✔\nسيُسجَّل خروج '+x.name+' من أجهزته ويدخل بالكلمة الجديدة.');rerender()},e=>{busyBtn(b,false);alert('تعذّر تغيير كلمة المرور: '+authErrMsg(e))})}
 else if(a==='utoggle'){const x=AUTH.users.find(t=>t.id===id);if(!x)return;if(x.id===(AU.user&&AU.user.id)){alert('لا يمكنك إيقاف حسابك الحالي.');return}x.active=!x.active;saveAuth();if(x.uid&&FB.locked)profs().doc(x.uid).update({active:x.active}).catch(e=>alert('تعذّر تحديث الحساب: '+authErrMsg(e)));rerender()}
 else if(a==='udel'){const x=AUTH.users.find(t=>t.id===id);if(!x)return;if(x.role==='admin'&&AUTH.users.filter(t=>t.role==='admin').length<2){alert('لا يمكن حذف آخر مدير.');return}if(!confirm('حذف المستخدم '+x.name+'؟ سيُغلق حسابه فوراً حتى لو كان مفتوحاً الآن.'))return;busyBtn(b,true);try{if(x.uid&&FB.locked)await profs().doc(x.uid).delete()}catch(e){busyBtn(b,false);alert('تعذّر حذف المستخدم: '+authErrMsg(e));return}AUTH.users=AUTH.users.filter(t=>t.id!==id);saveAuth();try{await fbPush(true)}catch(e){}rerender()}
 else if(a==='pinsave'||a==='pingen'){
  let v;if(a==='pinsave'){const inp=document.querySelector('[data-pin="'+id+'"]');v=(inp&&inp.value||'').trim();if(!/^\d{4,8}$/.test(v)){alert('الرقم السري لازم يكون من 4 إلى 8 أرقام.');return}}
  else v=String(Math.floor(1000+Math.random()*9000));
  if(!needAdmin())return;busyBtn(b,true);pReconcile();const c=AUTH.partners[+id];
  provision(keyOfPartner(c.pid),pinX(v),{role:'partner',name:S.names[+id],pid:c.pid,active:true},c.uid||'').then(async uid=>{c.uid=uid;delete c.pending;saveAuth();await fbPush(true);alert(a==='pinsave'?'تم حفظ الرقم السري للشريك ✔':'الرقم السري الجديد للشريك '+S.names[+id]+':\n'+v+'\nأعطِه للشريك واحتفظ به.');rerender()},e=>{busyBtn(b,false);alert('تعذّر حفظ الرقم السري: '+authErrMsg(e))})}
 else if(a==='linkcopy'){const txt=partnerLink(+id),done=()=>alert('تم نسخ الرابط ✔\n'+txt);
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(txt).then(done,()=>prompt('انسخ الرابط يدوياً:',txt));else prompt('انسخ الرابط يدوياً:',txt)}
 else if(a==='ptog'){const c=AUTH.partners[+id],k=b.dataset.k;
  if((c.tabs||[]).includes(k)){c.tabs=c.tabs.filter(x=>x!==k);delete c.sec[k]}else c.tabs=[...new Set([...(c.tabs||[]),k])];
  saveAuth();rerender()}
 else if(a==='pall'){const c=AUTH.partners[+id];c.sec[b.dataset.k]=Object.keys(PVS[b.dataset.k]);saveAuth();rerender()}
 else if(a==='pnone'){const c=AUTH.partners[+id];c.sec[b.dataset.k]=[];saveAuth();rerender()}
 else if(a==='psecTog'){const c=AUTH.partners[+id],k=b.dataset.k,s=b.dataset.s,cur=secOf(c,k);
  c.sec[k]=cur.includes(s)?cur.filter(x=>x!==s):[...new Set([...cur,s])];saveAuth();rerender()}
 else if(a==='offretry'){guardOnline();if(AUTH.fb&&navigator.onLine)cloudBoot()}
 else if(a==='push'){fbPush(false)}
 else if(a==='pull'){fbPull(false)}
 else if(a==='fbclear'){if(!confirm('فصل الاتصال بالسحابة؟ ستبقى البيانات محفوظة محلياً.'))return;AUTH.fb='';FB.ok=false;FB.err='';saveAuth();rerender()}});
document.addEventListener('submit',ev=>{
 const id=ev.target.id;if(!id)return;
 const f=Object.fromEntries(new FormData(ev.target));
 if(id==='auAForm'){doAdminLogin(f);return}
 if(id==='auPForm'){doPartnerLogin(f);return}
 if(id==='auSetupForm'){doSetup(f);return}
 if(id==='auPwForm'){
  if(!FB.auth||!FB.auth.currentUser||FB.auth.currentUser.isAnonymous){alert('هذه الميزة تعمل مع حسابات Firebase بعد ترقية الأمان.');return}
  if(!pwOk(String(f.pw||''))){alert('كلمة المرور: أرقام فقط أو أرقام وحروف — 6 أحرف على الأقل');return}
  if(f.pw!==f.pw2){alert('تأكيد كلمة المرور غير مطابق');return}
  changeOwnPassword(String(f.cur||''),f.pw).then(()=>{alert('تم تغيير كلمة المرور ✔');rerender()},e=>alert(isBadCred(e)?'كلمة المرور الحالية غير صحيحة':authErrMsg(e)));return}
 if(id==='auUserForm'){
  const name=String(f.name||'').trim(),un=String(f.username||'').trim().replace(/\s+/g,' ').toLowerCase();
  if(!name)return;if(!unameOk(un)){alert('اسم المستخدم: كلمة أو كلمتين بينهما مسافة (حروف بدون أرقام)');return}
  if(un==='admin'||AUTH.users.some(x=>x.username.toLowerCase()===un)){alert('اسم المستخدم مستخدم بالفعل');return}
  if(!pwOk(String(f.pw||''))){alert('كلمة المرور: أرقام فقط أو أرقام وحروف — 6 أحرف على الأقل');return}
  if(f.pw!==f.pw2){alert('تأكيد كلمة المرور غير مطابق');return}
  const tabs=[...document.querySelectorAll('[data-newut]')].filter(x=>x.checked).map(x=>x.dataset.newut);
  if(!needAdmin())return;
  const rec={id:uid(),name,username:un,role:f.role==='admin'?'admin':'user',tabs:f.role==='admin'?null:(tabs.length?tabs:['dash']),active:true};
  keyOfUser(un).then(k=>provision(k,String(f.pw),{role:rec.role,name,username:un,active:true},'')).then(async u2=>{rec.uid=u2;AUTH.users.push(rec);saveAuth();await fbPush(true);alert('تمت إضافة المستخدم ✔');rerender()},e=>alert('تعذّر إضافة المستخدم: '+authErrMsg(e)));return}

 if(id==='auFbForm'){
  const cfg=String(f.cfg||'').trim();
  if(cfg){try{const o=JSON.parse(cfg);if(!o.apiKey||!o.projectId)throw 0;AUTH.fb=JSON.stringify(o)}catch(e){alert('إعدادات Firebase غير صحيحة — تأكد من نسخها كاملة.');return}}
  else AUTH.fb='';
  AUTH.auto=f.auto==='on';FB.ok=false;FB.err='';saveAuth();
  if(AUTH.fb)fbPush(true).then(()=>{alert('تم الاتصال بـ Firebase ✔');rerender()}).catch(()=>rerender());
  else rerender();
  return}});
document.addEventListener('change',ev=>{
 const t=ev.target,d=t.dataset;
 if(d.ut!==undefined){const x=AUTH.users.find(z=>z.id===d.id);if(x){x.tabs=[...document.querySelectorAll('[data-ut][data-id="'+d.id+'"]')].filter(c=>c.checked).map(c=>c.dataset.ut);if(!x.tabs.length)x.tabs=['dash'];saveAuth()}}
 if(d.newut!==undefined){/* مربعات إضافة مستخدم — تُقرأ عند الإرسال */}
 if(d.pmm!==undefined){const c=AUTH.partners[+d.pmm];c.months.mode=t.value;if(t.value==='list'&&!c.months.list.length)c.months.list=months().slice(-3);saveAuth();rerender()}
 if(d.pmo!==undefined){const c=AUTH.partners[+d.pmo],m=t.value;c.months.list=t.checked?[...new Set([...c.months.list,m])].sort():c.months.list.filter(x=>x!==m);saveAuth()}
 if(d.ptab!==undefined){const c=AUTH.partners[+d.ptab],k=t.value;
  if(t.checked)c.tabs=[...new Set([...(c.tabs||[]),k])];else{c.tabs=(c.tabs||[]).filter(x=>x!==k);delete c.sec[k]}
  saveAuth();rerender()}
 if(d.psec!==undefined){const c=AUTH.partners[+d.psec],k=d.tk,cur=secOf(c,k).slice();
  const nx=t.checked?[...new Set([...cur,t.value])]:cur.filter(x=>x!==t.value);
  c.sec[k]=nx;saveAuth()}
 if(d.pin!==undefined){/* يُحفظ بزر الحفظ */}});
document.addEventListener('input',ev=>{
 const t=ev.target;
 if(t.dataset&&t.dataset.meter!==undefined){const m=$('#auM');if(m){m.dataset.pw=t.value;auMark()}}});
function handleHash(){
 const h=location.hash||'';
 const m=h.match(/^#p=(\d+)$/);
 if(m){auTab='partner';auName=+m[1];
  if(AU.mode==='lock'){authUI()}
  else if(AU.mode==='admin'){if(confirm('هذا الرابط لدخول شريك: '+ (S.names[auName]||'') +'. تسجيل الخروج وفتح شاشة دخول الشريك؟'))logout()}
 }
}
addEventListener('hashchange',handleHash);

