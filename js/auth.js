/* =====================================================
   تسجيل الدخول والصلاحيات والمزامنة السحابية (Firebase)
   ===================================================== */

/* ==========================================================
   إضافة: تسجيل الدخول + صلاحيات الشركاء + المزامنة السحابية
   (طبقة إضافية لا تغيّر أي رسم أو لون أو خط أصلي)
   ========================================================== */
(function(){
"use strict";

/* ---------- تشفير كلمات المرور SHA-256 بدون مكتبات ---------- */
function fpSha256(ascii){
 function rr(v,a){return(v>>>a)|(v<<(32-a))}
 const mp=Math.pow,mw=mp(2,32);let res='';const w=[],bl=ascii.length*8;
 let hash=[],k=[],pc=0;const comp={};
 for(let c=2;pc<64;c++){if(!comp[c]){for(let i=0;i<313;i+=c)comp[i]=c;hash[pc]=(mp(c,.5)*mw)|0;k[pc++]=(mp(c,1/3)*mw)|0}}
 ascii+='\x80';while(ascii.length%64-56)ascii+='\x00';
 for(let i=0;i<ascii.length;i++){const j=ascii.charCodeAt(i);if(j>>8)throw new Error('ascii only');w[i>>2]|=j<<((3-i)%4)*8}
 w[w.length]=(bl/mw)|0;w[w.length]=bl;
 for(let j=0;j<w.length;){const ww=w.slice(j,j+=16),old=hash;hash=hash.slice(0,8);
  for(let i=0;i<64;i++){const w15=ww[i-15],w2=ww[i-2],a=hash[0],e=hash[4];
   const t1=hash[7]+(rr(e,6)^rr(e,11)^rr(e,25))+((e&hash[5])^((~e)&hash[6]))+k[i]+(ww[i]=i<16?ww[i]:(ww[i-16]+(rr(w15,7)^rr(w15,18)^(w15>>>3))+ww[i-7]+(rr(w2,17)^rr(w2,19)^(w2>>>10)))|0);
   const t2=(rr(a,2)^rr(a,13)^rr(a,22))+((a&hash[1])^(a&hash[2])^(hash[1]&hash[2]));
   hash=[(t1+t2)|0].concat(hash);hash[4]=(hash[4]+t1)|0}
  for(let i=0;i<8;i++)hash[i]=(hash[i]+old[i])|0}
 for(let i=0;i<8;i++)for(let j=3;j+1;j--){const b=(hash[i]>>(j*8))&255;res+=(b<16?'0':'')+b.toString(16)}
 return res}
function fpUtf8(s){return encodeURIComponent(String(s)).replace(/%([0-9A-F]{2})/g,(_,m)=>String.fromCharCode(parseInt(m,16)))}
function hashPw(pw,salt){let h=fpSha256(fpUtf8('fp1|'+salt+'|'+pw));for(let i=0;i<300;i++)h=fpSha256(h+fpUtf8(salt));return h}
function hashPin(pin,salt){let h=fpSha256(fpUtf8('fp2|'+salt+'|'+pin));for(let i=0;i<80;i++)h=fpSha256(h+fpUtf8(salt));return h}
const randSalt=()=>Math.random().toString(36).slice(2,12)+Date.now().toString(36);
const unameOk=n=>/^\p{L}+( \p{L}+)?$/u.test(String(n||'').trim().replace(/\s+/g,' '));
const pwOk=pw=>/^(?=.*\d)[\p{L}\d]{6,}$/u.test(String(pw||''));
const strength=pw=>{let s=0;const p=String(pw||'');if(p.length>=6)s++;if(p.length>=10)s++;if(/\d/.test(p)&&/\p{L}/u.test(p))s++;return Math.min(3,s)};

/* ---------- مخزن الحسابات ---------- */
const AKEY='funpark-auth-v1',SK='funpark-session-v1';
const authDefault=()=>({v:1,bootstrapped:false,users:[],partners:[],fails:0,lockUntil:0,lastSync:0,auto:true,fb:''});
function loadAuth(){try{const o=JSON.parse(localStorage.getItem(AKEY)||'null');if(o&&Array.isArray(o.users)&&o.users.length)return Object.assign(authDefault(),o)}catch(e){}
 const d=authDefault();d.users=[{id:'u0',name:'المدير العام',username:'admin',salt:'fp-setup',hash:hashPw('admin','fp-setup'),role:'admin',tabs:null,active:true}];return d}
let AUTH=loadAuth();
const fileCfg=()=>{try{const c=(typeof firebaseConfig!=='undefined'&&firebaseConfig)||(typeof FIREBASE_CONFIG!=='undefined'&&FIREBASE_CONFIG);return c&&c.apiKey?JSON.stringify(c):''}catch(e){return ''}};
if(fileCfg())AUTH.fb=fileCfg();
function saveAuth(){try{localStorage.setItem(AKEY,JSON.stringify(AUTH))}catch(e){}}

/* ---------- حالة الجلسة ---------- */
const AU={mode:'lock',user:null,i:-1}; /* lock | admin | partner */
function sessSet(o){o.exp=Date.now()+(o.remember?7:1)*864e5;try{sessionStorage.setItem(SK,JSON.stringify(o));if(o.remember)localStorage.setItem(SK,JSON.stringify(o))}catch(e){}}
function sessGet(){try{const o=JSON.parse(sessionStorage.getItem(SK)||localStorage.getItem(SK)||'null');if(!o||!o.exp||o.exp<Date.now())return null;return o}catch(e){return null}}
function sessClear(){try{sessionStorage.removeItem(SK);localStorage.removeItem(SK)}catch(e){}}

/* ---------- لوجو افتراضي (يظهر بجوار اسم الموقع) ---------- */
const FPLOGO="icons/logo.svg";

/* ==================================================
   شاشة الدخول
   ================================================== */
let auTab='admin',auName=-1,auErr='',auStep='login';
function auMark(){const el=$('#auM');if(!el)return;const pw=el.dataset.pw||'';const s=strength(pw);el.style.width=[0,34,67,100][s]+'%';el.style.background=['#eef1f7','#c23b55','#e6b012','#178f68'][s]}
function pwField(label,name,ph){return`<label class="auPw">${label}<input type="password" name="${name}" required autocomplete="off" placeholder="${ph||''}" data-meter="1"><button type="button" class="auEye" data-au="eye" aria-label="إظهار">👁</button></label>`}
function authUI(){
 const left=Math.max(0,Math.ceil((AUTH.lockUntil-Date.now())/1000));
 const logo=S.logo||FPLOGO;
 const brand=`<aside class="auBrand"><img class="auLogoBig" src="${logo}" alt="${esc(S.company)}"><div class="auBText"><h1>${esc(S.company)}</h1><p class="auTag">نظام إدارة الملاهي المتكامل</p></div>
  <div class="auFeat"><div>📊 داشبورد شامل ورسوم بيانية وتحليلات دقيقة</div><div>🤝 بوابة شركاء آمنة — عرض فقط مع تصدير PDF</div><div>☁ مزامنة سحابية وحماية بكلمات مرور مشفّرة</div></div></aside>`;
 const wrap=inner=>`<div class="auWrap">${brand}<main class="auPane">${inner}</main></div>`;
 if(location.protocol==='file:'){
  $('#auth').innerHTML=wrap(`<div class="auCard"><h2 class="auH">البرنامج يعمل أون لاين فقط</h2><p class="auSub">هذا النظام لا يعمل محلياً على الجهاز — افتحه من الرابط الإلكتروني الخاص بموقعك بعد رفع الملف عليه.</p><p class="auNote">خطوات النشر السريعة موجودة في ملف <b>deploy/README.md</b> — ارفع الملف على GitHub وفعّل Firebase من الإعدادات.</p></div>`);return}
 const linkM=(location.hash||'').match(/^#p=(\d+)$/);
 if(linkM)auName=+linkM[1];
 if(auStep==='setup'){
  $('#auth').innerHTML=wrap(`<div class="auCard"><h2 class="auH">إنشاء حساب المدير</h2><p class="auSub">خطوة أخيرة — أنشئ حساب المدير الذي له كل الصلاحيات</p>
  ${auErr?`<div class="al bad">${auErr}</div>`:''}
  <form class="auForm" id="auSetupForm">
  <label>الاسم الكامل<input name="name" required placeholder="الاسم كما يظهر في النظام"></label>
  <label>اسم المستخدم (بدون إيميل)<input name="username" required autocomplete="off" placeholder="كلمة أو كلمتين بدون أرقام"></label>
  ${pwField('كلمة المرور','pw')}${pwField('تأكيد كلمة المرور','pw2')}
  <div class="auMeter"><i id="auM" data-pw=""></i></div>
  <p class="auNote">اسم المستخدم: <b>كلمة أو كلمتين بينهما مسافة</b> بدون أرقام.<br>كلمة المرور: <b>أرقام فقط أو أرقام وحروف</b> (6 أحرف على الأقل). احفظها في مكان آمن.</p>
  <button class="btn pri">إنشاء حساب المدير والدخول</button></form></div>`);auMark();return}
 const tabsRow=linkM?'':`<div class="auTabs"><button type="button" class="${auTab==='admin'?'on':''}" data-au="atab" data-id="admin">دخول المدير</button><button type="button" class="${auTab==='partner'?'on':''}" data-au="atab" data-id="partner">دخول شريك</button></div>`;
 const adminForm=`<form class="auForm" id="auAForm">
   <label>اسم المستخدم<input name="username" required autocomplete="off" placeholder="اسم المستخدم"></label>
   ${pwField('كلمة المرور','password')}
   <label style="flex-direction:row;align-items:center;gap:8px;font-size:13px"><input type="checkbox" name="remember" style="width:auto;min-height:auto"> تذكرني على هذا الجهاز</label>
   <button class="btn pri">تسجيل الدخول</button></form>`;
 const partnerForm=`<form class="auForm" id="auPForm">
   <label>اختر اسمك<select name="idx">${S.names.map((n,i)=>`<option value="${i}" ${i===auName?'selected':''}>${esc(n)}</option>`).join('')}</select></label>
   <label>الرقم السري<input type="password" name="pin" required inputmode="numeric" maxlength="8" autocomplete="off" placeholder="الرقم السري من الإدارة"></label>
   <button class="btn pri">دخول</button>
   <p class="auNote">الرقم السري يُحدَّد لك من الإدارة فقط. الدخول <b>عرض فقط</b> مع إمكانية التصدير. إذا لم يكن لديك رقم تواصل مع المدير.</p></form>`;
 $('#auth').innerHTML=wrap(`<div class="auCard"><h2 class="auH">تسجيل الدخول</h2><p class="auSub">${linkM?'أهلاً بك — اختر اسمك وأدخل الرقم السري':'أهلاً بك — أدخل بياناتك للمتابعة'}</p>
  ${left?`<div class="al bad">تم قفل الدخول مؤقتاً بعد محاولات فاشلة. انتظر <b>${left}</b> ثانية.</div>`:''}
  ${auErr?`<div class="al bad">${auErr}</div>`:''}
  ${tabsRow}
  ${(linkM||auTab==='partner')?partnerForm:adminForm}
  </div>`)}
function enterAdmin(u,remember){AU.mode='admin';AU.user=u;AU.i=-1;auErr='';sessSet({kind:'admin',id:u.id,remember});authHide();render();cloudBoot()}
function logout(){sessClear();AU.mode='lock';AU.user=null;AU.i=-1;auErr='';auStep='login';document.documentElement.classList.remove('authed');document.body.classList.remove('menu');authUI()}
function authHide(){document.documentElement.classList.add('authed')}
function doAdminLogin(f){
 if(AUTH.lockUntil>Date.now()){auErr='';authUI();return}
 const un=String(f.username||'').trim().toLowerCase(),u=AUTH.users.find(x=>x.username.toLowerCase()===un&&x.active);
 if(!u||hashPw(String(f.password||''),u.salt)!==u.hash){
  AUTH.fails=(AUTH.fails||0)+1;
  if(AUTH.fails>=5){AUTH.lockUntil=Date.now()+[30,60,300][Math.min(2,Math.floor(AUTH.fails/5)-1)]*1000;AUTH.fails=0}
  saveAuth();auErr='اسم المستخدم أو كلمة المرور غير صحيحة';authUI();return}
 AUTH.fails=0;saveAuth();
 if(!AUTH.bootstrapped&&u.username==='admin'){AU.user=u;auStep='setup';authUI();return}
 enterAdmin(u,!!f.remember)}
function doSetup(f){
 const name=String(f.name||'').trim(),un=String(f.username||'').trim().replace(/\s+/g,' ').toLowerCase(),pw=String(f.pw||''),pw2=String(f.pw2||'');
 if(!name){auErr='اكتب اسم المدير';authUI();return}
 if(!unameOk(un)){auErr='اسم المستخدم: كلمة أو كلمتين بينهما مسافة (حروف بدون أرقام)';authUI();return}
 if(un==='admin'||AUTH.users.some(x=>x.username.toLowerCase()===un)){auErr='اسم المستخدم مستخدم بالفعل — اختر اسماً آخر';authUI();return}
 if(!pwOk(pw)){auErr='كلمة المرور: أرقام فقط أو أرقام وحروف — 6 أحرف على الأقل';authUI();return}
 if(pw!==pw2){auErr='تأكيد كلمة المرور غير مطابق';authUI();return}
 const salt=randSalt();
 AUTH.users=[{id:uid(),name,username:un,salt,hash:hashPw(pw,salt),role:'admin',tabs:null,active:true}];
 AUTH.bootstrapped=true;AUTH.fails=0;saveAuth();auStep='login';
 enterAdmin(AUTH.users[0],true);alert('تم إنشاء حساب المدير بنجاح ✔\nاسم المستخدم: '+un+'\nاحتفظ بكلمة المرور في مكان آمن.')}
function doPartnerLogin(f){
 const i=+f.idx,c=AUTH.partners[i];
 if(!c||!c.pinHash){auErr='الدخول غير مفعّل لهذا الشريك بعد. تواصل مع المدير لتحديد الرقم السري.';authUI();return}
 if(hashPin(String(f.pin||''),c.pinSalt)!==c.pinHash){auErr='الرقم السري غير صحيح';authUI();return}
 AU.mode='partner';AU.i=i;AU.user=null;auErr='';pmSel=[];
 sessSet({kind:'partner',i,remember:true});authHide();tab='dash';render();cloudBoot()}

/* ==================================================
   صلاحيات الشركاء
   ================================================== */
const PVT={dash:'الداشبورد',games:'تحليل مبيعات المجموعات',days:'الأيام والمواسم',cmp:'مقارنة الشهور',partners:'حسابي',cash:'الخزينة',sales:'المبيعات',expenses:'المصروفات'};
const PVS={
 dash:{kpis:'إجماليات (مبيعات / مصروفات / مرتبات / صافي)',mine:'صافي أرباحي',shares:'أرباح كل الشركاء',flow:'خريطة تدفق الأموال',src:'مصدر المبيعات ومن المبيعات إلى الصافي',trend:'اتجاه المبيعات والصافي وأرباح الشركاء',cats:'المصروفات حسب البند',dist:'جدول توزيع الأرباح',groups:'ملخص المجموعات'},
 games:{kpi:'مؤشرات المبيعات',gal:'الأصناف بالصور',rank:'ترتيب الأصناف',tree:'حصة كل صنف',ret:'المبيعات والمرتجعات',pareto:'تحليل 80/20',heat:'الأداء الشهري لكل صنف',trend:'متابعة صنف عبر الشهور',table:'الجدول التفصيلي'},
 days:{kpi:'مؤشرات الأيام',wd:'متوسط حسب يوم الأسبوع',top:'أعلى الأيام',daily:'المبيعات اليومية',cal:'التقويم الشهري',season:'إجمالي الشهور'},
 cmp:{trend:'المبيعات والمصروفات والصافي',ptrend:'صافي أرباح الشركاء',table:'جدول المقارنة'},
 partners:{mine:'كشف حسابي',tree:'شجرة توزيع الأرباح',payments:'الدفعات والإيصالات'},
 cash:{kpi:'إجماليات الحركة',monthly:'ملخص شهري',moves:'الحركات المسجلة',transfers:'الدفعات والتحويلات'},
 sales:{kpi:'إجماليات المبيعات',chart:'المبيعات اليومية حسب المجموعة',table:'جدول حركات المبيعات'},
 expenses:{kpi:'إجماليات المصروفات',cats:'المصروفات حسب البند',table:'جدول حركات المصروفات'}};
function pReconcile(){let ch=false;while(AUTH.partners.length<S.names.length){AUTH.partners.push({i:AUTH.partners.length,pinSalt:'',pinHash:'',months:{mode:'all',list:[]},tabs:['dash'],sec:{}});ch=true}if(AUTH.partners.length>S.names.length){AUTH.partners.length=S.names.length;ch=true}AUTH.partners.forEach((p,i)=>p.i=i);if(ch)saveAuth()}
function pCfg(i){pReconcile();return AUTH.partners[i]}
function pAllowed(i){const c=pCfg(i);let a=(c.months.mode==='all'?months():c.months.list.slice()).sort();if(!a.length)a=months().slice(-3);if(!a.length)a=[_cur()];return a}
let pmSel=[];
function pms(){const a=pAllowed(AU.i),sel=pmSel.filter(m=>a.includes(m));const out=(sel.length?sel:a).slice().sort();return out.length?out:[_cur()]}
function pLab(ms){return ms.length>1?`${mname(ms[0])} حتى ${mname(ms.at(-1))} — مقارنة ${ms.length} شهور`:mname(ms[0])}
function secOf(c,k){const s=c.sec&&c.sec[k];return Array.isArray(s)?s:Object.keys(PVS[k]||{})}
const pOn=(sec,k)=>!(sec&&Object.keys(sec).length&&!sec[k]);
function partnerLink(i){return location.href.split('#')[0]+'#p='+i}

/* ==================================================
   شاشات الشريك (عرض فقط + PDF) — بنفس مكونات التصميم
   ================================================== */
function pAgg(ms,g='games'){const o=new Map();ms.forEach(m=>rawGroupRows(m,g).forEach(r=>{const k=norm(r.name),x=o.get(k)||{name:r.name,sold:0,ret:0,value:0};['sold','ret','value'].forEach(f=>x[f]=r2(x[f]+r[f]));o.set(k,x)}));return[...o.values()].sort((x,y)=>y.value-x.value)}
function pDeco(a){const tot=sumK(a,'value');return a.map(x=>{const net=r2(x.sold-x.ret);return Object.assign({},x,{net,rate:x.sold?x.ret/x.sold*100:0,price:net>0?r2(x.value/net):null,share:tot?x.value/tot*100:0,change:null})})}
function pHeat(ms,g='games'){const names=pAgg(ms,g).map(x=>x.name),data=[];let mx=1;
 ms.forEach((mm,i)=>names.forEach((n,j)=>{const r=rawGroupRows(mm,g).find(y=>norm(y.name)===norm(n));if(r){data.push([i,j,r.value]);mx=Math.max(mx,r.value)}}));
 return chart({tooltip:{formatter:p=>esc(names[p.value[1]])+' — '+mname(ms[p.value[0]])+': '+fmt(p.value[2])},grid:{left:8,right:8,top:6,bottom:56,containLabel:true},xAxis:cAxis(ms.map(mname)),yAxis:{type:'category',inverse:true,position:'right',data:names,axisTick:{show:false},axisLine:{show:false}},
 visualMap:{min:0,max:mx,orient:'horizontal',left:'center',bottom:4,inRange:{color:['#eef2ff','#8fb2ff','#3446c8','#151c66']},formatter:short},
 series:[{type:'heatmap',data:data.map(d=>({value:d,label:{color:d[2]>mx*.45?'#fff':'#172033'}})),label:{show:true,formatter:p=>short(p.value[2]),fontWeight:700},itemStyle:{borderColor:'#fff',borderWidth:3,borderRadius:6}}]},Math.max(300,names.length*29+70))}
function pTrend(ms,name,g='games'){const f=(mm,k)=>{const r=rawGroupRows(mm,g).find(y=>norm(y.name)===norm(name));return r?r[k]:null};
 return chart({legend,grid:{left:8,right:8,top:44,bottom:8,containLabel:true},tooltip:{trigger:'axis'},xAxis:cAxis(ms.map(mname)),yAxis:[vAxis(),{type:'value',position:'left',splitLine:{show:false}}],series:[{name:'القيمة',type:'bar',barMaxWidth:40,data:ms.map(x=>f(x,'value')),itemStyle:{color:grad('brand'),borderRadius:7}},{name:'الكمية المباعة',type:'line',yAxisIndex:1,smooth:true,data:ms.map(x=>f(x,'sold')),symbolSize:10,itemStyle:{color:'#18a878'},lineStyle:{width:3}},{name:'المرتجعات',type:'line',yAxisIndex:1,smooth:true,data:ms.map(x=>f(x,'ret')),symbolSize:10,itemStyle:{color:'#e2465f'},lineStyle:{width:3}}]},300)}
function pGKpis(a,ms,g='games'){const sold=sumK(a,'sold'),ret=sumK(a,'ret'),sub=ms.length>1?('إجمالي '+ms.length+' شهور'):mname(ms[0]);
 return a.length?`<div class="grid g5">${gHero('قيمة مبيعات '+G[g],money(sumK(a,'value')),sub,'brand')}${gHero('الكمية المباعة',money(sold),sub,'games')}${gHero('المرتجعات',money(ret),sub,'exp')}${gHero('نسبة المرتجعات','<span class="num">'+(sold?(ret/sold*100).toFixed(1):0)+'%</span>','من الكمية المباعة','food')}${gHero(g==='games'?'اللعبة الأولى':'الصنف الأول',esc(a[0].name),money(a[0].value)+' ج','draw')}</div>`:''}
function PVdash(sec,ms){
 const cs=ms.map(calc),sum=f=>r2(cs.reduce((t,c)=>t+f(c),0)),m=ms.at(-1),c=calc(m);let h='';
 if(sec.kpis)h+=`<div class="grid g4">${gHero('إجمالي المبيعات',money(sum(x=>x.sales)),pLab(ms),'brand')}${gHero('مصاريف التشغيل',money(sum(x=>r2(x.op+x.v.food.op))),pLab(ms),'exp')}${gHero('المرتبات',money(sum(x=>r2(x.sal+x.v.food.sal))),pLab(ms),'food')}${gHero('صافي ربح الشركة',money(sum(x=>x.net)),pLab(ms),'draw')}</div>`;
 if(sec.mine)h+=`<div class="grid">${gHero('صافي أرباحك — '+esc(S.names[AU.i]),money(sum(x=>x.shares[AU.i])),pLab(ms),'p'+(AU.i+1))}</div>`;
 if(sec.shares)h+=`<div class="grid g3">${partnerSeries().map(s=>gHero('صافي '+esc(s[0]),money(sum(x=>s[1](x))),pLab(ms),s[2])).join('')}</div>`;
 if(sec.flow)h+=`<div class="grid">${card('خريطة تدفق الأموال — '+mname(m),sankey(c))}</div>`;
 if(sec.src)h+=`<div class="grid g3 gd">${card('مصدر المبيعات — '+mname(m),donut(Object.keys(G).map(g=>[G[g],c.v[g].sale,g]),c.sales,'إجمالي المبيعات'))}<div class="card span2"><h3>من المبيعات إلى صافي الربح — ${mname(m)}</h3>${waterfall(c)}</div></div>`;
 if(sec.trend)h+=`<div class="grid g2">${card('اتجاه المبيعات والمصروفات والصافي',columns(ms,flowSeries,netLine))}${card('أرباح الشركاء شهرياً',columns(ms,partnerSeries()))}</div>`;
 if(sec.cats)h+=`<div class="grid g2">${card('المصروفات حسب البند',catDonut(cs.flatMap(x=>x.list)))}${card('تفاصيل البنود',catTable(cs.flatMap(x=>x.list),false))}</div>`;
 if(sec.dist)h+=`<div class="grid">${card('توزيع الأرباح على الشركاء — '+mname(m),distTable(c))}</div>`;
 if(sec.groups)h+=`<div class="grid">${card('ملخص المجموعات — '+mname(m),groupTable(c,Object.keys(G)))}</div>`;
 return h}
function PVgames(sec,ms){
 const g=gaGroup||'games',it=gItem(g),many=g==='games'?'الألعاب':G[g],a=pDeco(pAgg(ms,g));let h='';
 const picker=`<div class="grid"><div class="card"><h3>المجموعة</h3><div class="row" style="margin:0"><label>المجموعة<select id="gasel">${Object.keys(G).map(k=>`<option value="${k}" ${k===g?'selected':''}>${G[k]}</option>`).join('')}</select></label><span class="note">نفس تحليلات ${G.games} بالتفصيل لمجموعة «${G[g]}».</span></div></div></div>`;
 if(!a.length)return picker+card('لا توجد بيانات '+many,'<p class="note">لا توجد مبيعات لهذه المجموعة في الشهور المحددة.</p>');
 if(sec.kpi)h+=pGKpis(a,ms,g);
 if(sec.gal)h+=`<div class="grid">${card(many+' بالصور — '+mname(ms.at(-1)),gallery(ms.at(-1),false,g))}</div>`;
 if(sec.rank)h+=`<div class="grid">${card('ترتيب '+many+' حسب القيمة',gRank(a))}</div>`;
 if(sec.tree)h+=`<div class="grid">${card('حصة كل '+it+' من المبيعات',gTree(a,Math.max(240,a.length*31)))}</div>`;
 if(sec.ret)h+=`<div class="grid">${card('المبيعات والمرتجعات ونسبة المرتجع لكل '+it,gReturns(a))}</div>`;
 if(sec.pareto)h+=`<div class="grid">${card('تحليل 80/20: '+many+' الأكثر تأثيراً',gPareto(a))}</div>`;
 if(sec.heat)h+=`<div class="grid">${card('خريطة حرارية: أداء كل '+it+' شهرياً',pHeat(ms,g))}</div>`;
 if(sec.trend){const names=a.map(x=>x.name);if(!names.includes(gsel))gsel=names[0];h+=`<div class="grid">${card('متابعة '+it+' عبر الشهور',`<div class="row"><label>${it}<select id="gsel">${names.map(x=>`<option ${x===gsel?'selected':''}>${esc(x)}</option>`).join('')}</select></label></div>`+pTrend(ms,gsel,g))}</div>`}
 if(sec.table)h+=`<div class="grid">${card('الجدول التفصيلي',gTable(a,g))}</div>`;
 return picker+h}
function PVdays(sec,ms){
 const by={};S.gameDaily.filter(x=>ms.includes(x.date.slice(0,7))).forEach(x=>by[x.date]=r2((by[x.date]||0)+x.value));
 const days=Object.entries(by).sort();
 if(!days.length)return card('لا توجد مبيعات يومية','<p class="note">لا توجد مبيعات ألعاب يومية في الشهور المحددة.</p>');
 const w=WD.map(()=>({s:0,n:0}));days.forEach(([d,v])=>{const k=new Date(d+'T12:00').getDay();w[k].s+=v;w[k].n++});
 const av=w.map(x=>x.n?r2(x.s/x.n):0),mx=Math.max(...av),best=av.indexOf(mx),sorted=days.slice().sort((a,b)=>b[1]-a[1]),total=r2(days.reduce((s,x)=>s+x[1],0)),order=[6,0,1,2,3,4,5];let h='';
 if(sec.kpi)h+=`<div class="grid g4">${gHero('متوسط اليوم',money(r2(total/days.length)),days.length+' يوم مسجل','brand')}${gHero('أقوى يوم في الأسبوع',WD[best],'بمتوسط '+fmt(mx),'draw')}${gHero('أعلى يوم',money(sorted[0][1]),sorted[0][0],'p1')}${gHero('أقل يوم',money(sorted.at(-1)[1]),sorted.at(-1)[0],'exp')}</div>`;
 if(sec.wd)h+=`<div class="grid">${card('متوسط المبيعات حسب يوم الأسبوع',chart({grid:{left:8,right:8,top:28,bottom:8,containLabel:true},tooltip:{trigger:'axis'},xAxis:cAxis(order.map(d=>WD[d])),yAxis:vAxis(),series:[{name:'المتوسط',type:'bar',data:order.map(d=>({value:av[d],itemStyle:{color:grad(d===best?'draw':'brand'),borderRadius:8}})),label:{show:true,position:'top',formatter:p=>short(p.value),fontSize:10}}]},300))}</div>`;
 if(sec.top)h+=`<div class="grid">${card('أعلى 5 أيام',table(['التاريخ','اليوم','المبيعات'],sorted.slice(0,5).map(([d,v])=>[`<span class="num">${d}</span>`,WD[new Date(d+'T12:00').getDay()],v])))}</div>`;
 if(sec.daily)h+=`<div class="grid">${card('المبيعات اليومية',chart({grid:{left:8,right:8,top:20,bottom:40,containLabel:true},tooltip:{trigger:'axis'},dataZoom:[{type:'slider',height:18,bottom:4}],xAxis:cAxis(days.map(x=>x[0].slice(5))),yAxis:vAxis(),series:[{name:'المبيعات',type:'line',smooth:true,data:days.map(x=>x[1]),itemStyle:{color:'#3446c8'},areaStyle:{color:'#5b6cf033'}}]},340))}</div>`;
 if(sec.cal){const cals=ms.slice(-12),order2=[6,0,1,2,3,4,5];
  h+=`<div class="grid g3">${cals.map(m=>{const n=+endOf(m).slice(8),top=Math.max(...days.map(x=>x[1]),1),first=(new Date(m+'-01T12:00').getDay()+1)%7;return`<div class="card"><b>${mname(m)}</b><div style="display:grid;grid-template-columns:repeat(7,1fr);gap:4px;margin-top:6px;text-align:center;font-size:10.5px">${order2.map(d=>`<span class="note" style="font-size:10px">${WD[d]}</span>`).join('')}${'<span></span>'.repeat(first)}${[...Array(n)].map((_,i)=>{const v=by[m+'-'+String(i+1).padStart(2,'0')],a=v?.12+.88*Math.max(0,v)/top:0;return`<span title="${v?fmt(v):'لا بيانات'}" style="border-radius:7px;padding:5px 0;background:${v==null?'#f1f3f8':`rgba(52,70,200,${a})`};color:${a>.5?'#fff':'#172033'}"><b>${i+1}</b><br>${v==null?'—':short(v)}</span>`}).join('')}</div></div>`}).join('')}</div>`}
 if(sec.season){const msx=[...new Set(days.map(x=>x[0].slice(0,7)))];
  if(msx.length>1)h+=`<div class="grid">${card('المواسم: إجمالي كل شهر',chart({grid:{left:8,right:8,top:28,bottom:8,containLabel:true},tooltip:{trigger:'axis'},xAxis:cAxis(msx.map(mname)),yAxis:vAxis(),series:[{name:'الإجمالي',type:'bar',barMaxWidth:44,data:msx.map(m=>r2(days.filter(d=>d[0].startsWith(m)).reduce((s,x)=>s+x[1],0))),itemStyle:{color:grad('games'),borderRadius:8}}]},300))}</div>`}
 return h}
function PVcmp(sec,ms){
 const cs=ms.map(calc),sum=f=>r2(cs.reduce((t,c)=>t+f(c),0));let h='';
 if(sec.trend)h+=`<div class="grid">${card('المبيعات والمصروفات والصافي',columns(ms,flowSeries,netLine))}</div>`;
 if(sec.ptrend)h+=`<div class="grid">${card('صافي ربح الشركاء',columns(ms,partnerSeries()))}</div>`;
 if(sec.table)h+=`<div class="grid">${card('جدول المقارنة',table(['الشهر','المبيعات','المصروفات والمرتبات','صافي الشركة',...S.names],ms.slice().reverse().map(m=>{const c=calc(m);return[mname(m),c.sales,c.exp,c.net,...c.shares]}),['الإجمالي',sum(c=>c.sales),sum(c=>c.exp),sum(c=>c.net),...S.names.map((n,j)=>sum(c=>c.shares[j]))]))}</div>`;
 return h}
function PVpartners(sec,ms){
 const i=AU.i,m=ms.at(-1),a=stmt(i,m),b=a.length?a.at(-1).bal:S.opening[i];let h='';
 if(sec.mine)h+=`<div class="grid g3">${gHero('المتبقي لحسابك',money(b),b<0?'رصيد بالسالب':'حتى آخر '+mname(m),'p'+(i+1))}${gHero('أرباح المدة',money(r2(a.filter(x=>ms.includes(x.m)).reduce((s,x)=>s+x.due,0))),pLab(ms),'draw')}${gHero('المدفوع لك',money(r2(a.filter(x=>ms.includes(x.m)).reduce((s,x)=>s+x.paid,0))),pLab(ms),'brand')}</div><div class="grid">${card('كشف حسابك — كل الشهور',stmtTable(i,m))}</div>`;
 if(sec.tree)h+=`<div class="grid">${card('شجرة توزيع الأرباح — '+pLab(ms),treeView(m))}</div>`;
 if(sec.payments)h+=`<div class="grid">${card('الدفعات والإيصالات',table(['التاريخ','المبلغ','البيان'],payList(i,m).map(p=>[`<span class="num">${p.date}</span>`,p.amount,esc(p.note)])))}</div>`;
 return h}
function PVcash(sec,ms){
 const cs=ms.map(calc),sum=f=>r2(cs.reduce((t,c)=>t+f(c),0));let h='';
 if(sec.kpi)h+=`<div class="grid g4">${gHero('إجمالي المبيعات',money(sum(c=>c.sales)),pLab(ms),'brand')}${gHero('المصروفات والمرتبات',money(sum(c=>c.exp)),pLab(ms),'exp')}${gHero('صافي الحركة',money(sum(c=>c.net)),pLab(ms),'draw')}${gHero('صافي أرباحك',money(sum(c=>c.shares[AU.i])),pLab(ms),'p'+(AU.i+1))}</div>`;
 if(sec.monthly)h+=`<div class="grid">${card('ملخص شهري',table(['الشهر','المبيعات','المصروفات والمرتبات','صافي الشركة'],ms.slice().reverse().map(m=>{const c=calc(m);return[mname(m),c.sales,c.exp,c.net]}),['الإجمالي',sum(c=>c.sales),sum(c=>c.exp),sum(c=>c.net)]))}</div>`;
 if(sec.moves)h+=`<div class="grid">${card('الحركات المسجلة',ledger(cs.flatMap(c=>c.list)))}</div>`;
 if(sec.transfers){const pay=S.payments.filter(p=>ms.includes(p.date.slice(0,7))),tr=S.transfers.filter(t=>ms.includes(t.date.slice(0,7)));
  h+=`<div class="grid">${card('الدفعات والتحويلات',table(['التاريخ','البيان','المبلغ'],[...pay.map(p=>[p.date,'دفعة للشريك '+esc(S.names[p.partner]||''),p.amount]),...tr.map(t=>[t.date,t.dir==='toCashier'?'تحويل من الرئيسية إلى الكاشير':'تحويل من الكاشير إلى الرئيسية',t.amount])].sort((a,b)=>String(a[0]).localeCompare(String(b[0])))) )}</div>`}
 return h}
function PVsales(sec,ms){
 const a=salesRows().filter(x=>ms.includes(x.date.slice(0,7))),tot=g=>r2(a.filter(x=>!g||x.group===g).reduce((s,x)=>s+x.value,0)),days=[...new Set(a.map(x=>x.date))].sort();let h='';
 if(sec.kpi)h+=`<div class="grid g4">${gHero('إجمالي المبيعات',money(tot()),a.length+' حركة','brand')}${Object.keys(G).map(g=>gHero(G[g],money(tot(g)),pLab(ms),g)).join('')}</div>`;
 if(sec.chart&&days.length>1)h+=card('المبيعات اليومية حسب المجموعة',chart({legend,grid:{left:8,right:8,top:40,bottom:8,containLabel:true},tooltip:{trigger:'axis'},xAxis:cAxis(days.map(d=>d.slice(5))),yAxis:vAxis(),series:Object.keys(G).map(g=>({name:G[g],type:'bar',stack:'s',itemStyle:{color:COL[g][1]},data:days.map(d=>r2(a.filter(x=>x.date===d&&x.group===g).reduce((s,x)=>s+x.value,0)))}))},280));
 if(sec.table)h+=card('حركات المبيعات',table(['التاريخ','المجموعة','البيان / اللعبة','العدد','القيمة'],a.map(x=>[`<span class="num">${x.date}</span>`,G[x.group],esc(x.item),x.qty??'—',x.value]),['','','الإجمالي',a.some(x=>x.qty!=null)?r2(a.reduce((s,x)=>s+(x.qty||0),0)):'',tot()]),'long');
 return h}
function PVexpenses(sec,ms){
 const a=expRows().filter(e=>ms.includes(e.date.slice(0,7))),tot=f=>r2(a.filter(f).reduce((s,e)=>s+e.amount,0));let h='';
 if(sec.kpi)h+=`<div class="grid g3">${gHero('إجمالي المصروفات',money(tot(()=>true)),a.length+' حركة','exp')}${gHero('المرتبات',money(tot(e=>e.type==='sal')),pLab(ms),'food')}${gHero('مصاريف التشغيل',money(tot(e=>e.type==='op')),pLab(ms),'brand')}</div>`;
 if(sec.cats)h+=`<div class="grid g2">${card('حسب البند',catDonut(a))}${card('البنود لكل مجموعة',catTable(a,false))}</div>`;
 if(sec.table)h+=card('حركات المصروفات',table(['التاريخ','البند','القيمة','مصدر الصرف','الشرح'],a.map(e=>[`<span class="num">${e.date}</span>`,esc(e.cat),e.amount,esc(srcName(e)),esc([e.item,e.note].filter(Boolean).join(' — '))]),['','الإجمالي',tot(()=>true),'','']),'long');
 return h}
const PV={dash:PVdash,games:PVgames,days:PVdays,cmp:PVcmp,partners:PVpartners,cash:PVcash,sales:PVsales,expenses:PVexpenses};

/* ==================================================
   عرض وضع الشريك
   ================================================== */
function renderPartner(){
 const i=AU.i,c=pCfg(i),ms=pms();
 P.mode='custom';P.from=ms[0]+'-01';P.to=_ld(ms.at(-1));rc={};
 $('#company').textContent=S.company;
 const l=$('#logo');l.hidden=false;l.src=S.logo||FPLOGO;
 $('#pbox').style.display='none';
 $('#userbox').innerHTML=`<div class="ppill"><span>📅</span>${pAllowed(i).map(m=>`<button type="button" class="${ms.includes(m)?'on':''}" data-au="pm" data-m="${m}">${mname(m)}</button>`).join('')}<button type="button" class="${ms.length>1?'on':''}" data-au="pmall">الكل (مقارنة)</button></div>
  <span class="auChip">🤝 <b>${esc(S.names[i])}</b> — عرض فقط</span>`;
 navPartner(c);
 fit();
 if(!(c.tabs||[]).includes(tab))tab=(c.tabs||['dash'])[0]||'dash';
 queue=[];
 const secs=secOf(c,tab),secMap=secs.reduce((o,k)=>(o[k]=1,o),{});
 $('#main').innerHTML=`<div class="grid"><div class="card"><h3>${esc(S.company)} — ${esc(PVT[tab]||'')}</h3><p class="note">الشريك: <b>${esc(S.names[i])}</b> — الفترة: <b>${pLab(ms)}</b> — المبالغ بالجنيه المصري — <b>عرض فقط</b> (يمكنك التصدير PDF).${demoNote(hasDemo())}</p></div></div>
  <div class="row noprint" style="margin:0 0 12px"><button class="btn pri" data-au="ppdf">تصدير PDF</button><span class="note" style="align-self:center">اختر الشهور من الأعلى للمقارنة.</span></div>`
  +(secs.length&&PV[tab]?PV[tab](secMap,ms):card('لا توجد أقسام محددة لهذه الشاشة','<p class="note">حدد المدير ما يظهر في هذه الشاشة من الإعدادات ← دخول الشركاء والصلاحيات.</p>'));
 mount()}
function navPartner(c){
 const tabs=(c.tabs||[]).filter(k=>PVT[k]);
 $('#nav').innerHTML=`<div class="auside"><b>${esc(S.names[AU.i])} — عرض فقط</b><button class="btn" data-au="plogout">تسجيل الخروج</button></div>`+
  tabs.map(k=>`<button type="button" class="nv ${tab===k?'on':''}" data-tab="${k}"><svg viewBox="0 0 24 24"><path d="${ICON[k]||ICON.more}"/></svg><span>${esc(PVT[k])}</span></button>`).join('')+
  `<div class="auside" style="border:0;border-top:1px solid var(--line);margin-top:10px"><button class="btn pri" style="flex:1" data-au="ppdf">🖨 تصدير</button></div>`;
 const exp=`<button type="button" class="nv" data-au="ppdf"><svg viewBox="0 0 24 24"><path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v8H6z"/></svg><span>تصدير</span></button>`;
 const out=`<button type="button" class="nv" data-au="plogout"><svg viewBox="0 0 24 24"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/></svg><span>خروج</span></button>`;
 $('#bottom').innerHTML=tabs.map(k=>`<button type="button" class="nv ${tab===k?'on':''}" data-tab="${k}"><svg viewBox="0 0 24 24"><path d="${ICON[k]||ICON.more}"/></svg><span>${esc(PVT[k])}</span></button>`).join('')+exp+out}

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
 h+=card('المستخدمون ('+AUTH.users.length+')',AUTH.users.map(x=>`<div class="auBox"><h4>${esc(x.name)} ${u&&x.id===u.id?'<span class="note">(حسابك الحالي)</span>':''} ${x.active?'':'<span class="dsum bad">موقوف</span>'}</h4>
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
 S.names.map((n,i)=>{const c=AUTH.partners[i],on=!!c.pinHash;return`<div class="auBox"><h4>${esc(n)} ${on?'<span class="dsum ok">مفعّل</span>':'<span class="dsum bad">غير مفعّل — حدد رقماً سرياً</span>'}</h4>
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
  <p class="note">المزامنة تشمل كل الحركات والإعدادات والشركاء والمستخدمين والصور. البرنامج يعمل بالكامل بدون إنترنت (البيانات محفوظة محلياً) وتتم المزامنة تلقائياً عند عودة الاتصال.<br>⚠ إذا ظهرت البيانات على جهاز واحد فقط: تأكد من تفعيل <b>Anonymous</b> في Firebase ونشر <b>firestore.rules</b>، ثم من الجهاز الذي به البيانات اضغط «رفع البيانات إلى السحابة الآن» وتأكد من ظهور رسالة النجاح، وبعدها افتح الرابط من أي جهاز آخر.</p>`)+
 card('النشر على الإنترنت (GitHub)',`<p class="note">١. أنشئ مستودعاً (Repository) على GitHub وارفع هذا الملف باسم <b>index.html</b>.<br>
  ٢. من Settings ← Pages فعّل النشر من فرع <b>main</b> — سيصبح الموقع أون لاين على رابط GitHub Pages.<br>
  ٣. أنشئ مشروعاً على <b>Firebase</b> ← فعّل <b>Firestore</b> و<b>Authentication (Anonymous)</b> ← انسخ إعدادات التطبيق وضعها في الأعلى.<br>
  ٤. ارفع ملفات مجلد <b>deploy/</b> المرفقة (GitHub Actions + firebase.json + firestore.rules) لتفعيل النشر التلقائي وحماية قاعدة البيانات.<br>
  الخطوات الكاملة بالصور في ملف <b>deploy/README.md</b>.</p>`)}

/* ==================================================
   Firebase — مزامنة سحابية
   ================================================== */
const FB={db:null,ok:false,err:'',booted:false};
function fbLoad(){
 return new Promise((res,rej)=>{
  if(window.firebase&&firebase.firestore)return res();
  if(!AUTH.fb)return rej(new Error('لم يتم إعداد Firebase بعد.'));
  const base='https://www.gstatic.com/firebasejs/10.12.2/';
  const load=src=>new Promise((r,j)=>{const s=document.createElement('script');s.src=src;s.onload=r;s.onerror=()=>j(new Error('تعذر تحميل مكتبة Firebase — تحقق من الإنترنت'));document.head.appendChild(s)});
  load(base+'firebase-app-compat.js').then(()=>load(base+'firebase-auth-compat.js')).then(()=>load(base+'firebase-firestore-compat.js')).then(res).catch(rej)})}
async function fbInit(){
 await fbLoad();
 if(!firebase.apps.length)firebase.initializeApp(JSON.parse(AUTH.fb));
 if(!FB.db){try{await firebase.auth().signInAnonymously()}catch(e){FB.err='تعذّر تسجيل الدخول المجهول إلى Firebase — فعّل Anonymous من Firebase Console ← Authentication ← Sign-in method ثم أعد المحاولة.';throw new Error(FB.err)}FB.db=firebase.firestore()}
 FB.ok=true;FB.err='';return FB.db}
async function fbPush(silent){
 if(!AUTH.fb)return;if(!navigator.onLine){guardOnline();if(!silent)alert('لا يوجد اتصال بالإنترنت — البرنامج يعمل أون لاين فقط.');return}
 try{
  const db=await fbInit(),clean=JSON.parse(JSON.stringify(S)),imgs=clean.images||{};delete clean.images;delete clean.logo;
  const ts=Date.now(),batch=db.batch();
  batch.set(db.collection('funpark').doc('state'),{data:clean,ts});
  batch.set(db.collection('funpark').doc('meta'),{logo:S.logo||'',ts});
  batch.set(db.collection('funpark').doc('users'),{users:AUTH.users.map(x=>Object.assign({},x)),partners:AUTH.partners.map(x=>Object.assign({},x)),ts});
  await batch.commit();
  const keys=Object.keys(imgs);
  for(let i=0;i<keys.length;i+=20){const b2=db.batch();keys.slice(i,i+20).forEach(k=>b2.set(db.collection('funpark_blobs').doc('img_'+k),{v:imgs[k],ts}));await b2.commit()}
  const old=(AUTH.blobKeys||[]).filter(k=>!(k in imgs));
  for(let i=0;i<old.length;i+=20){const b3=db.batch();old.slice(i,i+20).forEach(k=>b3.delete(db.collection('funpark_blobs').doc('img_'+k)));await b3.commit()}
  AUTH.blobKeys=keys;AUTH.lastSync=ts;AUTH.lastPushTs=ts;FB.booted=true;FBNO=true;saveAuth();FBNO=false;
  if(!silent){alert('تم رفع البيانات إلى السحابة ✔');render()}
 }catch(e){FB.ok=false;FB.err='فشلت المزامنة: '+e.message;if(!silent)alert(FB.err)}}
async function fbPull(silent){
 if(!AUTH.fb){if(!silent)alert('أضف إعدادات Firebase أولاً من الإعدادات ← الإنترنت والمزامنة.');return false}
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
    S=upgrade(data);rc={};_save();render()}).catch(()=>{})},()=>{}));
  RT.subs.push(db.collection('funpark').doc('users').onSnapshot(snap=>{
   const d=snap.exists?snap.data():null;if(!d||typeof d.ts!=='number'||d.ts<=RT.ulast||d.ts===AUTH.lastPushTs)return;
   RT.ulast=d.ts;
   if(Array.isArray(d.users)&&d.users.length){AUTH.users=d.users;AUTH.partners=d.partners||AUTH.partners;FBNO=true;saveAuth();FBNO=false;
    if(AU.mode==='partner'&&!(AUTH.partners[AU.i]||{}).pinHash)logout();else render()}},()=>{}));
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
  if(!d||(d.ts||0)<=(AUTH.lastPushTs||0)||(localHas&&!cloudHas))await fbPush(true);
  else await fbPull(true);
  guardOnline();rtStart();
 }catch(e){if(!FB.err)FB.err='فشلت المزامنة: '+e.message}}
const fbPullSil=()=>fbPull(true);
addEventListener('online',()=>{guardOnline();if(AUTH.fb){rtStart();fbPullSil()}});
addEventListener('offline',()=>guardOnline());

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
document.addEventListener('click',ev=>{
 const b=ev.target.closest('[data-au]');if(!b)return;
 const a=b.dataset.au,id=b.dataset.id;
 if(a==='atab'){auTab=id;auErr='';authUI()}
 else if(a==='eye'){const box=b.closest('.auPw'),inp=box&&box.querySelector('input');if(inp){const show=inp.type==='password';inp.type=show?'text':'password';b.textContent=show?'🙈':'👁'}}
 else if(a==='logout'||a==='plogout'){logout()}
 else if(a==='ppdf'){window.print()}
 else if(a==='pm'){const m=b.dataset.m;pmSel=pmSel.includes(m)?pmSel.filter(x=>x!==m):[...pmSel,m];render()}
 else if(a==='pmall'){pmSel=[];render()}
 else if(a==='pwreset'){const x=AUTH.users.find(t=>t.id===id);if(!x)return;const p=prompt('كلمة المرور الجديدة لـ '+x.name+' (أرقام فقط أو أرقام وحروف — 6 أحرف على الأقل):');if(!p)return;if(!pwOk(p)){alert('كلمة المرور غير مطابقة للقواعد: أرقام فقط أو أرقام وحروف — 6 أحرف على الأقل.');return}x.salt=randSalt();x.hash=hashPw(p,x.salt);saveAuth();alert('تم تغيير كلمة المرور ✔')}
 else if(a==='utoggle'){const x=AUTH.users.find(t=>t.id===id);if(!x)return;if(x.id===(AU.user&&AU.user.id)){alert('لا يمكنك إيقاف حسابك الحالي.');return}x.active=!x.active;saveAuth();rerender()}
 else if(a==='udel'){const x=AUTH.users.find(t=>t.id===id);if(!x)return;if(x.role==='admin'&&AUTH.users.filter(t=>t.role==='admin').length<2){alert('لا يمكن حذف آخر مدير.');return}if(!confirm('حذف المستخدم '+x.name+'؟'))return;AUTH.users=AUTH.users.filter(t=>t.id!==id);saveAuth();rerender()}
 else if(a==='pinsave'){const inp=document.querySelector('[data-pin="'+id+'"]'),v=(inp&&inp.value||'').trim();
  if(!/^\d{4,8}$/.test(v)){alert('الرقم السري لازم يكون من 4 إلى 8 أرقام.');return}
  const c=AUTH.partners[+id];c.pinSalt=randSalt();c.pinHash=hashPin(v,c.pinSalt);saveAuth();alert('تم حفظ الرقم السري للشريك ✔');rerender()}
 else if(a==='pingen'){const v=String(Math.floor(1000+Math.random()*9000)),c=AUTH.partners[+id];
  c.pinSalt=randSalt();c.pinHash=hashPin(v,c.pinSalt);saveAuth();alert('الرقم السري الجديد للشريك '+S.names[+id]+':\n'+v+'\nأعطِه للشريك واحتفظ به.');rerender()}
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
  const u=AU.user;if(!u)return;
  if(hashPw(String(f.cur||''),u.salt)!==u.hash){alert('كلمة المرور الحالية غير صحيحة');return}
  if(!pwOk(String(f.pw||''))){alert('كلمة المرور: أرقام فقط أو أرقام وحروف — 6 أحرف على الأقل');return}
  if(f.pw!==f.pw2){alert('تأكيد كلمة المرور غير مطابق');return}
  u.salt=randSalt();u.hash=hashPw(f.pw,u.salt);saveAuth();alert('تم تغيير كلمة المرور ✔');rerender();return}
 if(id==='auUserForm'){
  const name=String(f.name||'').trim(),un=String(f.username||'').trim().replace(/\s+/g,' ').toLowerCase();
  if(!name)return;if(!unameOk(un)){alert('اسم المستخدم: كلمة أو كلمتين بينهما مسافة (حروف بدون أرقام)');return}
  if(un==='admin'||AUTH.users.some(x=>x.username.toLowerCase()===un)){alert('اسم المستخدم مستخدم بالفعل');return}
  if(!pwOk(String(f.pw||''))){alert('كلمة المرور: أرقام فقط أو أرقام وحروف — 6 أحرف على الأقل');return}
  if(f.pw!==f.pw2){alert('تأكيد كلمة المرور غير مطابق');return}
  const tabs=[...document.querySelectorAll('[data-newut]')].filter(x=>x.checked).map(x=>x.dataset.newut);
  const salt=randSalt();
  AUTH.users.push({id:uid(),name,username:un,salt,hash:hashPw(f.pw,salt),role:f.role==='admin'?'admin':'user',tabs:f.role==='admin'?null:(tabs.length?tabs:['dash']),active:true});
  saveAuth();alert('تمت إضافة المستخدم ✔');rerender();return}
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

/* ==================================================
   الإقلاع
   ================================================== */
async function boot(){
 let shown=false;
 /* جلب بيانات السحابة أولاً حتى تظهر الحسابات والبيانات الحقيقية على أي جهاز */
 if(AUTH.fb&&navigator.onLine){
  const a=document.getElementById('auth');
  if(a)a.innerHTML='<div style="min-height:100vh;display:grid;place-items:center;background:var(--bg)"><div class="auCard" style="text-align:center"><h2 class="auH">⏳ جارٍ الاتصال بالسحابة…</h2><p class="auSub">يتم جلب البيانات والحسابات — لحظات</p></div></div>';
  const bp=cloudBoot();
  await Promise.race([bp,new Promise(r=>setTimeout(r,15000))]);
  bp.then(()=>{if(shown){try{if(AU.mode==='lock')authUI();else render()}catch(e){}}});
 }
 const s=sessGet();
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
})();

