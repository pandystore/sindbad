"use strict";
(()=>{
const cfg=window.FIREBASE_CONFIG||{},CH=200000,DOMAIN='@users.funpark.app';
const gate=document.createElement('div');gate.id='gate';document.body.appendChild(gate);
const box=h=>{gate.hidden=false;gate.innerHTML=`<div class="gbx">${h}</div>`};
if(!window.firebase||!cfg.apiKey||cfg.apiKey.startsWith('PUT_')){box(window.firebase?'<h2>الربط غير مكتمل</h2><p>أضف بيانات مشروع Firebase في الملف <b>firebase-config.js</b> حسب خطوات README.</p>':'<h2>تعذر الاتصال</h2><p>تأكد من الإنترنت ثم أعد تحميل الصفحة.</p>');window.CLOUD={changed(){}};return}
const app=firebase.initializeApp(cfg),auth=app.auth(),db=app.firestore();
let me=null,rev=0,timer=null,pubTimer=null,dirty=false,saving=false,publishing=null,again=false,brand={},logins=[],users=[],editU=null,ready=false;
const rid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const split=t=>{const a=[];for(let i=0;i<t.length;i+=CH)a.push(t.slice(i,i+CH));return a.length?a:['']};
const hash=t=>{let h=5381;for(let i=0;i<t.length;i++)h=(h*33^t.charCodeAt(i))>>>0;return h.toString(36)+t.length};
const status=t=>{const e=$('#sync');if(e)e.textContent=t};
const errText=e=>({'auth/invalid-credential':'الرقم السري أو البيانات غير صحيحة','auth/wrong-password':'الرقم السري غير صحيح','auth/user-not-found':'المستخدم غير موجود','auth/invalid-email':'البريد غير صحيح','auth/weak-password':'الرقم السري لا يقل عن 6 خانات','auth/email-already-in-use':'البريد مستخدم بالفعل','auth/too-many-requests':'محاولات كثيرة، انتظر قليلاً','auth/network-request-failed':'لا يوجد اتصال بالإنترنت','permission-denied':'ليس لديك صلاحية'}[e&&e.code]||'حدث خطأ: '+((e&&e.message)||e));

/* ---------- data ---------- */
async function load(){const m=await db.doc('data/meta').get();if(!m.exists){rev=0;return false}
 const {n,r}=m.data(),parts=await Promise.all([...Array(n)].map((_,i)=>db.doc('data/c'+i).get()));
 S=upgrade(JSON.parse(parts.map(p=>p.data().t).join('')));rev=r;rc={};stamp();return true}
async function push(){clearTimeout(timer);if(saving){timer=setTimeout(push,500);return}saving=true;dirty=false;status('جاري الحفظ…');
 try{const parts=split(JSON.stringify(S)),next=rev+1,meta=db.doc('data/meta');
  await db.runTransaction(async tx=>{const m=await tx.get(meta);if((m.exists?m.data().r:0)!==rev)throw{code:'conflict'};
   parts.forEach((t,i)=>tx.set(db.doc('data/c'+i),{t}));tx.set(meta,{n:parts.length,r:next,by:me.name,at:Date.now()})});
  rev=next;status('تم الحفظ ✓');await saveBrand();schedulePublish()}
 catch(e){if(e.code==='conflict'){alert('تم تعديل البيانات من جهاز آخر. سيتم تحميل أحدث نسخة، ثم أعد إدخال آخر تعديل.');await load();draft=null;render()}
  else{dirty=true;status('لم يتم الحفظ!');timer=setTimeout(push,5000)}}
 saving=false}
window.CLOUD={changed(){if(!ready||!me||me.role!=='admin')return;dirty=true;status('جاري الحفظ…');clearTimeout(timer);timer=setTimeout(push,700)}};
addEventListener('beforeunload',e=>{if(dirty||saving){e.preventDefault();e.returnValue=''}});
const saveBrand=()=>db.doc('public/brand').set({company:S.company,logo:S.logo||''});
function setBrand(){document.title=brand.company||document.title;if(brand.logo){let l=document.querySelector('link[rel=icon]');if(!l){l=document.createElement('link');l.rel='icon';document.head.appendChild(l)}l.href=brand.logo}}

/* ---------- owner screens ---------- */
function screens(){return[['dash','الداشبورد'],['games','تحليل الألعاب'],['days','تحليل الأيام والمواسم'],['cmp','مقارنة الشهور'],['sales','حركات المبيعات'],['expenses','حركات المصروفات'],['cash','الخزينة'],['custody','عهد الموظفين'],['partners','حسابات الشركاء'],['rep_all','التقرير الشامل'],...S.names.map((n,i)=>['rep_p'+(i+1),'تقرير أرباح '+n]),...S.names.map((n,i)=>['stmt_'+i,'كشف حساب '+n])]}
function screenHTML(id){
 if(id==='games')return sheet('games');
 if(id.startsWith('rep_'))return sheet(id.slice(4));
 if(id.startsWith('stmt_')){stmtP=+id.slice(5);return stmtSheet()}
 if(id==='sales')return salesBody(false);
 if(id==='expenses')return expBody(false);
 if(id==='partners'){return V.partners()}
 tab=id;return V[id]()}
const BLOCK='.card,.hero,.pyr,.gal,.scroll,.chart';
const blockKey=el=>{const t=el.querySelector(':scope>h3,:scope>span,:scope>b');let k=t?t.textContent:el.matches('.pyr')?'شجرة التوزيع':el.matches('.gal')?'الألعاب بالصور':el.matches('.scroll')?'الجدول':el.matches('.chart')?'الرسم البياني':'';
 k=k.split('—')[0].replace(new RegExp(MN.join('|'),'g'),'').replace(/\(.*?\)|[0-9]/g,'').trim();return k||'التقويم'};
/* renders one screen for one month off-screen; returns {blocks, html} */
function capture(id,m,allowed,keep){
 const old={mode:P.mode,from:P.from,to:P.to,tab,report,period,detail,stmtP,queue,sort:sf.view,cat:xf.cat};
 const host=document.createElement('div');host.id='pubbox';
 try{PUB=new Set(allowed);Object.assign(P,{mode:'custom',from:m+'-01',to:endOf(m)});rc={};queue=[];tab='x';period='month';detail=false;
  sf={from:'',to:'',group:'',q:'',view:'detail',n:1e6};xf={from:'',to:'',group:'',cat:'*',paid:'*',q:'',n:1e6};
  ensureColors();host.innerHTML=screenHTML(id);document.body.appendChild(host);
  queue.forEach(([cidv,o])=>{const el=document.getElementById(cidv);if(!el||!host.contains(el))return;const c=echarts.init(el,null,{renderer:'svg'});c.setOption({...o,animation:false,dataZoom:[]});c.getZr().flush();
   const svg=el.querySelector('svg'),copy=svg.cloneNode(true),w=parseFloat(svg.getAttribute('width')),h=parseFloat(svg.getAttribute('height'));c.dispose();
   copy.setAttribute('viewBox',`0 0 ${w} ${h}`);copy.setAttribute('width','100%');copy.removeAttribute('height');copy.removeAttribute('style');el.removeAttribute('style');el.removeAttribute('id');el.classList.add('osvg');el.replaceChildren(copy)});
  host.querySelectorAll('form,button,input,select,textarea,label,.noprint,.acts,.sign,.demo').forEach(e=>e.remove());
  host.querySelectorAll('[data-act],[data-tab],[data-id]').forEach(e=>{e.removeAttribute('data-act');e.removeAttribute('data-tab');e.removeAttribute('data-id')});
  host.querySelectorAll('.card').forEach(c=>{const h=c.querySelector(':scope>h3');if(h&&c.textContent.trim()===h.textContent.trim()&&!c.querySelector('svg,img,table'))c.remove()});
  const all=[...host.querySelectorAll(BLOCK)].filter(e=>!e.parentElement.closest(BLOCK));
  const blocks=[...new Set(all.map(blockKey))];
  if(keep){const sel=all.filter(e=>keep.includes(blockKey(e)));
   /* whitelist: only the chosen blocks, their containers and the report title survive */
   const prune=n=>{[...n.children].forEach(c=>{if(sel.includes(c)||c.matches('.rhead'))return;if(sel.some(x=>c.contains(x)))prune(c);else c.remove()});
    [...n.childNodes].forEach(c=>{if(c.nodeType===3)c.remove()})};prune(host)}
  return{blocks,html:host.innerHTML}
 }finally{host.remove();PUB=null;tab=old.tab;report=old.report;period=old.period;detail=old.detail;stmtP=old.stmtP;queue=old.queue;
  Object.assign(P,{mode:old.mode,from:old.from,to:old.to});sf={from:'',to:'',group:'',q:'',view:old.sort,n:150};xf={from:'',to:'',group:'',cat:old.cat,paid:'*',q:'',n:150};rc={}}}
const allowedMonths=p=>p.months==='all'?rawMonths():rawMonths().filter(m=>(p.months||[]).includes(m));

async function publishOwner(u){
 const p=u.perms||{},ms=allowedMonths(p),ref=db.doc('views/'+u.id),prev=await ref.get(),old=new Map((prev.exists?prev.data().pages:[]).map(x=>[x.id,x])),pages=[];
 for(const [sid,title] of screens()){const sc=(p.screens||{})[sid];if(!sc||!ms.length)continue;
  for(const m of sid==='cmp'?[ms.at(-1)]:ms){
   const {html}=capture(sid,m,ms,sc.blocks||null),id=sid+'_'+m,parts=split(html),h=hash(html),o=old.get(id);
   let ver=o&&o.h===h?o.v:null;
   if(!ver){ver=rid();for(let i=0;i<parts.length;i++)await db.doc(`views/${u.id}/chunks/${id}_${ver}_${i}`).set({t:parts[i]})}
   pages.push({id,screen:sid,title,month:sid==='cmp'?'':m,n:parts.length,h,v:ver});
   await new Promise(r=>setTimeout(r))}}
 const vars={};S.names.forEach((n,i)=>vars['--p'+(i+1)]=PPAL[i%PPAL.length][1]);
 await ref.set({company:S.company,logo:S.logo||'',vars,pages,at:Date.now()});
 const keep=new Set(pages.map(x=>x.id+'_'+x.v));
 for(const o of old.values())if(!keep.has(o.id+'_'+o.v))for(let i=0;i<o.n;i++)await db.doc(`views/${u.id}/chunks/${o.id}_${o.v}_${i}`).delete()}
function publish(){if(publishing){again=true;return publishing}
 return publishing=(async()=>{try{do{again=false;status('جاري تحديث شاشات الملاك…');await loadUsers();for(const u of users.filter(x=>x.role==='owner'&&x.active))await publishOwner(u)}while(again);status('محدّث للملاك ✓')}
  catch(e){console.error(e);status('تعذر تحديث الملاك')}finally{publishing=null}})()}
function schedulePublish(){clearTimeout(pubTimer);pubTimer=setTimeout(publish,2500)}

/* ---------- users ---------- */
async function loadUsers(){const q=await db.collection('users').get();users=q.docs.map(d=>({id:d.id,...d.data()}))}
const saveLogins=()=>db.doc('public/logins').set({list:users.filter(u=>u.role==='owner'&&u.active).map(u=>({name:u.name,email:u.email}))});
async function createAccount(email,pass){const maker=firebase.apps.find(a=>a.name==='maker')||firebase.initializeApp(cfg,'maker'),a=maker.auth();
 await a.setPersistence(firebase.auth.Auth.Persistence.NONE);const r=await a.createUserWithEmailAndPassword(email,pass);const id=r.user.uid;await a.signOut();return id}
function userForm(){
 const u=editU,p=u.perms,owner=u.role==='owner',ms=rawMonths();
 const permsHtml=!owner?'':`<h4>الشهور المسموح بعرضها</h4><div class="checks"><label><input type="checkbox" data-u="allm" ${p.months==='all'?'checked':''}> كل الشهور (بما فيها الجديدة)</label></div>
 <div class="checks" ${p.months==='all'?'hidden':''}>${ms.map(m=>`<label><input type="checkbox" data-u="month" value="${m}" ${p.months!=='all'&&p.months.includes(m)?'checked':''}> ${mname(m)}</label>`).join('')||'<span class="note">لا توجد شهور مسجلة بعد</span>'}</div>
 <h4>الشاشات، وما يظهر داخل كل شاشة</h4>${screens().map(([id,t])=>{const sc=p.screens[id];let inner='';
  if(sc){const m=ms.at(-1)||_cur(),found=capture(id,m,ms.length?ms:[m],null).blocks,list=[...new Set([...found,...(sc.blocks||[])])];
   inner=`<div class="checks"><label><input type="checkbox" data-u="allb" data-s="${id}" ${sc.blocks?'':'checked'}> إظهار كل محتوى الشاشة</label></div>${sc.blocks?`<div class="checks">${list.map(k=>`<label><input type="checkbox" data-u="block" data-s="${id}" value="${esc(k)}" ${sc.blocks.includes(k)?'checked':''}> ${esc(k)}</label>`).join('')}</div>`:''}`}
  return`<div class="pscr"><div class="checks"><label><input type="checkbox" data-u="screen" value="${id}" ${sc?'checked':''}> <b>${esc(t)}</b></label></div>${inner}</div>`}).join('')}`;
 return card(u.id?'تعديل: '+u.name:owner?'إضافة مالك (عرض فقط)':'إضافة مدير (تحكم كامل)',`<form id="uf" class="grid"><label>الاسم<input name="uname" required value="${esc(u.name)}"></label>
 ${!owner&&!u.id?'<label>البريد الإلكتروني<input name="email" type="email" required dir="ltr"></label>':''}
 ${u.id&&!owner?'':`<label>${u.id?'رقم سري جديد (اتركه فارغاً لعدم التغيير)':'الرقم السري (6 خانات على الأقل)'}<input name="pass" type="text" autocomplete="off" minlength="6" ${u.id?'':'required'}></label>`}</form>${permsHtml}
 <div class="row"><button class="btn pri" data-c="usave">حفظ</button><button class="btn" data-c="ucancel">إلغاء</button></div>`)}
function usersView(){
 if(editU)return userForm();
 return card('المستخدمون',table(['الاسم','النوع','الحالة',''],users.map(u=>[`<b>${esc(u.name)}</b>`,u.role==='admin'?'مدير':'مالك (عرض فقط)',u.active?'مفعّل':'موقوف',
  `<button class="btn" data-c="uedit" data-v="${u.id}">تعديل</button> ${u.id===me.id?'':`<button class="btn" data-c="utoggle" data-v="${u.id}">${u.active?'إيقاف':'تفعيل'}</button> <button class="btn del" data-c="udel" data-v="${u.id}">حذف</button>`}`]))+
  `<div class="row"><button class="btn pri" data-c="uadd" data-v="owner">+ إضافة مالك</button><button class="btn" data-c="uadd" data-v="admin">+ إضافة مدير</button><button class="btn" data-c="publish">تحديث شاشات الملاك الآن</button></div>`)+
 card('تغيير الرقم السري الخاص بي',`<form id="mypw" class="grid"><label>الرقم السري الحالي<input type="password" name="old" required></label><label>الجديد<input type="password" name="nw" minlength="6" required></label><label>تأكيد الجديد<input type="password" name="nw2" minlength="6" required></label><button class="btn pri">تغيير</button></form>`)}
const baseSet=V.set;
V.set=()=>{const nav=`<h5>الأمان</h5><button type="button" class="${stab==='users'?'on':''}" data-act="stab" data-id="users">المستخدمون وكلمة السر</button>`;
 if(stab!=='users'){const h=baseSet();return h.replace(/(<(?:div|nav) class="setnav"[^>]*>)/,'$1'+nav)}
 const keep=stab;stab='company';const h=baseSet();stab=keep;const d=document.createElement('div');d.innerHTML=h;
 const n=d.querySelector('.setnav');n.querySelectorAll('.on').forEach(b=>b.classList.remove('on'));n.insertAdjacentHTML('afterbegin',nav);
 const head=d.querySelector('.sethead');if(head)head.innerHTML='<h2>المستخدمون وكلمة السر</h2><p class="note">أضف الملاك والمديرين وحدد ما يظهر لكل مالك.</p>';
 const body=d.querySelector('.setc');[...body.children].forEach(c=>{if(!c.matches('.sethead'))c.remove()});body.insertAdjacentHTML('beforeend',usersView());return d.innerHTML};
const redraw=()=>rerender();
function keepName(){const f=$('#uf');if(f){editU.name=f.elements.uname.value;editU._pass=f.elements.pass?.value;editU._email=f.elements.email?.value}}
function refill(){redraw();const f=$('#uf');if(!f)return;if(f.elements.pass&&editU._pass)f.elements.pass.value=editU._pass;if(f.elements.email&&editU._email)f.elements.email.value=editU._email}
document.addEventListener('change',ev=>{const t=ev.target,k=t.dataset.u;if(!k||!editU)return;keepName();const p=editU.perms,s=t.dataset.s;
 const flip=a=>t.checked?[...new Set([...a,t.value])]:a.filter(x=>x!==t.value);
 if(k==='allm')p.months=t.checked?'all':[];else if(k==='month')p.months=flip(p.months);
 else if(k==='screen'){if(t.checked)p.screens[t.value]={blocks:null};else delete p.screens[t.value]}
 else if(k==='allb'){const ms=rawMonths(),m=ms.at(-1)||_cur();p.screens[s].blocks=t.checked?null:capture(s,m,ms.length?ms:[m],null).blocks}
 else if(k==='block')p.screens[s].blocks=flip(p.screens[s].blocks);
 refill()});
async function saveUser(){const f=$('#uf');if(!f.reportValidity())return;keepName();
 const u=editU,name=u.name.trim(),pass=(u._pass||'').trim();let id=u.id,email=u.email;
 if(users.some(x=>x.id!==id&&x.name===name))return alert('الاسم مستخدم بالفعل');
 if(pass&&pass.length<6)return alert('الرقم السري لا يقل عن 6 خانات');
 const data={name,role:u.role,active:u.active,perms:u.perms};
 if(!id){email=u.role==='admin'?u._email.trim():'o-'+rid()+DOMAIN;id=await createAccount(email,pass)}
 else if(pass&&u.role==='owner'){/* the browser cannot change another account's password: replace the account */
  email='o-'+rid()+DOMAIN;const nid=await createAccount(email,pass);await removeUser(id);id=nid}
 await db.doc('users/'+id).set({...data,email});editU=null;await loadUsers();await saveLogins();redraw();publish();alert('تم الحفظ')}
async function removeUser(id){await db.doc('users/'+id).delete();const v=await db.doc('views/'+id).get();
 if(v.exists){for(const o of v.data().pages)for(let i=0;i<o.n;i++)await db.doc(`views/${id}/chunks/${o.id}_${o.v}_${i}`).delete();await db.doc('views/'+id).delete()}}
document.addEventListener('click',async ev=>{const b=ev.target.closest('[data-c]');if(!b)return;const a=b.dataset.c,v=b.dataset.v;
 try{
 if(a==='logout'){if((dirty||saving)&&!confirm('يوجد تعديل لم يُحفظ بعد. خروج على أي حال؟'))return;if(publishing)await publishing;await auth.signOut();location.reload()}
 else if(a==='uadd'){editU={role:v,name:'',active:true,perms:{months:[],screens:{}}};redraw()}
 else if(a==='uedit'){editU=JSON.parse(JSON.stringify(users.find(u=>u.id===v)));editU.perms=Object.assign({months:[],screens:{}},editU.perms);redraw()}
 else if(a==='ucancel'){editU=null;redraw()}
 else if(a==='usave'){b.disabled=true;await saveUser();b.disabled=false}
 else if(a==='utoggle'){const u=users.find(x=>x.id===v);await db.doc('users/'+v).update({active:!u.active});await loadUsers();await saveLogins();redraw();publish()}
 else if(a==='udel'){const u=users.find(x=>x.id===v);if(!confirm('حذف '+u.name+'؟'))return;await removeUser(v);await loadUsers();await saveLogins();redraw()}
 else if(a==='publish'){await publish();alert('تم تحديث شاشات الملاك')}
 }catch(e){b.disabled=false;alert(errText(e))}});
document.addEventListener('submit',async ev=>{if(ev.target.id==='uf'){ev.preventDefault();return}if(ev.target.id!=='mypw')return;ev.preventDefault();const f=ev.target.elements;
 if(f.nw.value!==f.nw2.value)return alert('التأكيد غير مطابق');
 try{const c=auth.currentUser;await c.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(c.email,f.old.value));await c.updatePassword(f.nw.value);ev.target.reset();alert('تم تغيير الرقم السري')}catch(e){alert(errText(e))}});

/* ---------- owner (view only) ---------- */
let view=null,oscr='',omonth='';
const cache={};
async function ownerPage(){
 const pages=view.pages.filter(p=>p.screen===oscr),pg=pages.find(p=>p.month===omonth)||pages.at(-1),key=pg.id+pg.v;
 omonth=pg.month;
 if(!cache[key]){const parts=await Promise.all([...Array(pg.n)].map((_,i)=>db.doc(`views/${me.id}/chunks/${pg.id}_${pg.v}_${i}`).get()));cache[key]=parts.map(x=>x.data().t).join('')}
 if(oscr!==pg.screen||omonth!==pg.month)return;
 const sub=pg.month?mname(pg.month):'كل الشهور المتاحة';
 $('#main').innerHTML=`<div class="otools">${pg.month?`<label>الشهر<select id="omonth">${pages.slice().reverse().map(p=>`<option value="${p.month}" ${p.month===pg.month?'selected':''}>${mname(p.month)}</option>`).join('')}</select></label>`:''}<button class="btn pri" id="opdf">تصدير PDF</button></div>
 ${cache[key].includes('class="rhead"')?'':`<div class="ohead"><div><h2>${esc(pg.title)}</h2><div class="note">${esc(view.company)} — ${sub}</div></div>${view.logo?`<img src="${esc(view.logo)}" alt="">`:''}</div>`}${cache[key]}`;fit()}
function ownerNav(){
 const list=[...new Map(view.pages.map(p=>[p.screen,p.title]))];
 const btn=([k,t])=>`<button class="nv ${k===oscr?'on':''}" data-o="${k}"><svg viewBox="0 0 24 24"><path d="${ICON[k]||ICON[k.startsWith('stmt')?'partners':'rep']}"/></svg><span>${esc(t)}</span></button>`;
 $('#nav').innerHTML=list.map(btn).join('');
 $('#bottom').innerHTML=list.slice(0,list.length>5?4:5).map(btn).join('')+(list.length>5?`<button class="nv" data-act="menu"><svg viewBox="0 0 24 24"><path d="${ICON.more}"/></svg><span>المزيد</span></button>`:'')}
function ownerRender(){
 $('#company').textContent=view?.company||brand.company||'';const l=$('#logo'),src=view?.logo||brand.logo;l.hidden=!src;if(src)l.src=src;
 for(const k in view?.vars||{})document.documentElement.style.setProperty(k,view.vars[k]);
 if(!view||!view.pages.length){$('#nav').innerHTML=$('#bottom').innerHTML='';$('#main').innerHTML=card('لا توجد شاشات متاحة','<p class="note">لم يحدد المدير بيانات لعرضها لك بعد.</p>');return}
 if(!view.pages.some(p=>p.screen===oscr)){oscr=view.pages[0].screen;omonth=''}
 ownerNav();ownerPage().catch(e=>{$('#main').innerHTML=card('تعذر التحميل',`<p class="note">${esc(errText(e))}</p>`)})}
document.addEventListener('click',ev=>{if(ev.target.id==='opdf'){print();return}const b=ev.target.closest('[data-o]');if(!b)return;oscr=b.dataset.o;document.body.classList.remove('menu');scrollTo(0,0);ownerNav();ownerPage()});
document.addEventListener('change',ev=>{if(ev.target.id==='omonth'){omonth=ev.target.value;ownerPage()}});

/* ---------- login ---------- */
let mode='owner';
function loginView(msg=''){
 box(`${brand.logo?`<img src="${esc(brand.logo)}" alt="">`:''}<h2>${esc(brand.company||'تسجيل الدخول')}</h2>
 <div class="gtabs"><button type="button" class="btn ${mode==='owner'?'pri':''}" data-m="owner">دخول المالك</button><button type="button" class="btn ${mode==='admin'?'pri':''}" data-m="admin">دخول المدير</button></div>
 <form id="login" style="display:flex;flex-direction:column;gap:10px">${mode==='owner'?`<label>اختر اسمك<select name="email" required><option value="">— اختر —</option>${logins.map(u=>`<option value="${esc(u.email)}">${esc(u.name)}</option>`).join('')}</select></label>`:'<label>البريد الإلكتروني<input type="email" name="email" required dir="ltr" autocomplete="username"></label>'}
 <label>الرقم السري<input type="password" name="pass" required autocomplete="current-password"></label><div class="gerr">${esc(msg)}</div><button class="btn pri">دخول</button></form>`)}
gate.addEventListener('click',ev=>{const b=ev.target.closest('[data-m]');if(b){mode=b.dataset.m;loginView()}});
gate.addEventListener('submit',async ev=>{ev.preventDefault();const f=ev.target.elements;
 try{await auth.setPersistence(mode==='admin'?firebase.auth.Auth.Persistence.LOCAL:firebase.auth.Auth.Persistence.SESSION);await auth.signInWithEmailAndPassword(f.email.value,f.pass.value)}catch(e){gate.querySelector('.gerr').textContent=errText(e)}});
function enter(){gate.hidden=true;document.body.classList.remove('locked');
 if(!$('#user'))$('header').insertAdjacentHTML('beforeend',`<div id="user"><span id="sync"></span><span>${esc(me.name)}</span><button data-c="logout">خروج</button></div>`)}
let started=false;
auth.onAuthStateChanged(async c=>{
 if(started)return;
 try{
  if(!c){const [b,l]=await Promise.all([db.doc('public/brand').get(),db.doc('public/logins').get()]);brand=b.exists?b.data():{};logins=l.exists?l.data().list:[];setBrand();loginView();return}
  const d=await db.doc('users/'+c.uid).get();
  if(!d.exists||!d.data().active){await auth.signOut();loginView('هذا الحساب غير مفعّل');return}
  started=true;me={id:c.uid,...d.data()};box('<h2>جاري التحميل…</h2>');
  if(me.role==='admin'){await load();await loadUsers();ready=true;enter();render();document.fonts.ready.then(render);brand={company:S.company,logo:S.logo};setBrand();await saveBrand();publish();
   db.doc('data/meta').onSnapshot(async m=>{if(m.exists&&m.data().r>rev&&!saving&&!dirty){await load();draft=null;rerender();schedulePublish()}})}
  else{document.body.classList.add('owner');enter();
   db.doc('views/'+c.uid).onSnapshot(v=>{view=v.exists?v.data():null;brand=view||{};setBrand();ownerRender()},async()=>{await auth.signOut();location.reload()})}
 }catch(e){started=false;box(`<h2>تعذر التحميل</h2><p>${esc(errText(e))}</p><button class="btn pri" onclick="location.reload()">إعادة المحاولة</button>`)}
});
})();
