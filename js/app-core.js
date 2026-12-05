/* =====================================================
   التطبيق الرئيسي: الداشبورد والتقارير والإعدادات
   ===================================================== */

"use strict";
const KEY='funpark-v1';
const norm=s=>String(s??'').replace(/[٠-٩]/g,d=>d.charCodeAt(0)-1632).replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/[ً-ْـ]/g,'').replace(/٫/g,'.').replace(/٬/g,'').trim();
function legacyRules(p){const two=()=>[{p:0,pct:p,mode:'all',bear:100},{p:1,pct:Math.round((100-p)*100)/100,mode:'gross',bear:0}];return{games:two(),draw:two(),food:[{p:2,pct:100,mode:'net',bear:100}]}}

const G={games:'الألعاب',draw:'الرسم ع الوش',food:'المأكولات'};
const T={sale:'مبيعات',op:'مصروف تشغيل',sal:'مرتبات'};
const GAMES=['عربيات متصادمة','العروسة','عربيات ديسكو','السلسلة','الحصان','سوينج','الثور','الشلال','قطار سريع','المتاهة','ترامبولين','عجل','بيبى كار كهرباء','بيبى كار يدوى'];
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
function demo(){const out=[];const add=(m,group,type,cat,amount,note,d='28')=>{if(amount)out.push({id:uid(),date:m+'-'+d,group,type,cat,amount,note,item:'',demo:true,paidBy:m==='2026-11'&&(d==='07'||d==='10')?'demo-emp':''})};
 [['2026-10',[6200,36500],[22000,26000,20000],17500],['2026-11',[5000,40000],[30000,25000,20000],15000]].forEach(([m,s,o,f],k)=>{add(m,'games','sale','',k?400000:365000,'إجمالي مبيعات الشهر (مثال)');add(m,'draw','sale','',s[0],'مبيعات (مثال)');add(m,'food','sale','',s[1],'مبيعات (مثال)');
  add(m,'games','op','صيانة',o[0],'صيانة الألعاب (مثال)','07');add(m,'games','op','كهرباء ومياه',o[1],'فاتورة (مثال)','14');add(m,'games','op','إيجار',o[2],'إيجار (مثال)','01');add(m,'food','op','خامات',f,'خامات مأكولات (مثال)','10');
  add(m,'games','sal','مرتبات',100000,'مرتبات الشهر (مثال)');add(m,'food','sal','مرتبات',20000,'مرتبات الشهر (مثال)')});return out}
function demoReports(){const out={};[['2026-10',365000,0],['2026-11',400000,1]].forEach(([m,total,k])=>{
 const w=[17,6,11,5,7,5,6,8,12,6,9,3,3,2].map((x,i)=>x*(k?1:[.9,1.15,.95,1,1.05,.85,1.2,.9,.92,1.1,1,.8,1.1,1][i]));const sum=w.reduce((a,b)=>a+b);let left=total;
 const price=[30,20,30,25,15,20,30,35,40,15,20,10,20,15];out[m]={demo:true,rows:GAMES.map((name,i)=>{const value=i===13?left:Math.round(total*w[i]/sum/100)*100;left-=value;const net=Math.round(value/price[i]),ret=Math.round(net*(.01+((i*7+k*3)%9)/200));return{name,sold:net+ret,ret,value}})}});return out}
const CATS=['مرتبات','صيانة','إيجار','كهرباء ومياه','خامات','دعاية','أخرى'];
function toDaily(reps){const out=[];for(const m in reps){const n=new Date(+m.slice(0,4),+m.slice(5),0).getDate();const w=[...Array(n)].map((_,i)=>{const d=new Date(+m.slice(0,4),+m.slice(5)-1,i+1).getDay();return([1,.8,.85,.95,1.4,2.1,1.7][d])*(1+((i*5)%7)/40)}),W=w.reduce((a,b)=>a+b);
 reps[m].rows.forEach(r=>{let c=0,p={sold:0,ret:0,value:0};w.forEach((x,i)=>{c+=x;const o={date:m+'-'+String(i+1).padStart(2,'0'),name:r.name,demo:true};for(const k in p){const v=Math.round(r[k]*c/W);o[k]=v-p[k];p[k]=v}if(o.sold||o.value)out.push(o)})})}return out}
const demoPay=()=>[['2026-10-30',0,40000],['2026-10-30',1,140000],['2026-11-29',1,100000]].map(([date,partner,amount])=>({id:uid(),date,partner,amount,note:'دفعة من الأرباح (مثال)',demo:true}));
const defaults=()=>({monthRules:{},rules:legacyRules(60),gameDaily:[],gameReports:{},products:{draw:[],food:[]},codes:Object.fromEntries(GAMES.map((g,i)=>[norm(g),String(101+i)])),cats:CATS.slice(),rates:{},payments:[],employees:[],transfers:[],custody:[],opening:[0,0,0],cashOpen:0,cashierOpen:0,alertPct:15,gameSrc:'report',images:{},company:'شركة الألعاب وملاهي الأطفال',logo:'',names:['الشريك الأول','الشريك الثاني','الشريك الثالث'],pct:60,games:GAMES.slice(),entries:[],seq:0});
function upgrade(d){const s=Object.assign(defaults(),d),hasDemo=(d.entries||[]).some(e=>e.demo);
 if(!d.gameReports)s.gameReports=hasDemo?demoReports():{};
 if(!s.products||typeof s.products!=='object')s.products={draw:[],food:[]};s.products.draw=Array.isArray(s.products.draw)?s.products.draw:[];s.products.food=Array.isArray(s.products.food)?s.products.food:[];
 if(!d.products){const seen=new Set();s.entries.forEach(e=>{const n=String(e.item||'').trim();if(e.type==='sale'&&(e.group==='draw'||e.group==='food')&&n&&!seen.has(e.group+'|'+norm(n))){seen.add(e.group+'|'+norm(n));s.products[e.group].push(n)}})}
 if(!d.gameDaily){const dm={},keep={};for(const m in s.gameReports)(s.gameReports[m].demo?dm:keep)[m]=s.gameReports[m];s.gameDaily=toDaily(dm);s.gameReports=keep}
 if(!d.payments)s.payments=hasDemo?demoPay():[];if(!d.employees){s.employees=[];s.custody=[]}if(d.cashierOpen==null)s.cashierOpen=(d.employees||[]).filter(e=>!e.demo).reduce((t,e)=>t+(+e.open||0),0);if(!Array.isArray(d.transfers))s.transfers=[];if(!d.codes)s.codes=(hasDemo?s.codes:{});
 if(!d.rules){s.rules=legacyRules(s.pct??60);s.monthRules={};for(const m in d.rates||{})s.monthRules[m]=legacyRules(d.rates[m])}
 s.entries.forEach(e=>{if(e.type!=='sale'&&!e.cat)e.cat=e.type==='sal'?'مرتبات':'أخرى'});
 if(s.seq==null)s.seq=0;
 const num=arr=>arr.slice().sort((a,b)=>String(a.date).localeCompare(String(b.date))).forEach(x=>{if(x.no==null)x.no=++s.seq});
 num(s.entries);num(s.gameDaily);
 s.gameDaily.forEach(x=>{if(!x.id)x.id=uid()});
 return s}
let S,loadError=false;
try{const raw=localStorage.getItem(KEY);S=raw?upgrade(JSON.parse(raw)):defaults();stamp()}catch(e){loadError=true;S=defaults()}
function stamp(){S.entries.map(e=>e.date.slice(0,7)).concat(Object.keys(S.gameReports),S.gameDaily.map(x=>x.date.slice(0,7))).forEach(m=>{if(!S.monthRules[m])S.monthRules[m]=JSON.parse(JSON.stringify(S.rules))})}
function save(){rc={};stamp();if(loadError){alert('تعذر قراءة البيانات المحفوظة، فلن يتم الحفظ فوقها. استرجع نسخة احتياطية من الإعدادات.');return}
 try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){alert('تعذر الحفظ على هذا المتصفح. خذ نسخة احتياطية الآن من الإعدادات.')}}
const nextNo=()=>++S.seq;
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const r2=n=>Math.round((n+Number.EPSILON)*100)/100;
const fmt=n=>n.toLocaleString('en-US',{maximumFractionDigits:2});
const money=n=>`<span class="num ${n<0?'neg':''}">${fmt(r2(n))}</span>`;
const MN=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
const mname=m=>MN[+m.slice(5)-1]+' '+m.slice(0,4);
const prevM=m=>{let y=+m.slice(0,4),n=+m.slice(5)-1;if(!n){n=12;y--}return y+'-'+String(n).padStart(2,'0')};
const months=()=>[...new Set([...S.entries.map(e=>e.date.slice(0,7)),...Object.keys(S.gameReports),...S.gameDaily.map(x=>x.date.slice(0,7))])].sort();
const sumK=(a,k)=>r2(a.reduce((s,x)=>s+x[k],0));
function delta(cur,m,pick,bad){const p=calc(prevM(m));if(!p.has)return'<div class="delta flat">لا توجد بيانات للشهر السابق</div>';
 const old=pick(p),d=r2(cur-old);if(!d)return'<div class="delta flat">بدون تغيير عن الشهر السابق</div>';
 const good=bad?d<0:d>0;return`<div class="delta ${good?'up':'down'}">${d>0?'▲':'▼'} <span class="num">${fmt(Math.abs(d))}${old?' ('+fmt(Math.abs(d/old*100).toFixed(1)*1)+'%)':''}</span> عن الشهر السابق</div>`}
const kpi=(t,m,pick,color,bad)=>{const v=pick(calc(m));return`<div class="card kpi" style="--c:var(--${color})"><span>${esc(t)}</span><b>${money(v)} <small class="note">ج</small></b>${delta(v,m,pick,bad)}</div>`};
const COL={brand:['#5b6cf0','#26339b'],games:['#46a6ff','#1d5fc4'],draw:['#2fd09a','#0d7655'],food:['#ffa15c','#d4491a'],exp:['#f7708a','#a81f45'],p1:['#8b73f0','#3d2b92'],p2:['#25c3d6','#08697c'],p3:['#ffa15c','#d4491a']};
const PAL=['#3446c8','#2a8ae0','#17b6c9','#18a878','#76b83f','#e6b012','#f08a24','#e2562b','#d53f63','#b6459c','#8250c4','#5a55c9','#4c7a99','#8a7a66'];
const grad=(k,h)=>new echarts.graphic.LinearGradient(0,0,h?1:0,h?0:1,[{offset:0,color:COL[k][h?1:0]},{offset:1,color:COL[k][h?0:1]}]);
const short=v=>Math.abs(v)>=1e6?fmt(+(v/1e6).toFixed(2))+' م':Math.abs(v)>=1e3?fmt(+(v/1e3).toFixed(1))+' ألف':fmt(r2(v));
let queue=[],live=[],cid=0;
function chart(option,h=300){if(tab==='rep'&&report!=='dash'&&h>=300&&h<=360)h=h===360?290:240;const id='ch'+(++cid);queue.push([id,option]);return`<div class="chart ${h>=340?'big':''}" id="${id}" style="height:${h}px"></div>`}
function mount(){live.forEach(c=>c.dispose());live=queue.map(([id,o])=>{const el=document.getElementById(id);if(!el)return null;const c=echarts.init(el,null,{renderer:'svg'});
 const still=tab==='rep';c.setOption(Object.assign({animation:!still,animationDuration:900,textStyle:{fontFamily:'Cairo,Tahoma'}},o,o.tooltip===null?{}:{tooltip:Object.assign({confine:true,valueFormatter:v=>typeof v==='number'?fmt(r2(v)):v,textStyle:{fontFamily:'Cairo,Tahoma'},extraCssText:'direction:rtl;text-align:right;border-radius:10px'},o.tooltip)}));return c}).filter(Boolean);queue=[]}
addEventListener('resize',()=>{if(tab!=='rep')live.forEach(c=>c.resize())});
const vAxis=(extra={})=>Object.assign({type:'value',position:'right',axisLabel:{formatter:short,color:'#667085'},splitLine:{lineStyle:{color:'#e8ebf3',type:'dashed'}}},extra);
const cAxis=data=>({type:'category',inverse:true,data,axisTick:{show:false},axisLine:{lineStyle:{color:'#cfd5e3'}},axisLabel:{color:'#475067'}});
const legend={top:0,icon:'circle'};
function columns(ms,series,line){return chart({legend,grid:{left:12,right:12,top:44,bottom:8,containLabel:true},tooltip:{trigger:'axis'},xAxis:cAxis(ms.map(mname)),yAxis:vAxis(),
 series:[...series.map(s=>({name:s[0],type:'bar',barMaxWidth:34,data:ms.map(m=>s[1](calc(m))),itemStyle:{color:grad(s[2]),borderRadius:6},label:{show:!line&&ms.length*series.length<=9,position:line?'insideTop':'top',color:line?'#fff':'#172033',formatter:p=>short(p.value),fontWeight:700}})),
 ...(line?[{name:line[0],type:'line',smooth:true,data:ms.map(m=>line[1](calc(m))),symbolSize:11,lineStyle:{width:4,color:COL[line[2]][1]},itemStyle:{color:COL[line[2]][1],borderColor:'#fff',borderWidth:2}}]:[])]},300)}
function donut(items,total,label,h=300){const a=items.filter(x=>x[1]>0);return chart({tooltip:{trigger:'item'},legend:{bottom:0,icon:'circle'},
 title:{text:short(total),subtext:label,left:'center',top:'34%',textStyle:{fontSize:24,fontWeight:800,fontFamily:'Cairo,Tahoma'}},
 series:[{type:'pie',radius:['54%','74%'],center:['50%','44%'],itemStyle:{borderRadius:9,borderColor:'#fff',borderWidth:3},label:{formatter:'{d}%',fontWeight:700},data:a.map(x=>({name:x[0],value:x[1],itemStyle:{color:grad(x[2])}}))}]},h)}
function waterfall(c){const steps=[['المبيعات',c.sales,'brand'],['التشغيل',-r2(c.op+c.v.food.op),'exp'],['المرتبات',-r2(c.sal+c.v.food.sal),'exp']];let run=0;const bars=steps.map(([n,v,k])=>{const a=run;run=r2(run+v);return[n,a,run,v,k]});bars.push(['صافي الربح',0,c.net,c.net,c.net<0?'exp':'draw']);
 return chart({grid:{left:12,right:12,top:30,bottom:8,containLabel:true},xAxis:Object.assign(cAxis(bars.map(b=>b[0])),{axisLabel:{interval:0,fontSize:innerWidth<=700?10:12,color:'#475067'}}),yAxis:vAxis(),tooltip:{formatter:p=>bars[p.dataIndex][0]+': '+fmt(bars[p.dataIndex][3])},
 series:[{type:'custom',data:bars.map((b,i)=>[i,b[1],b[2]]),encode:{x:0,y:[1,2]},renderItem:(p,api)=>{const i=api.value(0),a=api.coord([i,api.value(1)]),z=api.coord([i,api.value(2)]),w=Math.min(60,api.size([1,0])[0]*.55),y=Math.min(a[1],z[1]),h=Math.max(2,Math.abs(a[1]-z[1]));
 return{type:'group',children:[{type:'rect',shape:{x:a[0]-w/2,y,width:w,height:h,r:6},style:{fill:grad(bars[i][4])}},{type:'text',style:{x:a[0],y:y-5,text:short(bars[i][3]),textAlign:'center',textVerticalAlign:'bottom',font:'bold 12px Cairo,Tahoma',fill:'#172033'}}]}}}]},300)}
function hero(t,m,pick,k,bad,spark=tab!=='rep'){const v=pick(calc(m)),ms=lastMonths(m,6),p=calc(prevM(m));let d='لا توجد مقارنة بالشهر السابق';
 if(p.has){const o=pick(p),x=r2(v-o);d=x?`${x>0?'▲':'▼'} <span class="num">${fmt(Math.abs(x))}${o?' ('+(Math.abs(x/o*100)).toFixed(1)+'%)':''}</span> عن الشهر السابق`:'بدون تغيير'}
 return`<div class="hero" style="--a:${COL[k][1]};--b:${COL[k][0]}"><span class="t">${esc(t)}</span><b>${money(v)}</b><small>${d}</small>${spark?chart({grid:{left:2,right:2,top:6,bottom:4},tooltip:null,xAxis:{type:'category',inverse:true,show:false,boundaryGap:false,data:ms},yAxis:{show:false,type:'value',scale:true},series:[{type:'line',smooth:true,silent:true,symbol:ms.length<2?'circle':'none',data:ms.map(x=>pick(calc(x))),lineStyle:{color:'#fff',width:2.5},areaStyle:{color:'#ffffff40'}}]},42):''}</div>`}
const lastMonths=(m,n)=>{const a=months().filter(x=>x<=m);if(!a.includes(m))a.push(m);return a.slice(-n)};
const flowSeries=[['المبيعات',c=>c.sales,'brand'],['المصروفات والمرتبات',c=>c.exp,'exp']];
const netLine=['صافي الشركة',c=>c.net,'draw'];
const mismatch=c=>c.gr&&c.ledgerGames&&Math.abs(c.ledgerGames-sumK(c.gr.rows,'value'))>.5?`<div class="demo"><span><b>تنبيه مطابقة:</b> مبيعات الألعاب في ملف الألعاب ${money(sumK(c.gr.rows,'value'))} وفي الحركات المسجلة ${money(c.ledgerGames)}. المعتمد في الأرباح: <b>${c.fromReport?'ملف الألعاب':'الحركات المسجلة'}</b> (تقدر تغيره من الإعدادات).</span></div>`:'';


/* ترويسة موحدة لكل التقارير: اسم الشركة يميناً، عنوان التقرير في المنتصف، اللوجو يساراً */
const rhead=(title,sub)=>`<div class="rhead"><div class="rh-co">${esc(S.company)}</div><div class="rh-t"><h2>${esc(title)}</h2>${sub?`<div class="note">${sub}</div>`:''}</div><div class="rh-lg"><img src="${esc(S.logo||'icons/logo.svg')}" alt=""></div></div>`;
/* نمط الطباعة: ألوان أو أبيض وأسود (A4) */
const PM={get:()=>{try{return localStorage.getItem('funpark-pm')||'color'}catch(e){return'color'}},set:v=>{try{localStorage.setItem('funpark-pm',v)}catch(e){}document.documentElement.classList.toggle('bw',v==='bw')}};PM.set(PM.get());
const printSel=()=>`<label>الطباعة (A4)<select id="pmode"><option value="color" ${PM.get()==='color'?'selected':''}>ألوان</option><option value="bw" ${PM.get()==='bw'?'selected':''}>أبيض وأسود</option></select></label>`;

/* اسم التبويب وأيقونته = اسم الشركة ولوجو الشركة */
function brandHead(name,logo){try{if(name)document.title=name;let l=document.querySelector('link[rel="icon"]');if(!l){l=document.createElement('link');l.rel='icon';document.head.appendChild(l)}const h=logo||'icons/logo.svg';if(l.dataset.h!==h){l.dataset.h=h;l.removeAttribute('type');l.href=h}}catch(e){}}
