/* =====================================================
   واجهة الشريك: الصلاحيات والشاشات (عرض فقط + PDF)
   ===================================================== */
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
function pReconcile(){let ch=false;while(AUTH.partners.length<S.names.length){AUTH.partners.push({i:AUTH.partners.length,pid:newPid(),uid:'',pinSalt:'',pinHash:'',months:{mode:'all',list:[]},tabs:['dash'],sec:{}});ch=true}if(AUTH.partners.length>S.names.length){AUTH.partners.length=S.names.length;ch=true}AUTH.partners.forEach((p,i)=>{p.i=i;if(!p.pid){p.pid=newPid();ch=true}});if(ch)saveAuth()}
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

