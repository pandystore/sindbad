/* =====================================================
   الفترة الموحدة والشاشات الرئيسية (الداشبورد، التحليل، المقارنة…)
   ===================================================== */
"use strict";
/* ===== الفترة الموحدة: الشهر الحالي / السابق / مخصصة ===== */
const P={mode:'cur',from:'',to:'',skip:false};
const _ld=m=>m+'-'+String(new Date(+m.slice(0,4),+m.slice(5),0).getDate()).padStart(2,'0');
const _cur=()=>new Date().toLocaleDateString('en-CA').slice(0,7);
function pApply(){if(P.mode==='cur'){const m=_cur();P.from=m+'-01';P.to=_ld(m)}else if(P.mode==='prev'){const m=prevM(_cur());P.from=m+'-01';P.to=_ld(m)}}
function pSet(m){const c=_cur();P.mode=m===c?'cur':m===prevM(c)?'prev':'custom';if(P.mode==='custom'){P.from=m+'-01';P.to=_ld(m)}else pApply()}
Object.defineProperty(window,'month',{get(){return P.to.slice(0,7)},set(v){if(v!==P.to.slice(0,7))pSet(v)},configurable:true});
pSet(months().at(-1)||_cur());
const plabel=()=>P.mode==='custom'?`من ${P.from} إلى ${P.to}`:mname(month);
const pMulti=()=>P.mode==='custom'&&P.from.slice(0,7)!==P.to.slice(0,7);
const inP=d=>{if(P.mode!=='custom'||P.skip)return true;const mm=d.slice(0,7);return mm<P.from.slice(0,7)||mm>P.to.slice(0,7)||(d>=P.from&&d<=P.to)};
let gsel='',gaGroup='games',gImgEdit=false,catDetail='',gp=null,tab='dash',report='all',detail=false,editId=null,pending=null;
const TABS={dash:'الداشبورد',rep:'التقارير والمشاركة',games:'تحليل مبيعات المجموعات',days:'تحليل الأيام والمواسم',entry:'تسجيل حركة',sales:'حركات المبيعات',expenses:'حركات المصروفات',partners:'حسابات الشركاء',cash:'الخزينة',custody:'عهد الموظفين',cmp:'مقارنة الشهور',imp:'استيراد من Excel',set:'الإعدادات والنسخ'};
const V={};
V.dash=()=>{const c=calc(month),m=month;return`${tab==='dash'?'<div class="row"><button class="btn pri" data-act="dpdf">تصدير الداشبورد PDF</button></div>':''}${mismatch(c)}${tab==='dash'?alertsCard(m):''}
<div class="grid g4">${hero('إجمالي المبيعات',m,c=>c.sales,'brand')}${hero('مصاريف التشغيل',m,c=>r2(c.op+c.v.food.op),'exp')}${hero('المرتبات',m,c=>r2(c.sal+c.v.food.sal),'food')}${hero('صافي ربح الشركة',m,c=>c.net,'draw')}</div>
<div class="grid g3">${partnerSeries().map(s=>hero('صافي '+s[0],m,s[1],s[2])).join('')}</div>
${c.has?`<div class="grid">${card('خريطة تدفق الأموال: من المبيعات إلى صافي كل شريك',sankey(c))}</div>
<div class="grid g3 gd">${card('مصدر المبيعات',donut(Object.keys(G).map(g=>[G[g],c.v[g].sale,g]),c.sales,'إجمالي المبيعات'))}<div class="card span2"><h3>من المبيعات إلى صافي الربح</h3>${waterfall(c)}</div></div>
<div class="grid g2">${card('اتجاه المبيعات والمصروفات والصافي',columns(lastMonths(m,6),flowSeries,netLine))}${card('أرباح الشركاء شهرياً',columns(lastMonths(m,6),partnerSeries()))}</div>
<div class="grid g2">${card('المصروفات حسب البند',catDonut(c.list))}${card('تفاصيل البنود',catTable(c.list))}</div>
<div class="grid">${card('توزيع الأرباح على الشركاء',distTable(c))}</div><div class="grid">${card('ملخص المجموعات',groupTable(c,Object.keys(G)))}</div>`:card('لا توجد حركات في هذا الشهر','<p class="note">سجّل حركة أو استورد ملف Excel، أو اختر شهراً آخر من أعلى الصفحة.</p>')}`};
const FIELDS={name:'اسم اللعبة',sold:'المبيعات (كمية)',ret:'المرتجعات (كمية)',value:'القيمة (بالجنيه)'};
function guess(h){const find=(...res)=>{for(const re of res){const i=h.findIndex(re);if(i>=0)return i}return-1};
 return{name:find(c=>/لعب|الصنف|صنف/.test(c)&&!/قيم|مبيع|مرتجع|عدد|كود|رقم/.test(c),c=>/اسم|بيان/.test(c)),
 sold:find(c=>/مبيع|مباع|تذاكر/.test(c)&&!/قيم|مرتجع|صافي|مبلغ/.test(c),c=>/كميه|عدد/.test(c)&&!/مرتجع|صافي/.test(c)),
 ret:find(c=>/مرتجع|مردود/.test(c)&&!/قيم|مبلغ/.test(c)),value:find(c=>/صافي.*(قيم|مبلغ|مبيع)|(قيم|مبلغ).*صافي/.test(c),c=>/قيم|مبلغ|اجمالي/.test(c)&&!/مرتجع|كميه|عدد/.test(c))}}
function gParse(){const p=gp,rows=p.rows.slice(p.head+1),map=p.map,ok=new Map(),bad=[];
 if(Object.values(map).some(i=>i<0))return{missing:true,ok:[],bad};
 const num=v=>{if(typeof v==='number')return v;const s=norm(v).replace(/[,\s]|ج(نيه)?\.?/g,'');return s===''||s==='-'?0:Number(s)};
 rows.forEach((r,i)=>{const name=String(r[map.name]??'').trim();if(!name||/^(ال)?(اجمالي|مجموع)/.test(norm(name)))return;const sold=num(r[map.sold]),ret=Math.abs(num(r[map.ret])),value=num(r[map.value]);
  if(![sold,ret,value].every(Number.isFinite)||sold<0){bad.push([p.head+i+2,esc(name),'رقم غير صحيح']);return}
  const known=S.games.find(g=>norm(g)===norm(name))||name,k=norm(known),o=ok.get(k)||{name:known,sold:0,ret:0,value:0};o.sold=r2(o.sold+sold);o.ret=r2(o.ret+ret);o.value=r2(o.value+value);ok.set(k,o)});
 return{ok:[...ok.values()],bad}}
function gImport(){let h=card('رفع ملف مبيعات الألعاب لشهر '+mname(month),`<p class="note">اختر الشهر من أعلى الصفحة، ثم ارفع الملف (سطر لكل لعبة: الاسم، المبيعات، المرتجعات، القيمة). القيمة تُعتبر <b>صافي القيمة بعد المرتجعات</b>.</p><br><div class="row"><label>ملف Excel أو CSV<input type="file" id="gfile" accept=".xlsx,.xls,.csv"></label><button class="btn" data-act="gtpl">تحميل نموذج الألعاب</button>${repOf(month)?'<button class="btn del" data-act="gdel">حذف بيانات ألعاب هذا الشهر</button>':''}</div>`);
 if(gp){if(gp.error)h+=`<p class="neg">${gp.error}</p>`;else{const r=gParse(),hd=gp.rows[gp.head];const a=r.ok;
 h+='<div class="grid"></div>'+card('معاينة قبل الاعتماد — '+mname(month),`<div class="row">${Object.entries(FIELDS).map(([k,v])=>`<label>${v}<select data-map="${k}"><option value="-1">— اختر العمود —</option>${hd.map((c,i)=>`<option value="${i}" ${gp.map[k]===i?'selected':''}>${esc(c||'عمود '+(i+1))}</option>`).join('')}</select></label>`).join('')}</div>
 ${r.missing?'<p class="neg">حدد الأعمدة الأربعة.</p>':table(['اللعبة','المبيعات','المرتجعات','القيمة'],a.map(x=>[esc(x.name),x.sold,x.ret,x.value]),['الإجمالي',sumK(a,'sold'),sumK(a,'ret'),sumK(a,'value')])}${r.bad.length?'<p class="neg">سطور لن تُستورد:</p>'+table(['الصف','اللعبة','السبب'],r.bad):''}
 <br><div class="row"><button class="btn pri" data-act="gcommit" ${a.length?'':'disabled'}>اعتماد لشهر ${mname(month)}</button><button class="btn" data-act="gdrop">إلغاء</button></div>`)}}return h}
V.games=()=>{const c=calc(month),a=groupRows(month,gaGroup),it=gItem(gaGroup),many=gaGroup==='games'?'الألعاب':G[gaGroup];
 let h=gaGroup==='games'?gImport()+'<div class="grid"></div>':'';
 const picker=card('اختر المجموعة',`<div class="row" style="margin:0"><label>المجموعة<select id="gasel">${Object.keys(G).map(k=>`<option value="${k}" ${k===gaGroup?'selected':''}>${G[k]}</option>`).join('')}</select></label><span class="note">نفس تحليلات ${G.games} بالتفصيل لمجموعة «${G[gaGroup]}» — البيانات من حركات المبيعات المسجلة${gaGroup==='games'?' ومن ملف/استيراد الألعاب':''}.</span><button class="btn ${gImgEdit?'pri':''}" data-act="gimgtoggle">${gImgEdit?'إنهاء تعديل الصور':'إضافة / تعديل الصور'}</button></div>`);
 if(!a.length)return`<div class="row"><button class="btn pri" data-act="gpdf">تصدير تحليل ${many} PDF</button></div>`+picker+'<div class="grid"></div>'+h+card(gaGroup==='games'?'لا توجد بيانات ألعاب لهذا الشهر':'لا توجد مبيعات لهذه المجموعة في هذا الشهر',gaGroup==='games'?'<p class="note">ارفع ملف الشهر لتظهر التحليلات.</p>':'<p class="note">سجّل مبيعات للمجموعة من «تسجيل حركة» أو «حركات المبيعات»، أو استوردها من Excel.</p>')+'<div class="grid"></div>';
 if(!a.some(x=>x.name===gsel))gsel=a[0].name;
 return`<div class="row"><button class="btn pri" data-act="gpdf">تصدير تحليل ${many} PDF</button></div>`+picker+h+(gaGroup==='games'?mismatch(c):'')+gKpis(month,gaGroup)+`${gImgEdit||a.some(x=>imgOf(x.name))?`<div class="grid">${card(many+' بالصور'+(gImgEdit?' — اضغط «رفع صورة» تحت أي '+it:''),gallery(month,gImgEdit,gaGroup))}</div>`:''}<div class="grid g2">${card('ترتيب '+many+' حسب القيمة',gRank(a))}${card('حصة كل '+it+' من المبيعات',gTree(a,Math.max(240,a.length*31)))}</div>
<div class="grid">${card('المبيعات والمرتجعات ونسبة المرتجع لكل '+it,gReturns(a))}</div><div class="grid g2">${card('تحليل 80/20: '+many+' الأكثر تأثيراً',gPareto(a))}${card('خريطة حرارية: أداء كل '+it+' شهرياً',gHeat(month,gaGroup))}</div>
<div class="grid">${card('متابعة '+it+' عبر الشهور',`<div class="row"><label>${it}<select id="gsel">${a.map(x=>`<option ${x.name===gsel?'selected':''}>${esc(x.name)}</option>`).join('')}</select></label></div>`+gTrend(month,gsel,gaGroup))}</div><div class="grid">${card('الجدول التفصيلي',gTable(a,gaGroup))}</div>`};
const opts=(o,sel)=>Object.entries(o).map(([k,v])=>`<option value="${k}" ${k===sel?'selected':''}>${v}</option>`).join('');
V.entry=()=>{const e=S.entries.find(x=>x.id===editId)||{date:month+'-01',group:'games',type:'sale',amount:'',note:'',item:''};const list=calc(month).list.slice().sort((a,b)=>b.date.localeCompare(a.date));
return card(editId?'تعديل حركة':'حركة جديدة (يومية أو إجمالي شهر)',`<form id="f" class="row">
<label>التاريخ<input type="date" name="date" required value="${e.date}"></label><label>المجموعة<select name="group">${opts(G,e.group)}</select></label>
<label>النوع<select name="type">${opts(T,e.type)}</select></label><label>القيمة (ج)<input type="number" name="amount" step="0.01" min="0.01" required value="${e.amount}"></label>
<label>اسم اللعبة (اختياري)<select name="item"><option value="">— إجمالي —</option>${[...new Set([...S.games,e.item].filter(Boolean))].map(g=>`<option ${g===e.item?'selected':''}>${esc(g)}</option>`).join('')}</select></label>
<label style="flex:1;min-width:200px">الشرح<input name="note" value="${esc(e.note)}" placeholder="مثال: شراء لبن ودقيق"></label>
<button class="btn pri">${editId?'حفظ التعديل':'إضافة'}</button>${editId?'<button type="button" class="btn" data-act="cancel">إلغاء</button>':''}</form>`)+'<div class="grid"></div>'+
card('حركات '+mname(month)+' ('+list.length+')',table(['رقم','التاريخ','المجموعة','النوع','القيمة','الشرح',''],list.map(e=>[e.no??'—',`<span class="num">${e.date}</span>`,G[e.group],T[e.type],e.amount,esc([e.item,e.note].filter(Boolean).join(' — ')),`<button class="btn ic" data-act="edit" data-id="${esc(e.id)}" title="تعديل">✏️</button> <button class="btn ic del" data-act="del" data-id="${esc(e.id)}" title="حذف">🗑️</button>`]),null,'mov'))};

const toGroup=s=>{s=norm(s);return /رسم/.test(s)?'draw':/ماكول|اكل|طعام|مطعم/.test(s)?'food':/لعب|العاب/.test(s)?'games':null};
const toType=s=>{s=norm(s);return /مرتب|رواتب|راتب|اجور/.test(s)?'sal':/مبيع|ايراد/.test(s)?'sale':/مصر|مصاريف|تشغيل/.test(s)?'op':null};
function toDate(x){let y,m,d;if(typeof x==='number'){const p=XLSX.SSF.parse_date_code(x);if(!p)return null;({y,m,d}=p)}else{const s=norm(x);let a;
 if(a=s.match(/^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})$/))[,y,m,d]=a;else if(a=s.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4})$/))[,d,m,y]=a;else return null}
 y=+y;m=+m;d=+d;const t=new Date(Date.UTC(y,m-1,d));if(y<2000||y>2100||t.getUTCMonth()!==m-1||t.getUTCDate()!==d)return null;return t.toISOString().slice(0,10)}
const sig=e=>[e.date,e.group,e.type,e.amount,norm(e.note)].join('|');
function parseRows(rows,def){const hi=rows.findIndex(r=>r.some(c=>/تاريخ/.test(norm(c)))&&r.some(c=>/قيمه|مبلغ/.test(norm(c))));
 if(hi<0)return{error:'لم أجد صف العناوين. لازم يكون فيه أعمدة: التاريخ، المجموعة، القيمة، الشرح'};
 const h=rows[hi].map(norm),col=re=>h.findIndex(c=>re.test(c));const cd=col(/تاريخ/),cg=col(/مجموعه/),ca=col(/قيمه|مبلغ/),cn=col(/شرح|بيان|وصف/),ct=col(/نوع/);
 if(cg<0)return{error:'عمود المجموعة غير موجود'};
 const have={};S.entries.forEach(e=>have[sig(e)]=(have[sig(e)]||0)+1);const ok=[],bad=[],dup=[];
 rows.slice(hi+1).forEach((r,i)=>{if(r.every(c=>c===''||c==null))return;const note=cn<0?'':String(r[cn]??'').trim(),date=toDate(r[cd]),group=toGroup(r[cg]);
  const raw=typeof r[ca]==='number'?r[ca]:Number(norm(r[ca]).replace(/[,\s]|ج(نيه)?\.?/g,'')||NaN);
  const tc=ct<0?'':String(r[ct]??'').trim();const type=tc?toType(tc):(def!=='sale'&&toType(note)==='sal'?'sal':def);
  const why=[!date&&'تاريخ غير صحيح',!group&&'مجموعة غير معروفة',!(raw>0)&&'قيمة غير صحيحة',!type&&'نوع غير معروف'].filter(Boolean);
  if(why.length){bad.push([hi+i+2,why.join('، ')]);return}const e={id:uid()+i,date,group,type,amount:r2(raw),note,item:''};
  if(have[sig(e)]>0){have[sig(e)]--;dup.push(e)}else ok.push(e)});return{ok,bad,dup}}
let impType='op';
V.imp=()=>{let h=card('استيراد ملف Excel أو CSV',`<p class="note">الأعمدة المطلوبة: <b>التاريخ، المجموعة، القيمة، الشرح</b>، وعمود <b>النوع</b> اختياري (مبيعات / مصروف تشغيل / مرتبات). تُقرأ أول ورقة في الملف.</p><br><div class="row">
<label>لو الملف ليس فيه عمود النوع، اعتبر الحركات<select id="itype">${opts(T,impType)}</select></label><label>الملف<input type="file" id="file" accept=".xlsx,.xls,.csv"></label><button class="btn" data-act="tpl">تحميل نموذج Excel</button></div>
<p class="note">عند اختيار «مصروف تشغيل»، أي سطر شرحه فيه كلمة «مرتب» أو «أجور» يُحسب مرتبات. راجع المعاينة قبل الاعتماد.</p>`);
 if(pending){h+='<div class="grid"></div>';if(pending.error)h+=card('تعذرت القراءة',`<p class="neg">${pending.error}</p>`);else{const p=pending;
 h+=card(`معاينة: ${p.ok.length} حركة جديدة، ${p.dup.length} مكررة، ${p.bad.length} بها خطأ`,(p.bad.length?table(['رقم الصف','سبب عدم الاستيراد'],p.bad):'')+(p.dup.length?`<p class="note">المكررة موجودة بالفعل ولن تُضاف، إلا إذا ضغطت «إضافة الكل مع المكرر».</p>`:'')+ledger(p.ok)+`<br><div class="row"><button class="btn pri" data-act="commit" ${p.ok.length?'':'disabled'}>اعتماد ${p.ok.length} حركة</button>${p.dup.length?'<button class="btn" data-act="commitall">إضافة الكل مع المكرر</button>':''}<button class="btn" data-act="drop">إلغاء</button></div>`)}}return h};
V.cmp=()=>{const ms=months();if(!ms.length)return card('المقارنة','<p>لا توجد بيانات.</p>');const last=ms.slice(-12);
 return`<div class="grid">${card('المبيعات والمصروفات والصافي (آخر 12 شهر مسجل)',columns(last,flowSeries,netLine))}${card('صافي ربح الشركاء',columns(last,partnerSeries()))}${card('جدول المقارنة',table(['الشهر','المبيعات','المصروفات والمرتبات','صافي الشركة',...S.names],ms.slice().reverse().map(m=>{const c=calc(m);return[mname(m),c.sales,c.exp,c.net,c.p1,c.p2,c.p3]})))}</div>`};
function sheet(k){const isDash=k==='dash';const c=calc(month),m=month,i={p1:0,p2:1,p3:2}[k],title=isDash?'الداشبورد الشهري':k==='games'?'تقرير مبيعات الألعاب':k==='all'?'التقرير الشهري الشامل':'تقرير أرباح '+S.names[i];
 const ms=lastMonths(m,6);let b='';
 if(isDash){b=V.dash()}
 else if(k==='games'){const a=gameRows(m);b=a.length?gKpis(m)+card('ترتيب الألعاب حسب القيمة',gRank(a))+card('الألعاب بالصور',gallery(m,false))+card('حصة كل لعبة',gTree(a,300))+card('المبيعات والمرتجعات',gReturns(a))+card('تحليل 80/20',gPareto(a))+card('أداء الألعاب شهرياً',gHeat(m))+card('الجدول التفصيلي',gTable(a)):'<p>لا توجد بيانات ألعاب لهذا الشهر.</p>'}
 else if(k==='all')b=`<div class="grid g3">${kpi('إجمالي المبيعات',m,c=>c.sales,'brand')}${kpi('المصروفات والمرتبات',m,c=>c.exp,'exp',true)}${kpi('صافي ربح الشركة',m,c=>c.net,'draw')}</div><div class="grid g3">${partnerSeries().map(s=>kpi('صافي '+s[0],m,s[1],s[2])).join('')}</div>${card('تدفق الأموال',sankey(c,320))}${card('ملخص المجموعات',groupTable(c,Object.keys(G)))}${card('توزيع أرباح الألعاب والرسم',distTable(c))}${card('أرباح المأكولات',foodTable(c))}${card('مقارنة صافي ربح الشركاء',columns(ms,partnerSeries()))}${card('المبيعات والمصروفات والصافي',columns(ms,flowSeries,netLine))}${card('مصدر المبيعات',donut(Object.keys(G).map(g=>[G[g],c.v[g].sale,g]),c.sales,'إجمالي المبيعات'))}`;
 else{const pick=c=>c[k],ser=[[ 'صافي الربح',pick,k]];
  const top=k==='p1'?[['مجمل الألعاب والرسم',c=>c.base,'games'],[`الحصة ${c.pct}%`,c=>c.sh1,'p1'],['صافي الربح',pick,'p1']]:k==='p2'?[['مجمل الألعاب والرسم',c=>c.base,'games'],['صافي الربح',pick,'p2']]:[['مبيعات المأكولات',c=>c.v.food.sale,'food'],['التشغيل والمرتبات',c=>c.fexp,'exp'],['صافي الربح',pick,'p3']];
  b=`<div class="grid g${top.length}">${top.map((t,j)=>kpi(t[0],m,t[1],t[2],t[2]==='exp')).join('')}</div>`;
  if(k==='p1')b+=card('حساب الربح',table(['البند','القيمة'],[['مبيعات الألعاب',c.v.games.sale],['مبيعات الرسم ع الوش',c.v.draw.sale],['مجمل المبيعات',c.base],[`الحصة ${c.pct}% من المجمل`,c.sh1],['يخصم: مصاريف التشغيل',-c.op],['يخصم: المرتبات',-c.sal]],['صافي الربح',c.p1]));
  if(k==='p2')b+=card('حساب الربح',table(['البند','القيمة'],[['مبيعات الألعاب',c.v.games.sale],['مبيعات الرسم ع الوش',c.v.draw.sale],['مجمل المبيعات',c.base]],[`صافي الربح (${r2(100-c.pct)}% من المجمل)`,c.p2]));
  if(k==='p3')b+=card('حساب الربح',foodTable(c));
  b+=card('صافي الربح خلال الشهور',columns(ms,ser));}
 if(detail&&k!=='p2'&&k!=='games'&&!isDash){const l=c.list.filter(e=>k==='all'||(k==='p3'?e.group==='food':e.group!=='food'));b+=card('تفاصيل الحركات',ledger(l),'long')}
 if(detail&&k==='p2')b+=card('تفاصيل المبيعات',ledger(c.list.filter(e=>e.group!=='food'&&e.type==='sale')),'long');
 return`<section class="sheet ${isDash?'dash':''}" style="--c:var(--${k==='all'||k==='games'||isDash?'brand':k})">${rhead(title,`${plabel()} — المبالغ بالجنيه المصري${(S.entries.some(e=>e.demo&&e.date.startsWith(m))||repOf(m)?.demo)?' — <b class="neg">يتضمن بيانات تجريبية</b>':''}`)}${c.has?(c.fromReport&&detail&&(k==='all'||k==='p1'||k==='p2')?'<p class="note">مبيعات الألعاب المعتمدة من ملف الألعاب الشهري، وليست من حركات المبيعات المسجلة.</p>':'')+b:'<p>لا توجد حركات في هذا الشهر.</p>'}<div class="sign"><span>المحاسب: ..................</span><span>اعتماد الشريك: ..................</span></div></section>`}
V.rep=()=>`<div class="card noprint" style="margin-bottom:14px"><div class="row" style="margin:0"><label>نوع التقرير<select id="rtype">${opts({dash:'الداشبورد',all:'شامل',p1:esc(S.names[0]),p2:esc(S.names[1]),p3:esc(S.names[2]),games:'تقرير مبيعات الألعاب',each:'تقارير الشركاء الثلاثة (كل شريك في صفحة منفصلة)'},report)}</select></label>
<label style="flex-direction:row;align-items:center"><input type="checkbox" id="detail" ${detail?'checked':''}> إرفاق تفاصيل الحركات</label>${printSel()}<button class="btn pri" data-act="print">تصدير / طباعة PDF</button></div><p class="note">في نافذة الطباعة اختر «حفظ بتنسيق PDF»، المقاس A4، وفعّل «رسومات الخلفية» (للألوان)، وألغِ «الرؤوس والتذييلات».</p></div>${(report==='each'?['p1','p2','p3']:[report]).map(sheet).join('')}`;
V.set=()=>`<div class="grid g2">${card('اسم الشركة واللوجو والشركاء',`<div class="row">${S.logo?`<img class="logoprev" src="${esc(S.logo)}" alt="اللوجو">`:'<span class="note">لا يوجد لوجو</span>'}<label>${S.logo?'تغيير اللوجو':'رفع اللوجو'}<input type="file" id="lg" accept="image/*"></label>${S.logo?'<button class="btn del" data-act="logodel">حذف اللوجو</button>':''}</div><form id="sf" class="grid"><label>اسم الشركة<input name="company" required value="${esc(S.company)}"></label>${S.names.map((n,i)=>`<label>اسم الشريك ${i+1}<input name="n${i}" required value="${esc(n)}"></label>`).join('')}<label>نسبة الشريك الأول % لشهر ${mname(month)}<input type="number" name="mrate" min="0" max="100" step="0.01" required value="${S.rates[month]??S.pct}"></label><label>النسبة الافتراضية للشهور الجديدة %<input type="number" name="pct" min="0" max="100" step="0.01" required value="${S.pct}"></label><p class="note">الشريك الثاني يأخذ الباقي. كل شهر يحتفظ بنسبته، ولتعديل شهر قديم اختره من أعلى الصفحة.</p>
${S.names.map((n,i)=>`<label>رصيد سابق مستحق للشريك ${i+1} (قبل أول شهر مسجل)<input type="number" step="0.01" name="o${i}" value="${S.opening[i]}"></label>`).join('')}<label>رصيد الخزينة الافتتاحي<input type="number" step="0.01" name="cash" value="${S.cashOpen}"></label><label>حساسية التنبيهات: نبهني عند تغير أكبر من %<input type="number" min="1" max="500" name="alert" value="${S.alertPct}"></label>
<label>بنود المصروفات (كل بند في سطر)<textarea name="cats" rows="8" style="font:14px Cairo,Tahoma;padding:8px">${esc(S.cats.join('\n'))}</textarea></label><label>مصدر مبيعات الألعاب في حساب الأرباح<select name="gameSrc">${opts({report:'ملف الألعاب الشهري (إن وُجد)',ledger:'الحركات المسجلة'},S.gameSrc)}</select></label><button class="btn pri">حفظ الإعدادات</button></form>`)}
${card('النسخ الاحتياطي',`<p class="note">البيانات محفوظة داخل هذا المتصفح على هذا الجهاز فقط، ولا تنتقل لجهاز آخر إلا بنسخة احتياطية. مسح بيانات المتصفح يمسحها، فخذ نسخة بعد كل إدخال مهم.</p><br><div class="row"><button class="btn pri" data-act="backup">تنزيل نسخة احتياطية</button><label>استرجاع نسخة<input type="file" id="restore" accept=".json"></label></div><button class="btn del" data-act="wipe">مسح كل الحركات</button>`)}</div>`;
function render(){$('#company').textContent=S.company;brandHead(S.company,S.logo);{const lg=$('#logo');if(lg){lg.hidden=false;lg.src=S.logo||'icons/logo.svg'}}pApply();period=pMulti()?'custom':'month';$('#month').value=P.mode;$('#pfrom').value=P.from;$('#pto').value=P.to;$('#pdates').classList.toggle('on',P.mode==='custom');const l=$('#logo');l.hidden=!S.logo;if(S.logo)l.src=S.logo;
 rc={};ensureColors();navDraw();fit();
 const d=hasDemo()?'<div class="demo"><span><b>البيانات المعروضة مثال عملي</b> (نوفمبر من ملفك، وأكتوبر أرقام افتراضية للمقارنة). امسحها قبل تسجيل بياناتك.</span><button class="btn pri" data-act="nodemo">مسح المثال والبدء</button></div>':'';
 const nb=pMulti()&&['dash','games','partners'].includes(tab)?`<div class="card noprint" style="margin-bottom:12px"><p class="note"><b>الفترة المختارة تمتد على أكثر من شهر.</b> هذه الشاشة تحلل شهراً واحداً (آخر شهر في الفترة: ${mname(month)}). لعرض الفترة كاملة استخدم «التقارير».</p></div>`:'';queue=[];$('#main').innerHTML=d+nb+V[tab]()+catDetailHtml();mount()}
function keepForm(){const f=$('#sf'),v=f?[...new FormData(f)]:[];render();v.forEach(([k,x])=>{const el=$('#sf')?.elements[k];if(el)el.value=x})}
function download(name,text){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'application/json'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
const validEntry=e=>e&&typeof e.id==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(e.date)&&Object.hasOwn(G,e.group)&&Object.hasOwn(T,e.type)&&Number.isFinite(e.amount);
document.addEventListener('click',ev=>{const b=ev.target.closest('button');if(!b)return;if(b.dataset.tab){tab=b.dataset.tab;editId=null;render();return}const a=b.dataset.act,id=b.dataset.id;if(!a)return;
 if(a==='print'){window.print();return}
 if(a==='gpdf'||a==='dpdf'){tab='rep';report=a==='dpdf'?'dash':(gaGroup==='games'?'games':'games:'+gaGroup);render();scrollTo(0,0);setTimeout(()=>{live.forEach(c=>c.getZr().flush());window.print()},600);return}
 if(a==='logodel'){S.logo='';save();keepForm();return}
 if(a==='imgdel'){if(!confirm('حذف الصورة؟'))return;delete S.images[norm(id)];save();const y=scrollY;render();scrollTo(0,y);return}
 if(a==='gimgtoggle'){gImgEdit=!gImgEdit;const y=scrollY;render();scrollTo(0,y);return}
 if(a==='catdetail'){openCatDetail(id);return}
 if(a==='catclose'){catDetail='';render();return}
 if(a==='gtpl'){const w=XLSX.utils.book_new(),s=XLSX.utils.aoa_to_sheet([['اسم اللعبة','المبيعات','المرتجعات','القيمة'],...S.games.map(g=>[g,'','',''])]);s['!cols']=[24,14,14,14].map(wch=>({wch}));w.Workbook={Views:[{RTL:true}]};XLSX.utils.book_append_sheet(w,s,'الألعاب');XLSX.writeFile(w,'نموذج-الألعاب.xlsx');return}
 if(a==='gcommit'){const r=gParse();if(!r.ok.length)return;if(repOf(month)&&!confirm('توجد بيانات ألعاب لشهر '+mname(month)+'. استبدالها؟'))return;if(r.bad.length&&!confirm('يوجد '+r.bad.length+' سطر لن يُستورد. متابعة؟'))return;
  if(!askPurge())return;if(S.gameDaily.some(x=>x.date.startsWith(month))&&!confirm('هذا الشهر له مبيعات يومية، وهي المعتمدة. الملف الشهري لن يؤثر إلا بعد حذفها. متابعة؟'))return;S.gameReports[month]={rows:r.ok};r.ok.forEach(x=>{if(!S.games.some(g=>norm(g)===norm(x.name)))S.games.push(x.name)});gp=null;save()}
 if(a==='gdrop')gp=null;if(a==='gdel'){if(!confirm('حذف بيانات ألعاب '+mname(month)+'؟'))return;delete S.gameReports[month];S.gameDaily=S.gameDaily.filter(x=>!x.date.startsWith(month));save()}
 if(a==='nodemo'){if(!confirm('مسح بيانات المثال؟'))return;purgeDemo();gp=null;month=months().at(-1)||today().slice(0,7);save()}
 if(a==='edit'){editId=id;render();scrollTo(0,0);return}if(a==='cancel')editId=null;
 if(a==='del'){if(!confirm('حذف هذه الحركة؟'))return;if(id.startsWith('rep:')){const[,rm,ri]=id.split(':');if(S.gameReports[rm])S.gameReports[rm].rows.splice(+ri,1)}else{S.entries=S.entries.filter(e=>e.id!==id);S.gameDaily=S.gameDaily.filter(x=>x.id!==id)}if(editId===id)editId=null;save()}
 if(a==='commit'||a==='commitall'){const add=a==='commit'?pending.ok:[...pending.ok,...pending.dup];if(!add.length)return;add.forEach(e=>{if(e.type!=='sale'&&!e.cat)e.cat=e.type==='sal'?'مرتبات':'أخرى'});if(!askPurge())return;add.forEach(e=>{if(e.no==null)e.no=nextNo()});S.entries.push(...add);save();month=add.map(e=>e.date).sort().at(-1).slice(0,7);pending=null;tab='dash';alert('تم استيراد '+add.length+' حركة')}
 if(a==='drop')pending=null;
 if(a==='tpl'){const w=XLSX.utils.book_new(),s=XLSX.utils.aoa_to_sheet([['التاريخ','المجموعة','النوع','القيمة','الشرح'],['2026-12-01','المأكولات','مصروف تشغيل',1000,'خامات مأكولات - شراء لبن ودقيق'],['2026-12-01','الألعاب','مبيعات',15000,'مبيعات اليوم']]);s['!cols']=[14,16,16,12,36].map(wch=>({wch}));w.Workbook={Views:[{RTL:true}]};XLSX.utils.book_append_sheet(w,s,'الحركات');XLSX.writeFile(w,'نموذج-الحركات.xlsx');return}
 if(a==='backup'){download('نسخة-احتياطية-'+new Date().toLocaleDateString('en-CA')+'.json',JSON.stringify(S));return}
 if(a==='wipe'){if(!confirm('سيتم مسح كل الحركات نهائياً. هل أخذت نسخة احتياطية؟'))return;S.entries=[];S.gameReports={};S.gameDaily=[];S.payments=[];S.custody=[];S.transfers=[];S.rates={};S.monthRules={};draft=null;save()}
 if(a==='wipeall'){const word=prompt('تحذير: سيتم مسح كل ما في البرنامج نهائياً (الحركات، الشركاء، الحسابات، الصلاحيات، الصور، الإعدادات).'+String.fromCharCode(10)+'اكتب «مسح» للتأكيد:');if(word===null)return;if(word.trim()!=='مسح'){alert('لم يتم المسح: كلمة التأكيد غير مطابقة.');return}
  const keep={company:S.company,logo:S.logo};
  try{Object.keys(localStorage).filter(k=>k.indexOf('funpark')===0).forEach(k=>localStorage.removeItem(k))}catch(e){}
  try{sessionStorage.clear()}catch(e){}
  S=defaults();S.company=keep.company;S.logo=keep.logo||'';
  try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}
  const done=()=>location.reload();
  if(window.fpResetAll){Promise.resolve(window.fpResetAll()).then(done,done)}else done();
  return}
 render()});
document.addEventListener('submit',ev=>{ev.preventDefault();const f=Object.fromEntries(new FormData(ev.target));
 if(ev.target.id!=='f'&&ev.target.id!=='pf')return;
 if(ev.target.id==='f'){const e={date:f.date,group:f.group,type:f.cat===''?'sale':f.cat==='مرتبات'?'sal':'op',cat:f.cat,amount:r2(+f.amount),note:f.note.trim(),item:(f.item||'').trim(),qty:f.qty!==''&&f.qty!=null&&+f.qty>=0?r2(+f.qty):null,paidBy:f.cat===''?'':(f.src||'')};if(!(e.amount>0))return;if(e.type!=='sale'){const w=tOf(e.paidBy),wn=w==='main'?'الخزينة الرئيسية':'خزينة الكاشير',old=editId?S.entries.find(x=>x.id===editId&&x.type!=='sale'&&tOf(x.paidBy)===w):null,bal=r2(trNow(w)+(old?old.amount:0));if(e.amount>bal+0.004){alert(bal<=0?'لا يمكن تسجيل المصروف: رصيد '+wn+' = '+fmt(bal)+' ج.\nأضف إيراداً أو حوّل مبلغاً للخزينة أولاً.':'لا يمكن تسجيل المصروف: رصيد '+wn+' هو '+fmt(bal)+' ج فقط ولا يكفي لمصروف '+fmt(e.amount)+' ج.');return}}
  if(editId)S.entries=S.entries.map(x=>x.id===editId?{...x,...e,id:editId,qty:e.qty??x.qty??null,item:e.item||x.item||''}:x);else S.entries.push({id:uid(),no:nextNo(),...e});editId=null;month=e.date.slice(0,7)}
 else if(ev.target.id==='pf'){const x={id:uid(),date:f.date,partner:+f.partner,amount:r2(+f.amount),note:f.note.trim()};if(!(x.amount>0))return;S.payments.push(x);month=x.date.slice(0,7)}
 else{if(new Set([f.n0,f.n1,f.n2].map(s=>s.trim())).size<3||[f.n0,f.n1,f.n2].some(s=>!s.trim())){alert('اكتب ثلاثة أسماء مختلفة للشركاء');return}S.company=f.company.trim();S.names=[f.n0,f.n1,f.n2].map(s=>s.trim());stamp();S.pct=+f.pct;S.rates[month]=+f.mrate;S.opening=[+f.o0||0,+f.o1||0,+f.o2||0];S.cashOpen=+f.cash||0;S.alertPct=+f.alert||15;S.cats=[...new Set(['مرتبات',...f.cats.split('\n').map(s=>s.trim()).filter(Boolean)])];S.gameSrc=f.gameSrc;S.games=f.games.split('\n').map(s=>s.trim()).filter(Boolean);alert('تم الحفظ')}
 save();render()});
document.addEventListener('change',ev=>{const t=ev.target;
 if(t.id==='month'){P.mode=t.value;pApply();editId=null;draft=null;render()}
 if(t.id==='pfrom'||t.id==='pto'){if(t.value){P.mode='custom';if(t.id==='pfrom')P.from=t.value;else P.to=t.value;if(P.from>P.to){if(t.id==='pfrom')P.to=P.from;else P.from=P.to}editId=null;draft=null;render()}}
 if(t.id==='gasel'){gaGroup=t.value;gsel='';gImgEdit=false;const y=scrollY;render();scrollTo(0,y)}
 if(t.id==='gsel'){gsel=t.value;const y=scrollY;render();scrollTo(0,y)}
 if(t.dataset.img&&t.files[0])setImage(t.dataset.img,t.files[0]);
 if(t.dataset.map){gp.map[t.dataset.map]=+t.value;render()}
 if(t.id==='gfile'&&t.files[0]){const f=t.files[0],r=new FileReader();r.onload=()=>{try{const u=new Uint8Array(r.result),wb=/\.csv$/i.test(f.name)?XLSX.read(new TextDecoder().decode(u),{type:'string',raw:true}):XLSX.read(u,{type:'array'});
  const rows=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,raw:true,defval:''});const full=x=>x.filter(c=>String(c).trim()!=='').length;
  let head=rows.findIndex(x=>full(x)>=3&&x.some(c=>/مرتجع|مبيع|قيم|لعب/.test(norm(c))));if(head<0)head=rows.findIndex(x=>full(x)>=3);
  gp=head<0?{error:'لم أجد جدولاً في الملف'}:{rows,head,map:guess(rows[head].map(norm))}}catch(e){gp={error:'الملف غير مقروء'}}render()};r.readAsArrayBuffer(f)}
 if(t.id==='pmode'){PM.set(t.value);return}if(t.id==='rtype'){report=t.value;render()}if(t.id==='detail'){detail=t.checked;render()}
 if(t.id==='itype'){impType=t.value;pending=null;render()}
 if(t.id==='file'&&t.files[0]){const r=new FileReader();r.onload=()=>{try{const u=new Uint8Array(r.result);let wb;if(/\.csv$/i.test(t.files[0].name))wb=XLSX.read(new TextDecoder().decode(u),{type:'string',raw:true});else wb=XLSX.read(u,{type:'array'});
   pending=parseRows(XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,raw:true,defval:''}),impType)}catch(e){pending={error:'الملف غير مقروء'}}render()};r.readAsArrayBuffer(t.files[0])}
 if(t.id==='lg'&&t.files[0]){const url=URL.createObjectURL(t.files[0]),im=new Image();im.onload=()=>{const w=im.width||400,h=im.height||400,k=Math.min(1,400/Math.max(w,h)),cv=document.createElement('canvas');cv.width=Math.max(1,Math.round(w*k));cv.height=Math.max(1,Math.round(h*k));cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);URL.revokeObjectURL(url);S.logo=cv.toDataURL('image/png');save();keepForm()};im.onerror=()=>{URL.revokeObjectURL(url);alert('تعذرت قراءة الصورة. استخدم JPG أو PNG.')};im.src=url}
 if(t.id==='restore'&&t.files[0]){t.files[0].text().then(x=>{const d=JSON.parse(x);if(!Array.isArray(d.entries)||!d.entries.every(validEntry)||!Array.isArray(d.names)||!Array.isArray(d.games))throw 0;const reps=d.gameReports||{};if(!Object.entries(reps).every(([k,v])=>/^\d{4}-\d{2}$/.test(k)&&Array.isArray(v.rows)&&v.rows.every(x=>typeof x.name==='string'&&[x.sold,x.ret,x.value].every(Number.isFinite))))throw 0;if(!Object.values(d.images||{}).every(v=>typeof v==='string'&&v.startsWith('data:image/')))throw 0;const iso=x=>/^\d{4}-\d{2}-\d{2}$/.test(x);if(!(d.gameDaily||[]).every(x=>iso(x.date)&&typeof x.name==='string'&&[x.sold,x.ret,x.value].every(Number.isFinite))||!(d.payments||[]).every(x=>typeof x.id==='string'&&iso(x.date)&&Number.isInteger(x.partner)&&x.partner>=0&&x.partner<d.names.length&&Number.isFinite(x.amount))||!Object.values(d.rates||{}).every(Number.isFinite)||!(d.opening||[0,0,0]).every(Number.isFinite)||!Number.isFinite(d.cashOpen??0)||!Number.isFinite(d.alertPct??15)||!(d.cats||[]).every(x=>typeof x==='string'))throw 0;if(!(d.employees||[]).every(x=>typeof x.id==='string'&&typeof x.name==='string'&&Number.isFinite(x.open))||!(d.custody||[]).every(x=>typeof x.id==='string'&&iso(x.date)&&typeof x.emp==='string'&&['give','back'].includes(x.type)&&Number.isFinite(x.amount)))throw 0;const okR=r=>r&&Object.entries(r).every(([g,l])=>Object.hasOwn(G,g)&&Array.isArray(l)&&l.every(x=>Number.isInteger(x.p)&&x.p>=0&&x.p<d.names.length&&Number.isFinite(x.pct)&&Number.isFinite(x.bear)&&['gross','net','all','custom'].includes(x.mode)));if(d.rules&&!(okR(d.rules)&&Object.values(d.monthRules||{}).every(okR)))throw 0;if(!confirm('سيتم استبدال البيانات الحالية بالنسخة. متابعة؟'))return;S=upgrade(d);draft=null;rc={};loadError=false;save();month=months().at(-1)||month;render()}).catch(()=>alert('ملف النسخة غير صالح'))}});
