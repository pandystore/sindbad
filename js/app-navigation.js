/* =====================================================
   القائمة والتنقل والأحداث
   ===================================================== */
"use strict";
/* navigation */
const nb=(k,label,act)=>`<button class="nv ${tab===k?'on':''}" ${act?'data-act="menu"':`data-tab="${k}"`}><svg viewBox="0 0 24 24"><path d="${ICON[k]}"/></svg><span>${label}</span></button>`;
const NAVG=[['الرئيسية',['dash','rep']],['التحليلات',['games','days','cmp']],['المالية',['entry','sales','expenses','cash','partners']],['البيانات',['imp','set']]];
let shut={};try{shut=JSON.parse(localStorage.getItem('funpark-nav2')||'{}')||{}}catch(e){shut={}} /* shut = القوائم المفتوحة يدوياً؛ الافتراضي: كلها مطوية */
function navDraw(){$('#nav').innerHTML=NAVG.map(g=>{const off=!shut[g[0]];return`<button type="button" class="gh ${g[1].includes(tab)?'has':''}" data-act="grp" data-id="${g[0]}" aria-expanded="${!off}"><span>${g[0]}</span><i>${off?'◂':'▾'}</i></button><div class="gb" ${off?'hidden':''}>${g[1].map(k=>nb(k,TABS[k])).join('')}</div>`}).join('');
 $('#bottom').innerHTML=nb('dash','الرئيسية')+nb('expenses','المصروفات')+nb('imp','استيراد')+nb('rep','التقارير')+nb('more','المزيد',true)}
const fit=()=>document.documentElement.style.setProperty('--z',Math.min(1,($('#main').clientWidth-16)/782));
addEventListener('resize',fit);
function rerender(){const y=scrollY;render();scrollTo(0,y)}
function goReport(k){tab='rep';period='month';report=k;render();scrollTo(0,0)}
document.addEventListener('click',ev=>{const b=ev.target.closest('[data-act],[data-tab]');if(!b)return;const a=b.dataset.act,id=b.dataset.id;
 if(a==='grp'){shut[id]=!shut[id];try{localStorage.setItem('funpark-nav2',JSON.stringify(shut))}catch(e){}navDraw();return}
 if(a==='menu'){document.body.classList.toggle('menu');return}if(b.dataset.tab){document.body.classList.remove('menu');scrollTo(0,0);return}
 if(a==='share')shareFile();
 else if(a==='more'){flt.n+=200;$('#res').innerHTML=results()}else if(a==='fclear'){flt={q:'',group:'',cat:'*',from:'',to:'',n:100};render()}
 else if(a==='fx')xlsxOut('الحركات',[['التاريخ','المجموعة','البند','القيمة','الخزينة / مصدر الصرف','الشرح'],...filtered().map(e=>[e.date,G[e.group],e.type==='sale'?'مبيعات':e.cat,e.amount,e.type==='sale'?'الكاشير':srcName(e),[e.item,e.note].filter(Boolean).join(' — ')])]);
 else if(a==='stmtx')xlsxOut('كشف-حساب-'+S.names[stmtP].replace(/[\\/:*?"<>|]/g,'-'),[['الشهر','رصيد سابق','أرباح الشهر','المدفوع','المتبقي'],...stmt(stmtP,month).map(x=>[x.m,x.open,x.due,x.paid,x.bal])]);
 else if(a==='stmtpdf')goReport('stmt');else if(a==='partpdf')goReport('partners');else if(a==='parttreepdf')goReport('ptree');else if(a==='receipt'){receiptId=id;goReport('receipt')}
 else if(a==='paydel'){if(!confirm('حذف هذه الدفعة؟'))return;S.payments=S.payments.filter(p=>p.id!==id);save();rerender()}
 else if(a==='kind'){impKind=id;render()}
 else if(a==='dgtpl')xlsxOut('نموذج-مبيعات-الألعاب-اليومية',[['التاريخ','كود اللعبة','اسم اللعبة','عدد مبيعات اللعبة','القيمة'],...S.games.slice(0,3).map((g,i)=>[today(),S.codes[norm(g)]||101+i,g,0,0])]);
 else if(a==='xtpl')xlsxOut('نموذج-المصروفات',[['التاريخ','نوع بند المصاريف','القيمة','الشرح','المجموعة'],[today(),'خامات',1000,'مثال: شراء لبن ودقيق','المأكولات'],[today(),'صيانة',500,'مثال: صيانة القطار','الألعاب']]);
 else if(a==='dgno'){gimp=null;render()}else if(a==='xno'){ximp=null;render()}
 else if(a==='dgok'){if(gimp.bad.length&&!confirm('يوجد '+gimp.bad.length+' سطر لن يُستورد. متابعة؟'))return;const wasDemo=hasDemo();if(!askPurge())return;if(wasDemo)S.codes={};const keys=new Set(gimp.ok.map(x=>x.date+'|'+norm(x.name)));S.gameDaily=S.gameDaily.filter(x=>!keys.has(x.date+'|'+norm(x.name)));
  gimp.ok.forEach(({code,...x})=>{S.gameDaily.push({id:uid(),no:nextNo(),...x});if(code)S.codes[norm(x.name)]=code;if(!S.games.some(g=>norm(g)===norm(x.name)))S.games.push(x.name)});month=gimp.ok.map(x=>x.date).sort().at(-1).slice(0,7);const n=gimp.ok.length;gimp=null;save();tab='games';render();alert('تم استيراد '+n+' سجل')}
 else if(a==='xok'||a==='xall'){const add=ximp.ok.filter(e=>a==='xall'||!e.dup).map(({auto,dup,payAuto,...e})=>e);if(!add.length||ximp.bad.length&&!confirm('يوجد '+ximp.bad.length+' سطر لن يُستورد. متابعة؟')||!askPurge())return;add.forEach(e=>{if(e.no==null)e.no=nextNo()});S.entries.push(...add);add.forEach(e=>{if(!S.cats.includes(e.cat))S.cats.push(e.cat)});const ds=add.map(e=>e.date).sort();month=ds.at(-1).slice(0,7);xf={from:ds[0],to:ds.at(-1),group:'',cat:'*',paid:'*',q:'',n:150};eimpOpen=false;ximp=null;flt={q:'',group:'',cat:'*',from:'',to:'',n:100};save();tab=tab==='expenses'?'expenses':'entry';render();alert('تم استيراد '+add.length+' مصروف')}});
document.addEventListener('input',ev=>{const k=ev.target.dataset.f;if(!k)return;flt[k]=ev.target.value;flt.n=100;queue=[];$('#res').innerHTML=results()});
document.addEventListener('change',ev=>{const t=ev.target;
 if(t.id==='month'){flt.from=flt.to='';render()}
 if(t.id==='period'){period=t.value;render()}if(t.id==='stmtp'){stmtP=+t.value;rerender()}if(t.id==='range'){range=t.value;render()}
 if(t.id==='dgfile'&&t.files[0])readBook(t.files[0],r=>gimp=parseGames(r));
 if(t.id==='xdef'){xdef=t.value;if(ximp?.ok)ximp.ok.forEach(e=>{if(!e.auto)e.group=xdef});rerender()}
 if(t.id==='xfile'&&t.files[0])readBook(t.files[0],r=>ximp=parseExp(r));
 if(t.dataset.xg){const e=ximp.ok.find(x=>x.id===t.dataset.xg);e.group=t.value;e.auto=true}});

document.addEventListener('submit',ev=>{const id=ev.target.id;if(id!=='cf'&&id!=='ef'&&id!=='tf')return;const f=Object.fromEntries(new FormData(ev.target));
 if(id==='ef'){const name=f.name.trim();if(!name||/خزين|خزنه/.test(norm(name))||S.employees.some(e=>norm(e.name)===norm(name))){alert('اكتب اسماً غير مكرر');return}const e={id:uid(),name,treasury:f.treasury==='main'?'main':'cashier'};S.employees.push(e);esel=e.id}
 else if(id==='tf'){const T=r2(+f.amount);if(!(T>0))return;const toC=f.dir==='toCashier',avail=toC?balAt('main',f.date):dayFig(f.date).rest;if(T>avail+0.004){alert('المبلغ أكبر من المتاح في '+(toC?'الخزينة الرئيسية':'خزينة الكاشير')+' ('+fmt(avail)+')');return}const emp=S.employees.find(e=>(e.treasury||'cashier')==='cashier')?.id||'';if(!askPurgeKeep(emp))return;S.transfers.push({id:uid(),date:f.date,amount:T,emp,dir:toC?'toCashier':'toMain',note:f.note.trim()});cday=f.date;month=f.date.slice(0,7);cfrom=cto=''}
 else{const x={id:uid(),date:f.date,emp:f.emp,type:f.type,amount:r2(+f.amount),note:f.note.trim(),src:f.src==='main'?'main':'cashier'};if(!(x.amount>0)||!askPurgeKeep(x.emp))return;S.custody.push(x);esel=x.emp;cday=x.date;month=x.date.slice(0,7);cfrom=cto=''}
 save();rerender()});
function askPurgeKeep(emp){return S.employees.find(e=>e.id===emp)?.demo?true:askPurge()}
document.addEventListener('change',ev=>{const t=ev.target;
 if(t.id==='month'){cfrom=cto=cday='';cn=100;render()}
 if(['cfrom','cto','cday','ckind','esel'].includes(t.id)){if(t.id==='cfrom')cfrom=t.value;if(t.id==='cto')cto=t.value;if(t.id==='cday'){cday=t.value;if(cday){month=cday.slice(0,7);cfrom=cto=''}}if(t.id==='ckind')ckind=t.value;if(t.id==='esel')esel=t.value;cn=100;rerender()}
 if(t.id==='xpay'){xpay=t.value;if(ximp?.ok)ximp.ok.forEach(e=>{if(!e.payAuto)e.paidBy=xpay});rerender()}
 if(t.dataset.xp){const e=ximp.ok.find(x=>x.id===t.dataset.xp);e.paidBy=t.value;e.payAuto=true}});
document.addEventListener('click',ev=>{const b=ev.target.closest('[data-act]');if(!b)return;const a=b.dataset.act,safe=s=>s.replace(/[\\/:*?"<>|]/g,'-');
 if(a==='cmore'){cn+=200;rerender()}else if(a==='ledpdf')goReport('ledger');else if(a==='emppdf')goReport('emp');
 else if(a==='ledx'){const L=ledgerData();xlsxOut('حركة-الخزينة',[['التاريخ','البيان','مدين','دائن','الرصيد'],...(ckind?[]:[[L.f,'رصيد أول المدة','','',L.open]]),...L.rows.map(x=>[x.date,x.desc,x.dr,x.cr,x.bal])])}
 else if(a==='empx'){const D=empData();xlsxOut(safe('عهدة-'+D.e.name),[['التاريخ','البيان','مدين','دائن','رصيد العهدة'],[D.f,'رصيد أول المدة','','',D.open],...D.rows.map(x=>[x.date,x.desc,x.dr,x.cr,x.bal])])}
 else if(a==='trdel'){if(!confirm('حذف التحويل؟'))return;const t=S.transfers.find(x=>x.id===b.dataset.id);if(t&&t.cust)S.custody=S.custody.filter(x=>x.id!==t.cust);S.transfers=S.transfers.filter(x=>x.id!==b.dataset.id);save();rerender()}
 else if(a==='cusdel'){if(!confirm('حذف حركة العهدة؟'))return;S.custody=S.custody.filter(x=>x.id!==b.dataset.id);save();rerender()}
 else if(a==='empdel'){const e=curEmp();if(empTx(e.id).length||e.open){alert('لا يمكن حذف موظف له حركات أو رصيد عهدة.');return}if(!confirm('حذف الموظف '+e.name+'؟'))return;S.employees=S.employees.filter(x=>x.id!==e.id);esel='';xpay='';ximp=null;save();render()}});

/* الضغط على اللوجو يفتح الداشبورد (أو أول شاشة مسموحة) */
(()=>{const l=document.getElementById('logo');if(!l)return;l.addEventListener('click',()=>{const nb=document.querySelector('#nav [data-tab="dash"]')||document.querySelector('#nav [data-tab]');if(nb)nb.click();else{tab='dash';render()}scrollTo(0,0)})})();
