/* راصد المبسّط – إعداد وتطوير: عبدالمجيد السيد · 0561955430 */
"use strict";
/* ============ ثوابت ============ */
const DAYS=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس'];
const KEY='rased-lite-v1';
const DEF_TIMES=[['07:45','08:24'],['08:25','09:04'],['09:05','09:44'],['09:45','10:24'],['10:25','11:04'],['11:05','11:44'],['11:45','12:24']];
const ST={ok:'حاضر',late:'متأخر',bad:'غائب'};
const IC={
 teams:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10 5-3v10l-5-3"/></svg>',
 wa:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21l1.7-5A8.5 8.5 0 1 1 8 19.3z"/></svg>',
 dl:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11m-5-5 5 5 5-5M5 20h14"/></svg>',
 copy:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></svg>',
 up:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20V9m-5 5 5-5 5 5M5 4h14"/></svg>'
};

/* ============ أدوات ============ */
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const pd=s=>{const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c)};
const addD=(s,n)=>{const d=pd(s);d.setDate(d.getDate()+n);return ymd(d)};
const wd=s=>{const g=pd(s).getDay();return g<=4?g:-1};       // 0=الأحد .. 4=الخميس
const mins=t=>{const[h,m]=String(t).split(':').map(Number);return h*60+(m||0)};
const hm=()=>{const d=new Date();return `${pad(d.getHours())}:${pad(d.getMinutes())}`};
const fmtDate=s=>pd(s).toLocaleDateString('ar-SA-u-ca-gregory-nu-latn',{day:'numeric',month:'long',year:'numeric'});
const mk=(date,p,c)=>`${date}|${p}|${c}`;
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),2200)}
const store={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v);return true}catch(e){return false}},
  sget(k){try{return sessionStorage.getItem(k)}catch(e){return null}},sset(k,v){try{sessionStorage.setItem(k,v)}catch(e){}}};

function normPhone(p){let d=String(p||'').replace(/\D/g,'');if(!d)return'';if(d.startsWith('00'))d=d.slice(2);
  if(d.startsWith('05')&&d.length===10)d='966'+d.slice(1);else if(d.startsWith('5')&&d.length===9)d='966'+d;return d}
const isMobile=()=>{try{return matchMedia('(pointer:coarse)').matches||/Android|iPhone|iPad/i.test(navigator.userAgent)}catch(e){return false}};
function waUrl(phone,text){const p=normPhone(phone);const t=encodeURIComponent(text);
  return isMobile()?`https://wa.me/${p}?text=${t}`:`https://web.whatsapp.com/send?phone=${p}&text=${t}`}

async function copyText(t){try{await navigator.clipboard.writeText(t);toast('نُسخ النص');return true}catch(e){
  const ta=document.createElement('textarea');ta.value=t;ta.style.position='fixed';ta.style.opacity='0';document.body.append(ta);ta.select();
  let ok=false;try{ok=document.execCommand('copy')}catch(_){}ta.remove();toast(ok?'نُسخ النص':'تعذّر النسخ، انسخه يدويًا');return ok}}

let DL=null;
(async()=>{try{if(window.claude&&claude.use)DL=await claude.use('downloads')}catch(e){DL=null}})();
async function saveFile(name,data,mime){
  if(DL){try{await DL.save({filename:name,data});toast('تم حفظ الملف');return}catch(e){
    if(e&&e.code==='declined')return; if(e&&e.code==='rate_limited'){toast('انتظر قليلًا ثم أعد المحاولة');return}}}
  try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:mime}));a.download=name;document.body.append(a);a.click();
    setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500);toast('بدأ تنزيل '+name)}catch(e){toast('التنزيل غير متاح هنا، استخدم النسخ')}}

/* ============ مدرسة تجريبية ============ */
function demoState(){
  const classes=['الأول أ','الثاني أ','الثالث أ','الرابع أ','الخامس أ','السادس أ'];
  const T=[['سالم العتيبي'],['فهد القحطاني'],['ناصر الشمري'],['عمر الزهراني'],['يوسف الغامدي'],['بدر الحربي'],['سعود الدوسري'],['تركي العنزي'],['إبراهيم السبيعي']]
    .map((x,i)=>({t:x[0],ph:'05500000'+pad(i+1)}));
  const rows=[];
  for(let d=0;d<5;d++)for(let p=1;p<=7;p++)classes.forEach((c,ci)=>{const k=(ci+p+d)%9;const T0=T[k];
    rows.push({d,p,c,t:T0.t,ph:T0.ph,l:((d+p*2+ci)%11===0)?'':`https://teams.microsoft.com/l/meetup-join/demo-${d}${p}${ci}`})});
  // تاريخ مرجعي: اليوم إن كان يوم دوام وإلا آخر خميس
  let a=ymd(new Date());while(wd(a)<0)a=addD(a,-1);
  const start=addD(a,-wd(a)), marks={}, sent={};
  const nowP=curPeriod(DEF_TIMES).idx;
  for(let k=0;k<=wd(a);k++){const date=addD(start,k);const isA=date===ymd(new Date());
    const maxP=k<wd(a)?7:(isA?Math.max(1,nowP-1):5);
    for(let p=1;p<=maxP;p++)classes.forEach((c,ci)=>{const r=rows.find(x=>x.d===k&&x.p===p&&x.c===c);if(!r||!r.l)return;
      const h=(k*7+p*13+ci*31)%23;let st='ok';
      if(h===0||h===7||(r.t==='يوسف الغامدي'&&p%3===0))st='bad';else if(h===3||h===11||h===19)st='late';
      marks[mk(date,p,c)]={st,at:DEF_TIMES[p-1][0].replace(/:(\d\d)/,(m,x)=>':'+pad(+x+4))};
      if(st!=='ok')sent[mk(date,p,c)]=DEF_TIMES[p-1][0].replace(/:(\d\d)/,(m,x)=>':'+pad(+x+3));});}
  return{demo:true,settings:{school:'ابتدائية النموذج (مدرسة تجريبية)',mgr:'خالد المالكي',mgrPh:'0550000099',pin:'1234',fpin:'5678',times:DEF_TIMES.map(x=>x.slice())},rows,marks,sent};
}

/* ============ الحالة ============ */
function load(){try{const s=JSON.parse(store.get(KEY));if(s&&s.settings&&Array.isArray(s.rows))return s}catch(e){}return null}
let S=load()||demoState();
S.auto=Object.assign({on:false,sound:true,skip:[],sk:[]},S.auto||{});
const LOWN=5;   // أقل من 5 مشاركين = حضور طلاب ضعيف
/* ---- جسر إضافة «راصد الآلي» (يعمل فقط داخل الإضافة) ---- */
const EXT=!!(window.chrome&&chrome.runtime&&chrome.runtime.id&&chrome.storage&&chrome.storage.local);
let AUTO={_date:null},PRE={},HB=null,TEST=null,UPD=null,WALOG={},WATEST=null,lastCfg='';
S.auto.wa=Object.assign({remind:false,report:false,max:40},S.auto.wa||{});
if(EXT)chrome.storage.local.get('upd').then(o=>{UPD=o.upd||null;if(UPD)render()});
/* ---- سحب الجدول من منصة مدرستي (عبر الإضافة) ---- */
let MP=null;
function mpullSetupHTML(){if(isFol())return'';
  if(!EXT)return `<div class="card small muted" style="margin-top:4px">🔄 <b>سحب الجدول تلقائيًا من مدرستي:</b> متاح عند فتح راصد من إضافة «راصد الآلي»؛ تقرأ جدول كل فصل ومعلميه وأنت مسجّل الدخول في مدرستي.</div>`;
  return `<div class="card" style="display:grid;gap:8px;margin-top:4px"><b>🔄 سحب الجدول من منصة مدرستي</b>
   <p class="small muted" style="margin:0">يفتح مدرستي (سجّل الدخول واختر المدرسة)، ثم اضغط «فحص عينة» للتأكد من الأسماء، ثم «سحب جدول كل الفصول». يُقرأ الجدول فقط ولا يُغيَّر شيء في مدرستي.</p>
   <div class="bar-row" style="margin:0"><button class="btn primary" id="mpGo" type="button">سحب الجدول من مدرستي</button>${S.mpullAt?`<span class="small muted">آخر سحب: ${esc(new Date(S.mpullAt).toLocaleString('ar-SA-u-ca-gregory-nu-latn',{weekday:'long',hour:'2-digit',minute:'2-digit'}))}</span>`:''}</div>
   <label style="display:flex;gap:8px;align-items:center" class="small"><input type="checkbox" id="mpWeek" ${S.auto.mweekly?'checked':''}> تحديث أسبوعي صباح كل أحد (إذا كانت مدرستي مفتوحة)، مع إشعار بالتغييرات قبل تطبيقها</label>
   <label style="display:flex;gap:8px;align-items:center" class="small"><input type="checkbox" id="mdAuto" ${S.auto.mday?'checked':''}> سحب حصص اليوم تلقائيًا كل 10 دقائق خلال الدوام وقبل كل حصة بخمس دقائق (المتزامنة وروابطها، وغير المتزامنة، وما لم يُحضَّر)، مع تنبيه عند تغيّر نوع حصة أو رابطها، وعند انتهاء جلسة مدرستي. يحتاج حساب قائد أو وكيل، وتفتح الإضافة مدرستي في تبويب مثبّت.</label></div>`}
function mpDiff(rows){const key=r=>r.d+'|'+r.p+'|'+r.c;const A={},B={};S.rows.forEach(r=>A[key(r)]=r);rows.forEach(r=>B[key(r)]=r);const out=[];
  const nm=x=>normAr(x).replace(/\s/g,'');
  for(const k in B){const a=A[k],b=B[k];if(!a)out.push({k,b,kind:'add'});else if(nm(a.t)!==nm(b.t))out.push({k,a,b,kind:'chg'})}
  for(const k in A)if(!B[k])out.push({k,a:A[k],kind:'del'});return out}
function onMpull(v){if(!v||!Array.isArray(v.rows)||!v.rows.length||isFol())return;if((S.mpullAt||0)>=v.at)return;
  if(!v.auto){if(v.school&&(S.demo||/تجريبية|اسم مدرستك/.test(S.settings.school)))S.settings.school=v.school;S.mpullAt=v.at;MP=null;applyTimes(v.times);
    applyRows({rows:v.rows.map(r=>Object.assign({},r)),bad:v.skipped||0});return}
  const df=mpDiff(v.rows);if(!df.length){S.mpullAt=v.at;save();return}MP=Object.assign({},v,{diff:df});render()}
function mpBar(){if(MPH&&!isFol())return `<div class="alertbar" style="background:var(--accent-soft);color:var(--ink)">📱 وصلت ${MPH.list.length} رقم جوال من مدرستي. <button class="btn primary" data-mp="phones">مطابقة واعتماد</button></div>`;if(!MP||isFol())return'';return `<div class="alertbar" style="background:var(--accent-soft);color:var(--ink)">🔄 تغيّر الجدول في مدرستي: ${MP.diff.length} تغيير.
  <div class="bar-row" style="margin-top:8px"><button class="btn primary" data-mp="show">عرض وتطبيق</button><button class="btn" data-mp="skip">تجاهل</button></div></div>`}
function mpSheet(){const D=MP.diff;const lab={add:'حصة جديدة',chg:'تغيّر المعلم',del:'حُذفت'};
  const d=document.createElement('div');d.className='sheet';d.innerHTML=`<div><h2 style="font-size:18px">تغييرات الجدول من مدرستي</h2>
   <div class="tbl"><table><thead><tr><th>التغيير</th><th>اليوم</th><th>الحصة</th><th>الفصل</th><th>قبل</th><th>بعد</th></tr></thead><tbody>${D.slice(0,200).map(x=>{const r=x.b||x.a;
    return `<tr><td>${lab[x.kind]}</td><td>${DAYS[r.d]}</td><td class="num">${r.p}</td><td>${esc(r.c)}</td><td>${esc(x.a?x.a.t:'—')}</td><td>${esc(x.b?x.b.t:'—')}</td></tr>`}).join('')}</tbody></table></div>
   <div class="bar-row"><button class="btn primary" data-mp="apply">تطبيق التغييرات</button><button class="btn" data-mp="close">إغلاق</button></div></div>`;document.body.append(d)}
document.addEventListener('click',e=>{const b=e.target.closest('[data-mp]');if(!b)return;const k=b.dataset.mp;
  if(k==='show')mpSheet();
  if(k==='phones')mphOpen();
  if(k==='close'){const s=document.querySelector('.sheet');if(s)s.remove()}
  if(k==='skip'){S.mpullAt=MP.at;MP=null;save();render()}
  if(k==='apply'){const s=document.querySelector('.sheet');if(s)s.remove();const v=MP;MP=null;S.mpullAt=v.at;applyTimes(v.times);applyRows({rows:v.rows.map(r=>Object.assign({},r)),bad:0})}});
let MPH=null;
function onMphones(v){if(!v||!Array.isArray(v.list)||!v.list.length||isFol())return;if((S.mphAt||0)>=v.at)return;MPH=v;
  if(!document.querySelector('.sheet')&&!needLock())mphOpen()}
function mphOpen(){if(!MPH)return;const v=MPH;MPH=null;S.mphAt=v.at;
  const T=teachersList(),items=v.list.map(x=>({name:x.name,ph:cleanPh(x.ph)})).filter(x=>x.ph);const rest=[];let n=0;
  items.forEach(x=>{const m=matchTeacher(x.name,T);if(m){if(phoneOf(m)!==x.ph){setPhone(m,x.ph);n++}}else rest.push(x)});
  save();render();const miss=phStats().miss.length;
  toast(`اعتُمد ${n} رقم تلقائيًا`+(miss?` · ينقص ${miss}`:' · اكتملت الجوالات'));
  if(rest.length){const useful=rest.filter(x=>!T.some(t=>phoneOf(t)===x.ph));if(useful.length&&miss)phPreview(useful,'لم تتطابق تلقائيًا')}}
/* يُؤجَّل حتى يكتمل تعريف today والدوال أسفل الملف؛ التنفيذ المباشر كان يوقف صفحة الإضافة كلها */
if(EXT)setTimeout(()=>{chrome.storage.local.get(['mpull','mphones','mday:'+today()]).then(o=>{onMpull(o.mpull);onMphones(o.mphones);onMday(o['mday:'+today()])});chrome.storage.onChanged.addListener((ch,a)=>{if(a!=='local')return;if(ch.mpull)onMpull(ch.mpull.newValue);if(ch.mphones)onMphones(ch.mphones.newValue);for(const k in ch)if(k.startsWith('mday:'))onMday(ch[k].newValue)})},0);
/* ---- حصص اليوم من مدرستي (متابعة تحضير الحصص) ---- */
const KLD={sync:['ok','متزامنة'],async:['','غير متزامنة · لا تحتاج رصد'],unprep:['late','لم تُحضَّر في مدرستي']};
function dayOf_(date){return (S.mday||{})[date]||null}
function dayX(date,r){const D=dayOf_(date);return D&&D.m?D.m[r.p+'|'+r.c]||null:null}
function isNA(date,r){const x=dayX(date,r);return !!(x&&x.k==='async')}
function effLink(date,r){const x=dayX(date,r);if(x&&x.k==='sync'&&x.u)return x.u;if(x&&x.k==='async')return'';return r.l}
function applyTimes(t){if(!t||typeof t!=='object')return;let n=0;const ok=v=>/^\d{2}:\d{2}$/.test(v||'');
  Object.keys(t).forEach(k=>{const p=+k,v=t[k];if(!(p>=1&&p<=S.settings.times.length)||!Array.isArray(v)||!ok(v[0]))return;const e=ok(v[1])?v[1]:S.settings.times[p-1][1];
    if(S.settings.times[p-1][0]!==v[0]||S.settings.times[p-1][1]!==e){S.settings.times[p-1]=[v[0],e];n++}});if(n)toast(`حُدّثت أوقات ${n} حصة من مدرستي`)}
function onMday(v){if(!v||!v.date||!Array.isArray(v.lessons))return;S.mday=S.mday||{};const cur=S.mday[v.date];if(cur&&cur.at>=v.at)return;
  const m={};v.lessons.forEach(x=>{if(x.rk)m[x.rk]={k:x.k,u:x.u||'',ti:x.title||''}});
  S.mday[v.date]={at:v.at,sum:v.sum||{sync:0,async:0,unprep:0,total:0},m,un:v.lessons.filter(x=>x.k==='unprep').map(x=>({p:x.p,c:x.c,t:x.t,rk:x.rk||''})),nm:v.unmatched||0};
  Object.keys(S.mday).sort().slice(0,-10).forEach(k=>delete S.mday[k]);
  let n=0;const d=wd(v.date);if(!isFol())v.lessons.forEach(x=>{if(x.k!=='sync'||!x.u||!x.rk)return;const r=S.rows.find(z=>z.d===d&&z.p+'|'+z.c===x.rk);if(r&&!r.l){r.l=x.u;n++}});
  save();render();if(n)toast(`أُضيف ${n} رابط Teams من مدرستي`)}
function mdayHTML(){if(isFol())return'';const D=dayOf_(V.date),live=EXT&&V.date===today();
  if(!D)return live?`<div class="autobar">📅 حصص اليوم من مدرستي لم تُسحب بعد<button class="btn" id="mdNow" type="button">سحب الآن</button></div>`:'';
  const s=D.sum,at=new Date(D.at);
  return `<div class="autobar">📅 مدرستي (${pad(at.getHours())}:${pad(at.getMinutes())}): متزامنة <b>${s.sync}</b> · غير متزامنة <b>${s.async}</b> · ${s.unprep?`<b style="color:var(--late)">لم تُحضَّر ${s.unprep}</b>`:'<b style="color:var(--ok)">كل الحصص محضّرة</b>'}${D.nm?` · <span class="muted">${D.nm} لا تقابل الجدول</span>`:''}${live?'<button class="btn" id="mdNow" type="button">تحديث</button>':''}${D.un.length?'<button class="btn wa" id="prepB" type="button">تذكير بالتحضير</button>':''}</div>`}
function prepGroups(date){const D=dayOf_(date);if(!D)return[];const d=wd(date),by={};
  D.un.forEach(x=>{const r=S.rows.find(z=>z.d===d&&z.p+'|'+z.c===x.rk);const t=r?r.t:x.t;(by[t]=by[t]||{t,L:[]}).L.push({p:x.p,c:r?r.c:x.c})});
  return Object.values(by).map(o=>{o.L.sort((a,b)=>a.p-b.p);o.per=o.L.map(x=>x.p).join('، ');o.cls=[...new Set(o.L.map(x=>x.c))].join('، ');o.tm=(S.settings.times[o.L[0].p-1]||[''])[0];
    o.ph=cleanPh(phoneOf(o.t));o.text=fillTpl(tplOf('prep'),{name:o.t,period:o.per,class:o.cls,time:o.tm,link:'',school:S.settings.school});return o})}
function prepSheet(){const G=prepGroups(V.date);if(!G.length){toast('لا حصص غير محضّرة');return}const d=document.createElement('div');d.className='sheet';
  d.innerHTML=`<div><h2 style="font-size:18px">تذكير بتحضير الحصص في مدرستي</h2><p class="small muted">حصص اليوم التي لم تُحضَّر حتى آخر سحب. رسالة واحدة لكل معلم.</p>
   <div style="display:grid;gap:8px">${G.map((o,i)=>`<div class="bulk-row"><div><b>الأستاذ/ ${esc(o.t)}</b> <span class="small muted">· الحصة ${esc(o.per)} · ${esc(o.cls)}</span></div>
    ${o.ph?(apiOn()?`<button class="btn wa" data-prepapi="${i}" type="button">${IC.wa} إرسال</button>`:`<a class="btn wa" href="${esc(waUrl(o.ph,o.text))}" target="_blank" rel="noopener">${IC.wa} إرسال</a>`):'<span class="pill">لا جوال</span>'}</div>`).join('')}</div>
   <div class="bar-row"><button class="btn" data-x type="button">إغلاق</button></div></div>`;
  d.querySelector('[data-x]').onclick=()=>d.remove();
  d.querySelectorAll('[data-prepapi]').forEach(b=>b.onclick=async()=>{const o=G[+b.dataset.prepapi];b.disabled=true;
    try{const j=await apiSend('prep',o.ph,{name:o.t,period:o.per,class:o.cls,time:o.tm,school:S.settings.school},o.text,'prep|'+o.t+'|'+V.date);b.textContent=j.dup?'أُرسلت سابقًا':'✓ أُرسلت'}catch(e){b.disabled=false;toast(String(e.message||e))}});
  document.body.append(d)}
document.addEventListener('click',e=>{const b=e.target.closest('#mdNow,#prepB');if(!b)return;
  if(b.id==='prepB'){prepSheet();return}
  b.disabled=true;b.textContent='⏳ جارٍ السحب…';chrome.runtime.sendMessage({cmd:'mdNow'},r=>{if(chrome.runtime.lastError)r=null;
    if(r&&r.ok)toast(`سُحبت حصص اليوم: ${r.sum.total} حصة`);else{toast((r&&r.err)||'تعذّر السحب. افتح مدرستي وسجّل الدخول بحساب القائد أو الوكيل');b.disabled=false;b.textContent='سحب الآن'}})});
function updBar(){if(!EXT||!UPD)return'';return `<div class="alertbar" style="background:var(--accent-soft);color:var(--ink)">🔔 تحديث جديد لإضافة راصد ${esc(UPD.version)} (لديك ${esc(UPD.current)})${UPD.notes?': '+esc(UPD.notes):''}
  <div class="bar-row" style="margin-top:8px">${UPD.zip?`<a class="btn primary" href="${esc(UPD.zip)}" target="_blank" rel="noopener">${IC.dl} تنزيل التحديث</a>`:''}<span class="small" style="font-weight:500">فك الضغط داخل مجلد الإضافة نفسه (استبدال الملفات)، ثم اضغط ↻ على الإضافة في صفحة الإضافات. بياناتك لا تتأثر.</span></div></div>`}
const PLANS={free:'المجانية',trial:'التجربة (14 يومًا)',basic:'الأساسية',pro:'الاحترافية'};
function curPlan(){if(!S.sync)return'free';const p=S.sync.plan||'trial',u=S.sync.until||'';if(u&&u<today())return'free';return p}
const proOK=()=>['pro','trial'].includes(curPlan());
const daysLeft=()=>{const u=S.sync&&S.sync.until;if(!u)return null;return Math.round((pd(u)-pd(today()))/864e5)};
function pushCfg(){if(!EXT)return;const c={rows:S.rows,times:S.settings.times,school:S.settings.school,mgr:S.settings.mgr,mgrPh:S.settings.mgrPh,
  fols:(S.settings.fols||[]).map(f=>({name:f.name,ph:f.ph||'',periods:f.periods||[]})),api:S.sync?{code:S.sync.code,key:S.sync.key}:null,tpl:Object.assign({},TPLD,S.settings.tpl||{}),watchT:weekRepeat(),auto:Object.assign({},S.auto,{on:!!(S.auto.on&&proOK()),mday:!!(S.auto.mday&&proOK()),wa:proOK()?S.auto.wa:{remind:false,report:false,esc:false,pre:false,prep:false,max:0}})};const j=JSON.stringify(c);if(j===lastCfg)return;lastCfg=j;chrome.storage.local.set({cfg:c})}
function weekRepeat(){try{let a=today();const st=addD(a,-Math.max(0,wd(a)));const cnt={};for(let i=0;i<5;i++){const ds=addD(st,i);if(ds>a)break;
  for(const k in S.marks){if(!k.startsWith(ds+'|'))continue;const m=S.marks[k];if(m.st==='late'||m.st==='bad'){const t=teacherOf(k,m);if(t)cnt[t]=(cnt[t]||0)+1}}}
  return Object.keys(cnt).filter(t=>cnt[t]>=2)}catch(e){return[]}}
function save(){store.set(KEY,JSON.stringify(S));pushCfg();if(EXT&&!isFolSafe()&&wd(today())>=0){try{const R=dayReport(today());chrome.storage.local.set({['dayrep:'+today()]:R.text,['dayrepv:'+today()]:{school:S.settings.school,date:today(),ok:R.t.ok,late:R.t.late,bad:R.t.bad,pct:R.pct},['mornrep:'+today()]:mornText(today()),['weekrep:'+today()]:weekRepText(today())})}catch(e){}}}
function isFolSafe(){try{return store.sget('rl-role')==='fol'}catch(e){return false}}
/* ---- الأدوار: المدير والمتابع ---- */
const role=()=>store.sget('rl-role')||'';
function needLock(){return !!(S.settings.pin||S.settings.fpin||(S.sync&&S.sync.key))&&!role()}
const isFol=()=>role()==='fol';
S.settings.fols=Array.isArray(S.settings.fols)?S.settings.fols:[];
const fname=()=>store.get('rl-fname')||'';
const byName=()=>isFol()?(fname()||(S.sync&&S.sync.name)||'المتابع'):'المدير';
const myFol=()=>isFol()?S.settings.fols.find(f=>f.name===fname()):null;
const myPeriods=()=>{const f=myFol();return f&&f.periods&&f.periods.length?f.periods:[]};
const needName=()=>isFol()&&S.settings.fols.length>0&&!myFol();
function pickNameView(){return `<div class="lock"><h1 style="font-size:22px">من أنت؟</h1><p class="muted small" style="margin:0">اختر اسمك ليظهر بجانب رصدك وتظهر حصصك المسندة.</p>
  <div class="picklist">${S.settings.fols.map((f,i)=>`<button class="btn" data-fi="${i}">${esc(f.name)}${f.periods&&f.periods.length?` <span class="small muted">· الحصص ${f.periods.join('، ')}</span>`:''}</button>`).join('')}</div>
  <button class="btn" id="pickOut" style="justify-self:center">خروج</button></div>`}
function bindPick(){document.querySelectorAll('[data-fi]').forEach(b=>b.onclick=()=>{const f=S.settings.fols[+b.dataset.fi];store.set('rl-fname',f.name);V.p=null;render()});
  $('#pickOut').onclick=()=>{store.sset('rl-role','');render()}}
function defaultP(){const c=curPeriod(S.settings.times).idx;const mine=myPeriods();if(!mine.length)return c;return mine.find(p=>p>=c)||mine[0]}
function roleBar(){if(!(S.settings.pin||S.settings.fpin||S.sync)||!role())return'';
  return `<div style="display:flex;gap:6px;align-items:center"><span class="pill">${isFol()?'👤 '+esc(byName()):'المدير'}</span><button class="btn ghost" id="logout">خروج</button></div>`}
/* ---- المزامنة بين الأجهزة (Supabase) ---- */
const SB_URL='https://knrpjgppxdhkdyxcwroe.supabase.co',SB_KEY='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtucnBqZ3BweGRoa2R5eGN3cm9lIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTE5OTk4MzMsImV4cCI6MjEwNzU3NTgzM30.T_M5u9G1Ix9nMGCt2Ysm1bmiDzpBppOPsHdJTYVH6Qc';
const ERRS={plan:'لا يوجد اشتراك ساري لهذه المدرسة. فعّل الاشتراك من «الإعداد ← الاشتراك»',license:'كود التفعيل غير صحيح',used:'كود التفعيل مستخدم من قبل',mgr_only:'التفعيل من حساب المدير فقط',bad:'رمز الدخول غير صحيح',none:'رمز المدرسة غير موجود',locked:'محاولات خاطئة كثيرة، حاول بعد ساعة',too_many:'تغييرات كثيرة دفعة واحدة',too_big:'الجدول كبير جدًا'};
const fmtCode=c=>c?c.slice(0,4)+'-'+c.slice(4):'';
async function rpc(fn,args){let r;try{r=await fetch(`${SB_URL}/rest/v1/rpc/${fn}`,{method:'POST',headers:{apikey:SB_KEY,Authorization:'Bearer '+SB_KEY,'Content-Type':'application/json'},body:JSON.stringify(args)})}
  catch(e){throw new Error('تعذّر الاتصال بالإنترنت. المزامنة تعمل من موقع راصد أو من الإضافة.')}
  const j=await r.json().catch(()=>null);if(!r.ok)throw new Error((j&&j.message)||('خطأ '+r.status));if(j&&j.err)throw new Error(ERRS[j.err]||j.err);return j}
S.pend=S.pend||{};
let SYNC_ST={at:'',err:''},syncBusy=false;
const cfgObj=()=>({school:S.settings.school,mgr:S.settings.mgr,mgrPh:S.settings.mgrPh,times:S.settings.times,fols:S.settings.fols||[],tpl:S.settings.tpl||{}});
const cfgSig=()=>JSON.stringify([cfgObj(),S.rows,S.settings.fpin||'']);
function markSync(k){if(!S.sync)return;S.pend[k]=1;clearTimeout(markSync.t);markSync.t=setTimeout(syncNow,800)}
function applyServerCfg(r){if(!r.cfg)return;const c=r.cfg;S.settings.school=c.school||r.name||S.settings.school;S.settings.mgr=c.mgr||'';S.settings.mgrPh=c.mgrPh||'';S.settings.fols=Array.isArray(c.fols)?c.fols:[];if(c.tpl)S.settings.tpl=c.tpl;
  if(Array.isArray(c.times)&&c.times.length===7)S.settings.times=c.times;if(Array.isArray(r.rows))S.rows=r.rows;S.demo=false}
function applyServerMarks(list){let ch=false;(list||[]).forEach(m=>{if(S.pend[m.k])return;
  if(m.st)S.marks[m.k]={st:m.st,at:m.at,t:m.t,by:m.by,src:m.src};else delete S.marks[m.k];
  if(m.sent)S.sent[m.k]=m.sent;else delete S.sent[m.k];ch=true});return ch}
function syncStHTML(){if(!S.sync)return'';const n=Object.keys(S.pend).length;
  return SYNC_ST.err?`<span style="color:var(--bad)">❌ ${esc(SYNC_ST.err)}</span>`:(SYNC_ST.at?`✅ آخر مزامنة ${SYNC_ST.at}`:'⏳ جارٍ الاتصال…')+(n?` · بانتظار الإرسال: ${n}`:'')}
async function syncNow(){if(!S.sync||syncBusy||needLock())return;syncBusy=true;let ch=false;try{
  const keys=Object.keys(S.pend);
  if(keys.length){const marks=keys.map(k=>{const m=S.marks[k]||{};return{k,st:m.st||null,at:m.at||null,t:m.t||null,by:m.by||null,src:m.src||null,sent:S.sent[k]||null}});
    await rpc('lite_push',{p_code:S.sync.code,p_key:S.sync.key,p_marks:marks});keys.forEach(k=>delete S.pend[k])}
  if(S.sync.role==='mgr'){const sg=cfgSig();const nk=S.settings.pin&&S.settings.pin!==S.sync.key?S.settings.pin:null;
    if(sg!==S.sync.cfgSig||nk){await rpc('lite_set_cfg',{p_code:S.sync.code,p_key:S.sync.key,p_name:S.settings.school,p_cfg:cfgObj(),p_rows:S.rows,p_fol_key:S.settings.fpin||'',p_new_key:nk});
      S.sync.cfgSig=sg;if(nk)S.sync.key=nk}}
  const r=await rpc('lite_pull',{p_code:S.sync.code,p_key:S.sync.key,p_since:S.sync.since||null});
  if(r.cfg&&(S.sync.role==='fol'||cfgSig()===S.sync.cfgSig)){applyServerCfg(r);if(S.sync.role==='mgr')S.sync.cfgSig=cfgSig();ch=true}
  if(S.sync.since)notifyMarks(r.marks);
  if(applyServerMarks(r.marks))ch=true;
  if(r.plan){S.sync.plan=r.plan;S.sync.until=r.plan_until||''}
  S.sync.since=r.now;SYNC_ST={at:hm(),err:''};store.set(KEY,JSON.stringify(S));
}catch(e){SYNC_ST.err=String(e.message||e);if(SYNC_ST.err===ERRS.plan&&S.sync){S.sync.plan='free';store.set(KEY,JSON.stringify(S))}}finally{syncBusy=false;const el=$('#syncSt');if(el)el.innerHTML=syncStHTML();
  if(ch&&V.tab!=='setup'&&!document.querySelector('.lb,.sheet'))render()}}
setInterval(syncNow,10000);
async function enableSync(){if(!S.settings.pin){toast('ضع رمز دخول المدير أولًا');return}
  const b=$('#syncOn');if(b)b.disabled=true;
  try{const code=await rpc('lite_create',{p_name:S.settings.school,p_mgr_key:S.settings.pin,p_fol_key:S.settings.fpin||null,p_cfg:cfgObj(),p_rows:S.rows});
    S.sync={code,key:S.settings.pin,role:'mgr',name:'المدير',since:null,cfgSig:cfgSig(),plan:'trial',until:addD(today(),14)};S.pend={};
    Object.keys(S.marks).concat(Object.keys(S.sent)).forEach(k=>S.pend[k]=1);save();render();toast('فُعّلت المزامنة');syncNow()}
  catch(e){toast(String(e.message||e));if(b)b.disabled=false}}
async function joinSchool(code,key,name){code=code.toUpperCase().replace(/[^A-Z0-9]/g,'');if(code.length!==8)throw new Error('رمز المدرسة 8 أحرف، مثل ABCD-2345');if(!key)throw new Error('اكتب رمز الدخول');
  const r=await rpc('lite_pull',{p_code:code,p_key:key,p_since:null});
  S={demo:false,settings:{school:'',mgr:'',mgrPh:'',pin:r.role==='mgr'?key:'',fpin:'',times:DEF_TIMES.map(x=>x.slice())},rows:[],marks:{},sent:{},auto:{on:false,sound:true,skip:[],sk:[]},pend:{},
    sync:{code,key,role:r.role,name:name||(r.role==='mgr'?'المدير':'المتابع'),since:r.now,cfgSig:'',plan:r.plan||'free',until:r.plan_until||''}};
  applyServerCfg(r);applyServerMarks(r.marks);S.sync.cfgSig=cfgSig();if(name)store.set('rl-fname',name);save();store.sset('rl-role',r.role);V.date=null;V.p=null;V.tab='now';
  SYNC_ST={at:hm(),err:''};render();toast(r.role==='mgr'?'انضممت بصلاحية المدير':'انضممت متابعًا')}
function planSetupHTML(){const p=curPlan(),dl=daysLeft();
  const contact=waUrl('0561955430',`السلام عليكم، أرغب في الاشتراك في راصد المبسّط\nالمدرسة: ${S.settings.school}${S.sync?`\nرمز المدرسة: ${fmtCode(S.sync.code)}`:''}`);
  return `<div class="section"><h3>٦. الاشتراك</h3><div class="card" style="display:grid;gap:12px">
   <div>الباقة الحالية: <b>${PLANS[p]}</b>${S.sync&&p!=='free'&&dl!=null?` <span class="pill ${dl<=7?'late':'ok'}">${dl>=0?`متبقٍ ${dl} يوم`:'منتهية'}</span>`:''}</div>
   <div class="tbl"><table><thead><tr><th>الباقة</th><th>السعر (لكل فصل دراسي)</th><th>تشمل</th></tr></thead><tbody>
    <tr><td>المجانية</td><td class="num">0</td><td class="small">جهاز واحد: الرصد والتذكير اليدوي والتقارير</td></tr>
    <tr><td>الأساسية</td><td class="num">${price('basic')} ${esc(price('currency')||'ر.س')}</td><td class="small">+ متابعون على أجهزتهم ومزامنة لحظية${S.sync&&!isFol()?`<br><button class="btn" data-order="basic" type="button" style="margin-top:4px">اطلب الآن</button>`:''}</td></tr>
    <tr><td>الاحترافية</td><td class="num">${price('pro')} ${esc(price('currency')||'ر.س')}</td><td class="small">+ الفحص الآلي ولقطات الشاشة والإرسال من الخادم ودعم واتساب${S.sync&&!isFol()?`<br><button class="btn primary" data-order="pro" type="button" style="margin-top:4px">اطلب الآن</button>`:''}</td></tr>
   </tbody></table></div>
   <p class="small muted" style="margin:0">خصم ${price('multi_discount')}% لـ ${price('multi_min')} مدارس فأكثر. تفعيل المزامنة يمنح تجربة مجانية للباقة الاحترافية ${price('trial_days')} يومًا.${S.sync?' عند «اطلب الآن» تُفعَّل الباقة تلقائيًا بعد تأكيد الدفع دون كود.':''}</p>
   <div class="bar-row" style="margin:0"><a class="btn wa" href="${esc(contact)}" target="_blank" rel="noopener">${IC.wa} استفسار</a></div>
   <label class="f" style="max-width:320px">كود التفعيل<input id="licIn" dir="ltr" autocomplete="off" placeholder="RSD-XXXX-XXXX"></label>
   <div class="bar-row" style="margin:0"><button class="btn primary" id="licB" type="button">تفعيل</button><span class="small" id="licOut"></span></div></div></div>`}
async function activateLicense(){const v=$('#licIn').value.trim().toUpperCase();if(!v){toast('اكتب كود التفعيل');return}
  const out=$('#licOut'),b=$('#licB');b.disabled=true;out.textContent='⏳ جارٍ التفعيل…';
  try{if(!S.sync){if(!S.settings.pin){throw new Error('ضع رمز دخول المدير في «بيانات المدرسة» واحفظ أولًا')}await enableSync();if(!S.sync)throw new Error('تعذّر تفعيل المزامنة')}
    const r=await rpc('lite_activate',{p_code:S.sync.code,p_key:S.sync.key,p_license:v});S.sync.plan=r.plan;S.sync.until=r.plan_until;save();render();toast(`فُعّلت الباقة ${PLANS[r.plan]} حتى ${r.plan_until}`)}
  catch(e){out.innerHTML=`<span style="color:var(--bad)">${esc(String(e.message||e))}</span>`;b.disabled=false}}
function planBar(){if(isFol()||!S.sync)return'';const p=curPlan(),dl=daysLeft();
  if(p==='free')return `<div class="alertbar">⚠️ انتهى اشتراك المزامنة لهذه المدرسة، فتوقفت مزامنة المتابعين. <a href="#setup">فعّل الاشتراك</a></div>`;
  if(dl!=null&&dl<=7)return `<div class="demo-bar"><span>⏳ ${p==='trial'?'التجربة المجانية':'الاشتراك'} ينتهي بعد ${dl} يوم.</span><a class="btn" href="#setup">الاشتراك</a></div>`;return''}
function syncSetupHTML(){
  if(!S.sync)return `<div class="section"><h3>٥. المزامنة بين الأجهزة</h3><div class="card" style="display:grid;gap:10px">
   <p class="small muted" style="margin:0">تجعل رصد المتابعين على أجهزتهم يظهر عند المدير خلال ثوانٍ، ويصلهم الجدول وتعديلاته تلقائيًا. تحتاج اتصالًا بالإنترنت، والبيانات محمية برمز المدرسة والرموز السرية.</p>
   ${S.settings.pin?'':'<p class="small" style="color:var(--bad);margin:0">ضع «رمز دخول المدير» في بيانات المدرسة واحفظ أولًا.</p>'}
   <div><button class="btn primary" id="syncOn" ${S.settings.pin?'':'disabled'}>تفعيل المزامنة</button></div></div></div>`;
  return `<div class="section"><h3>٥. المزامنة بين الأجهزة</h3><div class="card" style="display:grid;gap:10px">
   <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">رمز المدرسة: <b class="num" style="font-size:22px;letter-spacing:.08em" dir="ltr">${fmtCode(S.sync.code)}</b><button class="btn" id="cpCode">${IC.copy} نسخ</button></div>
   <ol class="steps small"><li>في جهاز المتابع: افتح راصد ← «الانضمام لمدرسة من جهاز آخر».</li><li>يكتب رمز المدرسة، ورمز المتابع${S.settings.fpin?'':' (حدّده أولًا في «بيانات المدرسة»)'}، واسمه.</li><li>يظهر رصده هنا مع اسمه، ويصله الجدول وكل تعديل عليه تلقائيًا.</li></ol>
   <div class="small" id="syncSt">${syncStHTML()}</div>
   <div class="bar-row" style="margin:0"><button class="btn" id="syncNowB">مزامنة الآن</button><button class="btn danger" id="syncOff">إيقاف المزامنة في هذا الجهاز</button></div></div></div>`}
function teacherOf(k,m){if(m&&m.t)return m.t;const[d,p,c]=k.split('|');const r=S.rows.find(x=>x.d===wd(d)&&x.p===+p&&x.c===c);return r?r.t:''}
function mergeAuto(){let ch=false;for(const[k,r]of Object.entries(AUTO)){if(k[0]==='_'||!r||!r.final||r.st==='unk'||r.st==='na')continue;const m=S.marks[k];
  if((!m||m.src==='auto')&&(!m||m.st!==r.st)){S.marks[k]={st:r.st,at:r.at,src:'auto',t:r.t||teacherOf(k),by:'🤖 آلي'};markSync(k);ch=true}}if(ch)store.set(KEY,JSON.stringify(S))}
function ensureAuto(){if(!EXT||AUTO._date===V.date)return;const d=V.date;AUTO={_date:d};PRE={};
  chrome.storage.local.get(['res:'+d,'pre:'+d,'hb','test:last','walog:'+d,'watest']).then(o=>{if(V.date!==d)return;AUTO=Object.assign({_date:d},o['res:'+d]||{});PRE=o['pre:'+d]||{};HB=o.hb||null;TEST=o['test:last']||null;WALOG=o['walog:'+d]||{};WATEST=o.watest||null;mergeWA();mergeAuto();render()})}
function beep(){try{const A=new(window.AudioContext||window.webkitAudioContext)();[880,660,880].forEach((f,i)=>{const o=A.createOscillator(),g=A.createGain();o.frequency.value=f;o.connect(g);g.connect(A.destination);
  const t=A.currentTime+i*.28;g.gain.setValueAtTime(.18,t);g.gain.exponentialRampToValueAtTime(.001,t+.25);o.start(t);o.stop(t+.26)})}catch(e){}}
if(EXT)chrome.storage.onChanged.addListener((ch,a)=>{if(a!=='local')return;let re=false;
  const tk='res:'+today();
  if(ch[tk]&&S.auto.sound){const nv=ch[tk].newValue||{},ov=ch[tk].oldValue||{};for(const k in nv){const n=nv[k],o=ov[k];if(!n||!n.checks)continue;
    if((o&&o.checks?o.checks.length:0)<n.checks.length&&!n.checks[n.checks.length-1].present){beep();break}}}
  const k='res:'+V.date;if(ch[k]){AUTO=Object.assign({_date:V.date},ch[k].newValue||{});mergeAuto();re=true}
  if(ch['pre:'+V.date]){PRE=ch['pre:'+V.date].newValue||{};re=true}
  if(ch.hb){HB=ch.hb.newValue;re=true}
  if(ch['walog:'+V.date]){WALOG=ch['walog:'+V.date].newValue||{};mergeWA();re=true}
  if(ch.watest){WATEST=ch.watest.newValue;const o=$('#waTestOut');if(o)o.innerHTML=waTestHTML()}
  if(ch.upd){UPD=ch.upd.newValue||null;re=true}
  if(ch['test:last']){TEST=ch['test:last'].newValue;const o=$('#testOut');if(o)o.innerHTML=testHTML()}
  if(re&&V.tab!=='setup'&&!document.querySelector('.lb,.sheet'))render()});
async function showImg(id){if(!EXT){toast('اللقطات متاحة داخل الإضافة');return}const o=await chrome.storage.local.get('img:'+id);const src=o['img:'+id];if(!src){toast('اللقطة غير موجودة');return}
  const d=document.createElement('div');d.className='lb';d.innerHTML=`<img alt="لقطة الفحص" src="${src}"><button class="btn">إغلاق</button>`;d.onclick=()=>d.remove();document.body.append(d)}
function linkText(r,kind){return `الأستاذ/ ${r.t}\nالسلام عليكم ورحمة الله وبركاته\n`+(kind==='bad'?`رابط حصتك (${r.p}) للصف ${r.c} لا يفتح اجتماعًا في Teams.`:`حصتك (${r.p}) للصف ${r.c} ليس لها رابط اجتماع في الجدول.`)+
  `\nنأمل إنشاء الاجتماع وإرسال الرابط قبل موعد الحصة ${S.settings.times[r.p-1][0]}.\nشاكرين تعاونكم\n${S.settings.school}`}
function isLow(a){if(!a||!a.final||!(a.st==='ok'||a.st==='late'))return false;const l=a.checks[a.checks.length-1];return l&&l.att!=null&&l.att<LOWN}
function noteHTML(k,m,sent,r){const a=AUTO[k],pr=PRE[k];const P=[];
  if(m)P.push(`<span>${m.src==='auto'?'🤖 ':''}رُصد «${ST[m.st]}» ${m.at}${m.by&&m.src!=='auto'?' · '+esc(m.by):''}</span>`);
  if(a&&a.checks&&a.checks.length){const last=a.checks[a.checks.length-1];
    if(!a.final)P.push(`<span style="color:var(--late)">🤖 الفحص ${last.n} (${last.at}): ${esc(a.why||'غير موجود')}${a.next?` · الفحص التالي ${a.next}`:''}</span>`);
    else if(a.st==='unk')P.push(`<span style="color:var(--bad)">🤖 تعذّر التحقق: ${esc(a.why||'')}</span>`);
    else if(a.st==='bad'&&a.why)P.push(`<span>🤖 ${esc(a.why)}</span>`);
    if(last.att!=null)P.push(`<span>👥 ${last.att} مشارك</span>`);
    if(isLow(a))P.push(`<span class="pill late">👥 حضور طلاب ضعيف</span>`);
    const sh=a.checks.filter(c=>c.img);if(sh.length)P.push(`<span>${sh.map(c=>`<button class="shot" data-img="${esc(c.img)}">📷 ${c.n}</button>`).join(' ')}</span>`)}
  if(r&&r.l&&pr&&pr.bad)P.push(`<span style="color:var(--bad)">⚠️ الرابط لا يعمل (فُحص ${pr.at})</span>`);
  if(r&&(!r.l||(pr&&pr.bad))){if(normPhone(r.ph))P.push(`<a class="shot" href="${esc(waUrl(r.ph,linkText(r,r.l?'bad':'none')))}" target="_blank" rel="noopener">📩 طلب رابط</a>`);
    if(!isFol())P.push(`<button class="shot" data-edit="${esc(k)}">✎ ${r.l?'تعديل الرابط':'إضافة رابط'}</button>`)}
  if(sent)P.push(`<span class="sent">✓ أُرسل التذكير ${sent}</span>`);
  return P.length?`<div class="note num">${P.join('')}</div>`:''}
function mergeWA(){let ch=false;for(const v of Object.values(WALOG||{})){if(v&&v.ok&&v.k&&!S.sent[v.k]){S.sent[v.k]=v.at+'🤖';markSync(v.k);ch=true}}if(ch)store.set(KEY,JSON.stringify(S))}
function waTestHTML(){return WATEST?(WATEST.ok?`✅ أُرسلت رسالة الاختبار لجوال المدير ${WATEST.at}`:`<span style="color:var(--bad)">❌ ${esc(WATEST.err||'تعذّر الإرسال')} (${WATEST.at})</span>`):''}
function hotWA(k,m,sent){if(sent)return false;if(m&&m.st!=='ok')return true;const a=AUTO[k];return !!(a&&!a.final)}
function missedPeriods(){if(!EXT||!S.auto.on||V.date!==today())return[];const d=wd(V.date);if(d<0)return[];const now=mins(hm());const sk=new Set(S.auto.sk||[]);const out=[];
  for(let p=1;p<=7;p++){if(sk.has(d+'-'+p))continue;const L=S.rows.filter(r=>r.d===d&&r.p===p&&r.l);if(!L.length)continue;
    if(now<mins(S.settings.times[p-1][0])+9)continue;if(!L.some(r=>AUTO[mk(V.date,p,r.c)]))out.push(p)}return out}
function autoBarHTML(){if(!EXT)return'';const miss=missedPeriods();
  return (miss.length?`<div class="alertbar">⚠️ لم تُفحص آليًا في موعدها: ${miss.map(p=>'الحصة '+p).join('، ')}. تأكد أن الجهاز يعمل وأن Teams مسجّل الدخول، ثم اضغط «افحص هذه الحصة الآن».</div>`:'')+
  `<div class="autobar">🤖 الفحص الآلي: ${S.auto.on?'<b style="color:var(--ok)">مفعّل</b>':'<b>متوقف</b> – فعّله من «الإعداد والجدول»'}${(()=>{const v=Object.values(WALOG||{});const ok=v.filter(x=>x.ok).length,bad=v.filter(x=>!x.ok).length;return ok||bad?` · 📤 أُرسل آليًا ${ok}${bad?` <span style="color:var(--bad)">· تعذّر ${bad}</span>`:''}`:''})()}${HB?` · آخر فحص ${HB.at}${HB.err?` <span style="color:var(--bad)">(${esc(HB.err)})</span>`:''}`:''}<button class="btn" id="runNow">افحص هذه الحصة الآن</button></div>`}
function testHTML(){if(!TEST)return'<p class="small muted" style="margin:0">لم يُجرَ اختبار بعد.</p>';
  return `<div class="small"><b>${TEST.done?(TEST.ok?'✅ نجح الاختبار':'❌ لم ينجح الاختبار'):'⏳ جارٍ الاختبار…'}</b> <span class="muted num">${esc(TEST.at||'')}</span></div>
  <ol class="steps small">${(TEST.steps||[]).map(x=>`<li>${x.ok===false?'❌':x.ok?'✅':'•'} ${esc(x.m)} <span class="muted num">${esc(x.at)}</span></li>`).join('')}</ol>
  ${TEST.shot?`<img src="${TEST.shot}" alt="لقطة الاختبار" style="border-radius:8px;border:1px solid var(--line);max-width:min(100%,460px)">`:''}`}
function autoSetupHTML(){
  if(EXT&&!proOK())return `<div class="section"><h3>٤. الفحص الآلي</h3><div class="card" style="display:grid;gap:8px"><b>🔒 متاح في الباقة الاحترافية</b>
   <p class="small muted" style="margin:0">الفحص الآلي ولقطات الشاشة والإرسال الآلي عبر واتساب ضمن الباقة الاحترافية. فعّل المزامنة لتحصل على تجربة مجانية 14 يومًا، أو فعّل اشتراكك من قسم «الاشتراك».</p></div></div>`;
  if(!EXT)return `<div class="section"><h3>٤. الفحص الآلي</h3><div class="card small muted">الدخول الآلي على الحصص ولقطات الشاشة يعملان عند فتح راصد من إضافة «راصد الآلي» على Chrome أو Edge، في جهاز مسجّل في Teams بالحساب المدعو لاجتماعات المعلمين.</div></div>`;
  return `<div class="section"><h3>٤. الفحص الآلي</h3><div class="card" style="display:grid;gap:10px">
   <label style="display:flex;gap:8px;align-items:center;font-weight:600"><input type="checkbox" id="autoOn" ${S.auto.on?'checked':''}> تشغيل الفحص الآلي في أوقات الحصص</label>
   <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="autoSound" ${S.auto.sound?'checked':''}> صوت تنبيه عند عدم وجود معلم (والصفحة مفتوحة)</label>
   <p class="small muted" style="margin:0">قبل كل حصة بعشر دقائق تُفحص روابطها. بعد بدايتها بـ3 دقائق يُفحص كل اجتماع، ثم بعد 7 ثم 18 لمن لم يُوجد. لا يُسجَّل «غائب» إلا بعد الفحص الأخير، ومن يدخل بعد الأول يُسجَّل «متأخر». لكل فحص لقطة شاشة كاملة مختومة بالوقت للتوثيق، تُحفظ ملفًا في مجلد «التنزيلات/راصد/التاريخ/الحصة» على هذا الجهاز.</p>
   <p class="small muted" style="margin:0">يبقى الجهاز مستيقظًا تلقائيًا من قبل الحصة الأولى إلى بعد الأخيرة. وإن فاتت حصة (الجهاز نائم أو المتصفح مغلق) يظهر تنبيه ويبدأ فحص تعويضي ما دامت الحصة قائمة. لا تغلق نافذة الفحص ولا تصغّرها.</p>
   <label class="f" style="max-width:340px">حصص لا تُفحص<input id="autoSkip" value="${esc((S.auto.skip||[]).join('، '))}" placeholder="مثال: خميس 7، أحد 1"></label>
   <div style="display:grid;gap:8px;background:var(--surface);border-radius:12px;padding:12px"><b>📤 الإرسال الآلي عبر واتساب ويب</b>
    <p class="small muted" style="margin:0">ترسل الإضافة الرسائل من رقم واتساب المسجّل في واتساب ويب على هذا المتصفح (يُفضّل رقم المدرسة). افتح web.whatsapp.com مرة وسجّل الدخول بمسح الرمز.</p>
    <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="waRemind" ${S.auto.wa.remind?'checked':''}> تذكير المعلم تلقائيًا إذا لم يُوجد في الفحص الأول (مرة واحدة لكل حصة)</label>
    <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="waEsc" ${S.auto.wa.esc?'checked':''}> إن بقي غير موجود في الفحص الثاني: تنبيه المتابع المسند للحصة (أو المدير) بدل تكرار التذكير للمعلم</label>
    <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="waPre" ${S.auto.wa.pre?'checked':''}> تذكير قبل الحصة بخمس دقائق لمن تأخّر أو غاب مرتين فأكثر هذا الأسبوع فقط</label>
    <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="waPrep" ${S.auto.wa.prep?'checked':''}> تذكير المعلم بتحضير حصته في مدرستي قبل موعدها بساعة تقريبًا (مرة واحدة يوميًا، يحتاج سحب حصص اليوم)</label>
    <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="waMorn" ${S.auto.wa.morn?'checked':''}> تقرير الصباح للمدير قبل الحصة الأولى بنصف ساعة (الحصص بلا رابط والمعلمون بلا جوال)</label>
    <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="waWeek" ${S.auto.wa.week?'checked':''}> التقرير الأسبوعي مع المؤشرات للمدير كل خميس بعد آخر حصة</label>
    <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="waReport" ${S.auto.wa.report?'checked':''}> إرسال تقرير اليوم للمدير بعد آخر حصة بـ20 دقيقة</label>
    <label class="f" style="max-width:220px">الحد الأعلى للرسائل يوميًا<input id="waMax" type="number" min="1" max="200" value="${S.auto.wa.max||40}"></label>
    <p class="small" style="margin:0;color:var(--late)">تنبيه: الإرسال الآلي الكثيف قد يعرّض الرقم لتقييد من واتساب، فأبقِ الحد منخفضًا.</p>
    <div class="bar-row" style="margin:0"><button class="btn" id="waTest" type="button">إرسال رسالة اختبار للمدير</button><span class="small" id="waTestOut">${waTestHTML()}</span></div></div>
   <div><button class="btn primary" id="saveAuto">حفظ</button></div></div>
   <div class="card" style="display:grid;gap:10px;margin-top:10px"><b>اختبار الإعداد</b>
   <p class="small muted" style="margin:0">يفتح اجتماعًا واحدًا الآن ويعرض نتيجة كل خطوة ولقطة الشاشة. اتركه فارغًا لاختبار أول رابط في الجدول. نفّذه في أول يوم على أي جهاز جديد.</p>
   <div class="grid2"><label class="f">رابط اجتماع<input id="testLink" dir="ltr" placeholder="https://teams.microsoft.com/..."></label><label class="f">اسم المعلم المنظِّم<input id="testT"></label></div>
   <div><button class="btn" id="runTest">ابدأ الاختبار</button></div><div id="testOut">${testHTML()}</div></div></div>`}
function editLink(k){const[d,p,c]=k.split('|');const D=wd(d);const r=S.rows.find(x=>x.d===D&&x.p===+p&&x.c===c);if(!r)return;
  const el=document.createElement('div');el.className='sheet';el.innerHTML=`<div role="dialog" aria-label="رابط الحصة"><h2 style="font-size:18px">رابط الحصة ${p} – ${esc(c)} (كل ${DAYS[D]})</h2>
   <p class="small muted" style="margin:0">الأستاذ/ ${esc(r.t)}. الصق رابط اجتماع Teams الجديد.</p>
   <label class="f">الرابط<input id="elink" dir="ltr" value="${esc(r.l)}" placeholder="https://teams.microsoft.com/..."></label>
   <p id="eerr" class="small" style="color:var(--bad);margin:0"></p>
   <div class="bar-row" style="margin:0"><button class="btn primary" id="esave">حفظ</button><button class="btn" data-x>إلغاء</button></div></div>`;
  el.addEventListener('click',e=>{if(e.target===el||e.target.closest('[data-x]'))el.remove()});document.body.append(el);const inp=el.querySelector('#elink');inp.focus();
  el.querySelector('#esave').onclick=()=>{const v=inp.value.trim();if(v&&!/^https?:\/\//i.test(v)){el.querySelector('#eerr').textContent='الرابط يجب أن يبدأ بـ https://';return}
    r.l=v;delete PRE[k];save();el.remove();render();toast('حُفظ الرابط')}}
async function openTeacher(name,range){range=range||'month';const ref=V.date;let from='';
  if(range==='week'){let d=ref;while(wd(d)<0)d=addD(d,-1);from=addD(d,-wd(d))}else if(range==='month')from=ref.slice(0,8)+'01';
  const L=[];for(const[k,m]of Object.entries(S.marks)){const[d,p,c]=k.split('|');if(range!=='all'&&(d<from||d>ref))continue;if(teacherOf(k,m)!==name)continue;L.push({k,d,p:+p,c,m})}
  L.sort((a,b)=>a.d===b.d?a.p-b.p:(a.d<b.d?1:-1));
  let res={};if(EXT&&L.length)res=await chrome.storage.local.get([...new Set(L.map(x=>'res:'+x.d))]);
  const T={ok:0,late:0,bad:0};L.forEach(x=>T[x.m.st]++);const n=L.length,pct=n?Math.round((T.ok+T.late)/n*100):0;
  const row=x=>{const a=(res['res:'+x.d]||{})[x.k];const sh=(a&&a.checks||[]).filter(c=>c.img);
    return `<tr><td>${DAYS[wd(x.d)]||''} ${x.d.slice(8)}/${x.d.slice(5,7)}</td><td class="c">${x.p}</td><td>${esc(x.c)}</td><td><span class="pill ${x.m.st}">${ST[x.m.st]}</span></td><td class="c">${esc(x.m.at||'')}</td><td>${sh.map(c=>`<button class="shot" data-img="${esc(c.img)}">📷 ${c.n}</button>`).join(' ')||'—'}</td></tr>`};
  document.querySelectorAll('.sheet').forEach(x=>x.remove());
  const el=document.createElement('div');el.className='sheet';el.innerHTML=`<div role="dialog" aria-label="سجل المعلم">
   <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><h2 style="font-size:19px">سجل الأستاذ/ ${esc(name)}</h2><button class="btn" data-x>إغلاق</button></div>
   <div class="tabs" style="margin:0">${[['week','هذا الأسبوع'],['month','هذا الشهر'],['all','الكل']].map(([v,t])=>`<a href="#" data-range="${v}" ${v===range?'aria-current="page"':''}>${t}</a>`).join('')}</div>
   <div class="stats num"><div class="stat"><b>${pct}%</b><span>نسبة الحضور (${n} حصة)</span></div><div class="stat ok"><b>${T.ok}</b><span>حاضر</span></div><div class="stat late"><b>${T.late}</b><span>متأخر</span></div><div class="stat bad"><b>${T.bad}</b><span>غائب</span></div></div>
   ${teacherExtraHTML(name)}
   ${!isFol()?`<div class="bar-row" style="margin:0"><button class="btn wa" data-tmsg="thanks" data-name="${esc(name)}">${IC.wa} رسالة شكر</button><button class="btn" data-tmsg="nudge" data-name="${esc(name)}">${IC.wa} تنبيه ودّي</button></div>`:''}
   ${n?`<div class="tbl"><table class="num"><thead><tr><th>اليوم</th><th>الحصة</th><th>الصف</th><th>الحالة</th><th>الوقت</th><th>اللقطات</th></tr></thead><tbody>${L.map(row).join('')}</tbody></table></div>`:'<div class="empty" style="margin:0">لا رصد في هذه المدة.</div>'}</div>`;
  el.addEventListener('click',e=>{if(e.target===el||e.target.closest('[data-x]')){el.remove();return}
    const rg=e.target.closest('[data-range]');if(rg){e.preventDefault();openTeacher(name,rg.dataset.range);return}
    const im=e.target.closest('[data-img]');if(im)showImg(im.dataset.img)});
  document.body.append(el)}
document.addEventListener('click',e=>{if(isFol())return;const t=e.target.closest('[data-teacher]');if(t){openTeacher(t.dataset.teacher);return}const ed=e.target.closest('[data-edit]');if(ed)editLink(ed.dataset.edit)});
const V={tab:'now',date:null,p:null};

function curPeriod(times){const n=new Date(),m=n.getHours()*60+n.getMinutes();
  for(let i=0;i<times.length;i++){if(m>=mins(times[i][0])&&m<=mins(times[i][1]))return{idx:i+1,state:'live'}}
  for(let i=0;i<times.length;i++){if(mins(times[i][0])>m)return{idx:i+1,state:'next'}}
  return{idx:times.length,state:'done'}}
function defaultDate(){let a=ymd(new Date());while(wd(a)<0)a=addD(a,-1);return a}
const today=()=>ymd(new Date());

function rowsFor(date,p){const d=wd(date);return S.rows.filter(r=>r.d===d&&r.p===p).sort((a,b)=>a.c.localeCompare(b.c,'ar'))}
function tally(list,date){const o={ok:0,late:0,bad:0,un:0,nl:0,na:0,total:list.length};
  list.forEach(r=>{const m=S.marks[mk(date,r.p,r.c)];const x=dayX(date,r);if(!m&&x&&x.k==='async'){o.na++;o.total--;return}if(!effLink(date,r)){o.nl++}if(m)o[m.st]++;else o.un++});return o}

/* ============ نصوص الرسائل ============ */
/* ---- الإرسال عبر واتساب الرسمي (API) من الخادم ---- */
const FN_URL=SB_URL+'/functions/v1/rased-send';
const apiOn=()=>!!(S.auto.wa&&S.auto.wa.via==='api'&&S.sync&&proOK());
const SEND_ERR={plan:'الإرسال من الخادم ضمن الباقة الاحترافية',phone:'رقم الجوال غير صحيح',quota:'بلغت المدرسة الحد اليومي للرسائل',not_configured:'لم يُضبط مزوّد إرسال للمدرسة (الإعداد ← طريقة إرسال الرسائل)',send:'تعذّر الإرسال',bad:'رمز الدخول غير صحيح',none:'رمز المدرسة غير موجود'};
async function apiSend(kind,to,vars,text,dkey){if(!S.sync)throw new Error('فعّل المزامنة أولًا');let r;
  try{r=await fetch(FN_URL,{method:'POST',headers:{apikey:SB_KEY,Authorization:'Bearer '+SB_KEY,'Content-Type':'application/json'},body:JSON.stringify({code:S.sync.code,key:S.sync.key,kind,to,vars,text,dkey})})}catch(e){throw new Error('تعذّر الاتصال بخدمة الإرسال')}
  const j=await r.json().catch(()=>({}));if(!r.ok||j.err)throw new Error((SEND_ERR[j.err]||j.err||('خطأ '+r.status))+(j.detail?` (${j.detail})`:''));return j}
const remVars=(r)=>({name:r.t,period:String(r.p),class:r.c,time:S.settings.times[r.p-1][0],school:S.settings.school});
async function apiRemind(k,btn){const[d,p,c]=k.split('|');const r=S.rows.find(x=>x.d===wd(d)&&x.p===+p&&x.c===c);if(!r)return;
  if(btn)btn.disabled=true;try{const j=await apiSend('rem',r.ph,remVars(r),remindText(r,d),'rem|'+k);S.sent[k]=hm()+(j.channel==='sms'?'✉️':'📨');markSync(k);save();toast(j.dup?'أُرسل سابقًا':'أُرسل التذكير'+(j.channel==='sms'?' برسالة نصية':''));return true}
  catch(e){toast(String(e.message||e));if(btn)btn.disabled=false;return false}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-api]');if(!b)return;e.preventDefault();apiRemind(b.dataset.api,b).then(ok=>{if(ok&&!document.querySelector('.sheet'))render()})});
let SENDCFG=null,SENDCFG_LOAD=false;
function loadSendCfg(){if(SENDCFG_LOAD||!S.sync||S.sync.role!=='mgr')return;SENDCFG_LOAD=true;rpc('lite_send_cfg_get',{p_code:S.sync.code,p_key:S.sync.key}).then(r=>{SENDCFG=r;if(V.tab==='setup')render()}).catch(()=>{SENDCFG={err:1}})}
function sendSetupHTML(){if(isFol())return'';const via=(S.auto.wa&&S.auto.wa.via)||'web';const can=!!(S.sync&&proOK());
  if(via==='api'&&can)loadSendCfg();const W=(SENDCFG&&SENDCFG.wa)||{},M=(SENDCFG&&SENDCFG.sms)||{};
  const opt=(v,t,cur)=>`<option value="${v}" ${cur===v?'selected':''}>${t}</option>`;
  const inp=(id,ph,val,ltr=true)=>`<input id="${id}" ${ltr?'dir="ltr"':''} placeholder="${ph}" value="${esc(val||'')}" autocomplete="off" style="background:var(--bg);border:1px solid var(--line);border-radius:8px;padding:7px 10px;min-width:0;width:100%">`;
  return `<div class="section"><h3>٧. طريقة إرسال الرسائل</h3><div class="card" style="display:grid;gap:12px">
   <label style="display:flex;gap:8px;align-items:flex-start"><input type="radio" name="via" value="web" ${via!=='api'?'checked':''}><span><b>واتساب من الجهاز</b> <span class="pill ok">مجاني</span><br><span class="small muted">زر «تذكير» يفتح واتساب برسالة جاهزة، والإرسال الآلي عبر واتساب ويب في إضافة راصد (يبقى الجهاز مفتوحًا أثناء الدوام).</span></span></label>
   <label style="display:flex;gap:8px;align-items:flex-start"><input type="radio" name="via" value="api" ${via==='api'?'checked':''} ${can?'':'disabled'}><span><b>الإرسال من الخادم</b><br><span class="small muted">ضغطة واحدة دون فتح واتساب، ولا يحتاج جهازًا مفتوحًا للإرسال الآلي. تربط المدرسة مزوّدها مرة واحدة: واتساب برمز QR، و/أو رسائل نصية سعودية احتياطية.</span>${can?'':`<br><span class="small" style="color:var(--late)">يتطلب تفعيل المزامنة والباقة الاحترافية.</span>`}</span></label>
   ${via==='api'&&can?`<div style="display:grid;gap:12px;background:var(--surface);border-radius:12px;padding:12px">
    <div style="display:grid;gap:8px"><b>واتساب برقم المدرسة (بوابة QR)</b>
     <p class="small muted" style="margin:0">الواتس المباشر: انسخ «مفتاح API» من صفحة «توثيق API» والصقه هنا. UltraMsg أو Green-API: امسح رمز QR من واتساب رقم المدرسة ثم انسخ Instance و Token. خدمات غير رسمية: أبقِ الرسائل معتدلة.</p>
     <select id="waProv" style="max-width:240px;background:var(--bg);border:1px solid var(--line);border-radius:8px;padding:7px">${opt('','بدون',W.provider||'')}${opt('smartwhats','الواتس المباشر (smart-whats)',W.provider)}${opt('corbit','كوربت Corbit',W.provider)}${opt('ultramsg','UltraMsg',W.provider)}${opt('greenapi','Green-API',W.provider)}</select>
     <div class="grid2"><span id="waInstW" ${['smartwhats','corbit'].includes(W.provider)?'hidden':''}>${inp('waInst','Instance ID',W.instance)}</span>${inp('waTok',W.provider==='smartwhats'?'مفتاح API (wsk_...)':'Token',W.token)}</div>
     <div id="waUrlW" ${W.provider==='greenapi'?'':'hidden'}>${inp('waUrl','apiUrl (من لوحة Green-API، اختياري)',W.url)}</div></div>
    <div style="display:grid;gap:8px"><b>رسائل نصية (SMS) سعودية</b>
     <p class="small muted" style="margin:0">تُستخدم إن لم يُضبط واتساب أو فشل الإرسال إليه. يلزم اسم مرسل معتمد من المزوّد.</p>
     <select id="smsProv" style="max-width:240px;background:var(--bg);border:1px solid var(--line);border-radius:8px;padding:7px">${opt('','بدون',M.provider||'')}${opt('corbit','كوربت Corbit',M.provider)}${opt('taqnyat','تقنيات Taqnyat',M.provider)}${opt('msegat','مسجات Msegat',M.provider)}${opt('unifonic','يونيفونك Unifonic',M.provider)}</select>
     <div class="grid2">${inp('smsTok',M.provider==='unifonic'?'AppSid':M.provider==='msegat'?'API Key':'Bearer Token',M.token)}${inp('smsSender','اسم المرسل المعتمد',M.sender)}</div>
     <div id="smsUserW" ${M.provider==='msegat'?'':'hidden'}>${inp('smsUser','اسم المستخدم في مسجات',M.user)}</div></div>
    <p class="small muted" style="margin:0">🔒 الرموز تُحفظ على الخادم ولا تُعرض بعد الحفظ (تظهر مخفية ••••).</p>
    <div class="bar-row" style="margin:0"><button class="btn" id="apiTest" type="button">رسالة اختبار لجوال المدير</button><span class="small" id="apiOut"></span></div></div>`:''}
   <div class="bar-row" style="margin:0"><button class="btn primary" id="viaSave" type="button">حفظ</button><button class="btn" data-archive type="button">📜 أرشيف الإرسال</button></div></div></div>`}
function bindSend(){
  const wp=$('#waProv');if(wp)wp.onchange=()=>{$('#waUrlW').hidden=wp.value!=='greenapi';$('#waInstW').hidden=['smartwhats','corbit'].includes(wp.value);$('#waTok').placeholder=wp.value==='smartwhats'?'مفتاح API (wsk_...)':wp.value==='corbit'?'مفتاح API (Bearer)':'Token'};
  const sp=$('#smsProv');if(sp)sp.onchange=()=>{$('#smsUserW').hidden=sp.value!=='msegat';$('#smsTok').placeholder=sp.value==='unifonic'?'AppSid':sp.value==='msegat'?'API Key':'Bearer Token'};
  document.querySelectorAll('input[name=via]').forEach(r=>r.onchange=()=>{S.auto.wa=Object.assign({},S.auto.wa,{via:r.value});save();render()});
  const vs=$('#viaSave');if(vs)vs.onclick=async()=>{const v=(document.querySelector('input[name=via]:checked')||{}).value||'web';S.auto.wa=Object.assign({},S.auto.wa,{via:v});save();
    if(v==='api'&&$('#waProv')){const val=id=>($('#'+id)||{}).value||'';const wa={provider:val('waProv'),instance:val('waInst'),token:val('waTok'),url:val('waUrl')};const sms={provider:val('smsProv'),token:val('smsTok'),sender:val('smsSender'),user:val('smsUser')};
      if(!wa.provider&&!sms.provider){toast('اختر مزوّد واتساب أو رسائل نصية');return}
      vs.disabled=true;try{SENDCFG=await rpc('lite_send_cfg_set',{p_code:S.sync.code,p_key:S.sync.key,p_wa:wa,p_sms:sms});toast('حُفظت إعدادات الإرسال')}catch(e){toast(String(e.message||e))}vs.disabled=false}
    else toast(v==='api'?'سيُرسل من الخادم':'سيُرسل من واتساب الجهاز');render()};
  const t=$('#apiTest');if(t)t.onclick=async()=>{const o=$('#apiOut');if(!S.settings.mgrPh){o.textContent='أضف جوال المدير في بيانات المدرسة';return}t.disabled=true;o.textContent='⏳ …';
    try{const j=await apiSend('test',S.settings.mgrPh,{school:S.settings.school},'✅ اختبار الإرسال من راصد\n'+S.settings.school,'');o.innerHTML=`<span style="color:var(--ok)">✅ أُرسلت (${j.channel==='sms'?'رسالة نصية':'واتساب'})</span>`;
      const st=await rpc('lite_send_stats',{p_code:S.sync.code,p_key:S.sync.key}).catch(()=>null);if(st)o.innerHTML+=` · اليوم ${st.today} · هذا الشهر ${st.month}`}
    catch(e){o.innerHTML=`<span style="color:var(--bad)">${esc(e.message)}</span>`}t.disabled=false}}
function remindText(r,date){return fillTpl(tplOf('rem'),{name:r.t,period:r.p,class:r.c,time:S.settings.times[r.p-1][0],link:r.l||'',school:S.settings.school})}

function dayReport(date){const d=wd(date);const all=S.rows.filter(r=>r.d===d);const t=tally(all,date);
  const marked=t.ok+t.late+t.bad;const pct=marked?Math.round((t.ok+t.late)/marked*100):0;
  const lines=[`📋 تقرير حضور المعلمين – ${S.settings.school}`,`${DAYS[d]} ${fmtDate(date)}`,'',
    `✅ حاضر: ${t.ok} · ⏱ متأخر: ${t.late} · ❌ غائب: ${t.bad}`,`نسبة الحضور: ${pct}% من ${marked} حصة مرصودة`+(t.un?` · لم يُرصد: ${t.un}`:'')];
  const bad=all.filter(r=>S.marks[mk(date,r.p,r.c)]?.st==='bad').sort((a,b)=>a.p-b.p);
  const late=all.filter(r=>S.marks[mk(date,r.p,r.c)]?.st==='late').sort((a,b)=>a.p-b.p);
  if(bad.length){lines.push('','❌ الغياب:');bad.forEach(r=>lines.push(`• الأستاذ/ ${r.t} – الحصة ${r.p} – ${r.c}`))}
  if(late.length){lines.push('','⏱ التأخر:');late.forEach(r=>lines.push(`• الأستاذ/ ${r.t} – الحصة ${r.p} – ${r.c}`))}
  if(typeof AUTO!=='undefined'&&AUTO._date===date){const low=all.filter(r=>isLow(AUTO[mk(date,r.p,r.c)])).sort((a,b)=>a.p-b.p);
    if(low.length){lines.push('','👥 حضور طلاب ضعيف (أقل من '+LOWN+'):');low.forEach(r=>lines.push(`• الأستاذ/ ${r.t} – الحصة ${r.p} – ${r.c}`))}}
  const rem=all.filter(r=>S.sent[mk(date,r.p,r.c)]);if(rem.length){const ok=rem.filter(r=>['ok','late'].includes(S.marks[mk(date,r.p,r.c)]?.st)),no=rem.filter(r=>S.marks[mk(date,r.p,r.c)]?.st==='bad');
    lines.push('',`📩 التذكيرات: ${rem.length} · استجاب ${ok.length}`+(no.length?` · لم يستجب ${no.length}`:''));no.sort((a,b)=>a.p-b.p).forEach(r=>lines.push(`• لم يستجب: الأستاذ/ ${r.t} – الحصة ${r.p} – ${r.c}`))}
  if(!bad.length&&!late.length&&marked)lines.push('','حضور كامل في كل الحصص المرصودة.');
  return{t,pct,marked,bad,late,text:lines.join('\n')}}

function rangeData(days,kind){const per={};const T={ok:0,late:0,bad:0,un:0};const byDay=[];
  days.forEach(ds=>{const k=wd(ds);if(k<0)return;const all=S.rows.filter(r=>r.d===k);const t=tally(all,ds);byDay.push({ds,k,t});['ok','late','bad'].forEach(x=>T[x]+=t[x]);
    all.forEach(r=>{const m=S.marks[mk(ds,r.p,r.c)];if(!m)return;const name=m.t||r.t;const o=per[name]||(per[name]={t:name,ok:0,late:0,bad:0,list:[]});o[m.st]++;
      if(m.st==='bad')o.list.push(kind==='month'?`${+ds.slice(8)}/${+ds.slice(5,7)} ح${r.p}`:`${DAYS[k]} ح${r.p}`)})});
  const teachers=Object.values(per).map(o=>({...o,n:o.ok+o.late+o.bad,pct:Math.round((o.ok+o.late)/Math.max(1,o.ok+o.late+o.bad)*100)}))
    .sort((a,b)=>b.bad-a.bad||b.late-a.late||a.t.localeCompare(b.t,'ar'));
  const marked=T.ok+T.late+T.bad,pct=marked?Math.round((T.ok+T.late)/marked*100):0;
  const rep=teachers.filter(o=>o.bad>=(kind==='month'?3:2));
  const from=days[0],to=days[days.length-1];
  const title=kind==='month'?'التقرير الشهري':'التقرير الأسبوعي';
  const span=kind==='month'?`شهر ${pd(from).toLocaleDateString('ar-SA-u-ca-gregory-nu-latn',{month:'long',year:'numeric'})}`:`من ${fmtDate(from)} إلى ${fmtDate(to)}`;
  const lines=[`📊 ${title} – ${S.settings.school}`,span,'',`✅ نسبة حضور المعلمين: ${pct}% (${T.ok+T.late} من ${marked} حصة)`,`❌ غياب: ${T.bad} · ⏱ تأخر: ${T.late}`];
  if(rep.length){lines.push('','🔁 تكرر غيابهم:');rep.forEach(o=>lines.push(`• الأستاذ/ ${o.t}: ${o.bad===2?'حصتان':o.bad+' حصص'}`))}
  return{kind,title,span,days,from,to,byDay,teachers,T,pct,marked,rep,text:lines.join('\n')}}
function weekData(date){let d=date;while(wd(d)<0)d=addD(d,-1);const start=addD(d,-wd(d));return rangeData([0,1,2,3,4].map(k=>addD(start,k)),'week')}
function monthData(date){const y=+date.slice(0,4),m=+date.slice(5,7),n=new Date(y,m,0).getDate();const days=[];
  for(let i=1;i<=n;i++){const ds=`${y}-${pad(m)}-${pad(i)}`;if(wd(ds)>=0)days.push(ds)}return rangeData(days,'month')}
function teachersTable(W){return W.teachers.length?`<div class="tbl"><table class="num"><thead><tr><th>المعلم</th><th>مرصودة</th><th>حاضر</th><th>متأخر</th><th>غائب</th><th>النسبة</th><th>مواضع الغياب</th></tr></thead><tbody>
   ${W.teachers.map(o=>`<tr><td><button class="tlink" data-teacher="${esc(o.t)}">الأستاذ/ ${esc(o.t)}</button>${W.rep.includes(o)?` <span class="pill bad">تكرر</span>`:''}</td><td class="c">${o.n}</td><td class="c">${o.ok}</td><td class="c">${o.late}</td><td class="c" style="color:${o.bad?'var(--bad)':''}">${o.bad}</td><td class="c">${o.pct}%</td><td class="small muted">${esc(o.list.join('، '))}</td></tr>`).join('')}
   </tbody></table></div>`:`<div class="empty">لا رصد في هذه المدة بعد.</div>`}
function monthView(){const W=monthData(V.date),T=W.T;const weeks={};
  W.byDay.forEach(x=>{const st=addD(x.ds,-x.k);const o=weeks[st]||(weeks[st]={s:x.ds,e:x.ds,ok:0,late:0,bad:0,un:0});o.e=x.ds;['ok','late','bad','un'].forEach(q=>o[q]+=x.t[q])});
  return dayBar('تقرير الشهر')+`<p class="muted small" style="margin:4px 0 0">${esc(W.span)}</p>
   <div class="section stats num"><div class="stat"><b>${W.pct}%</b><span>نسبة الحضور</span></div><div class="stat ok"><b>${T.ok}</b><span>حاضر</span></div>
   <div class="stat late"><b>${T.late}</b><span>متأخر</span></div><div class="stat bad"><b>${T.bad}</b><span>غائب</span></div></div>
   <div class="section"><h3>الأسابيع</h3><div class="tbl"><table class="num"><thead><tr><th>الأسبوع</th><th>حاضر</th><th>متأخر</th><th>غائب</th><th>لم يُرصد</th><th>النسبة</th></tr></thead><tbody>
   ${Object.values(weeks).map(w=>{const m=w.ok+w.late+w.bad;return `<tr><td><button class="btn" data-week="${w.s}">${+w.s.slice(8)}–${+w.e.slice(8)}/${+w.s.slice(5,7)}</button></td><td class="c">${w.ok}</td><td class="c">${w.late}</td><td class="c">${w.bad}</td><td class="c">${w.un}</td><td class="c">${m?Math.round((w.ok+w.late)/m*100)+'%':'—'}</td></tr>`}).join('')}
   </tbody></table></div></div>
   <div class="section"><h3>انضباط المعلمين</h3>${teachersTable(W)}</div>`+msgBlock('رسالة التقرير الشهري للمدير',W.text,'rep-month')}

/* ============ العرض ============ */
function render(){
  const app=$('#app');
  if(needLock()){app.innerHTML=lockView();bindLock();return}
  if(needName()){app.innerHTML=pickNameView();bindPick();return}
  if(isFol()&&V.tab!=='now')V.tab='now';
  if(!V.date)V.date=defaultDate();
  if(!V.p)V.p=defaultP();
  ensureAuto();
  app.innerHTML=header()+'<main class="panel'+(V.anim?' enter':'')+'">'+topBars()+({now:nowView,day:dayView,week:weekView,month:monthView,setup:setupView}[V.tab]||nowView)()+'</main>'+
    `<footer>راصد المبسّط · البيانات محفوظة على هذا الجهاز فقط<br><span class="credit">إعداد وتطوير: عبدالمجيد السيد · 0561955430</span> · جميع الحقوق محفوظة © 2026${PWA?' · <a href="about/">ما هو راصد؟</a>':''}</footer>`;
  bind();
}
function topBars(){return installBar()+planBar()+`${S.demo&&!isFol()?`<div class="demo-bar"><span>تعرض الآن <b>مدرسة تجريبية وهمية</b> للتجربة. ارفع جدول مدرستك من «الإعداد والجدول» لتبدأ.</span><button class="btn" id="wizB">ابدأ مدرستك في 3 خطوات</button></div>`:''}${updBar()}${mpBar()}`}
function header(){const cp=curPeriod(S.settings.times);const isToday=V.date===today();
  const tab=(id,t)=>`<a href="#${id}" ${V.tab===id?'aria-current="page"':''}>${t}</a>`;
  return `<header class="top"><div class="brand"><div><h1><span class="mark" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" ><path d="M7.5 9.75A6.75 6.75 0 0 1 14.25 16.5" stroke="#1b8a8f"/><path d="M7.5 4.5A12 12 0 0 1 19.5 16.5"/><circle cx="7.5" cy="16.5" r="2.4" fill="#1b8a8f" stroke="none"/></svg></span>راصد المبسّط</h1>
   <div class="school">${esc(S.settings.school)}</div></div><div style="display:grid;gap:6px;justify-items:end"><div class="clock num" id="clock">${hm()}</div>${roleBar()}</div></div>
   <nav class="tabs" aria-label="الأقسام">${tab('now','الآن')}${isFol()?'':`${tab('day','اليوم')}${tab('week','الأسبوع')}${tab('month','الشهر')}${tab('setup','الإعداد والجدول')}`}</nav>
  </header>`}

function stripHTML(){const cp=curPeriod(S.settings.times);const isToday=V.date===today();const d=wd(V.date);
  return `<div class="strip" role="group" aria-label="الحصص">${S.settings.times.map((t,i)=>{const p=i+1;const has=S.rows.some(r=>r.d===d&&r.p===p);
    const mine=myPeriods();const notMine=mine.length&&!mine.includes(p);
    return `<button class="per num ${isToday&&cp.state==='live'&&cp.idx===p?'live':''} ${has&&!notMine?'':'skip'} ${mine.includes(p)?'mine':''}" data-p="${p}" aria-pressed="${V.p===p}"><b>${p}</b><span>${t[0]}</span></button>`}).join('')}</div>`}

function dayBar(title){const d=wd(V.date);
  return `<div class="daybar"><h2>${title}</h2><span class="pill">${d>=0?DAYS[d]:'إجازة'}</span>
   <input type="date" id="date" value="${V.date}" aria-label="التاريخ">${V.date!==today()?`<button class="btn" id="goToday">اليوم</button>`:''}</div>
   ${wd(today())<0&&V.date!==today()&&V.tab==='now'?`<p class="muted small" style="margin:6px 0 0">اليوم إجازة نهاية الأسبوع، فيُعرض آخر يوم دوام.</p>`:''}`}

function nowView(){const d=wd(V.date);
  if(d<0)return dayBar('الحصة')+`<div class="empty">التاريخ المختار إجازة نهاية الأسبوع. اختر يومًا من الأحد إلى الخميس.</div>`;
  const list=rowsFor(V.date,V.p);const t=tally(list,V.date);const tm=S.settings.times[V.p-1];
  const cp=curPeriod(S.settings.times);const isLive=V.date===today()&&cp.idx===V.p;
  const stateTxt=isLive?({live:'جارية الآن',next:'القادمة',done:'انتهى اليوم الدراسي'}[cp.state]):'';
  let h=dayBar(`الحصة ${V.p}`)+`<p class="muted small num" style="margin:4px 0 0">${tm[0]} – ${tm[1]}${stateTxt?` · <b style="color:var(--ink)">${stateTxt}</b>`:''}</p>`+stripHTML();
  if(isFol()&&myPeriods().length&&!myPeriods().includes(V.p))return h+`<div class="empty">هذه الحصة ليست من حصصك المسندة. حصصك: ${myPeriods().join('، ')}.</div>`;
  if(!list.length)return h+`<div class="empty">لا حصص في جدول ${DAYS[d]} للحصة ${V.p}.</div>`;
  const bulk=bulkTargets(list);
  const w=x=>t.total?(x/t.total*100):0;
  h+=`<div class="prog" aria-hidden="true"><i class="ok" style="width:${w(t.ok)}%"></i><i class="late" style="width:${w(t.late)}%"></i><i class="bad" style="width:${w(t.bad)}%"></i></div>
   <div class="legend num"><span>رُصد <b>${t.total-t.un}</b> من ${t.total}</span><span>حاضر <b>${t.ok}</b></span><span>متأخر <b>${t.late}</b></span><span>غائب <b>${t.bad}</b></span>${t.nl?`<span>بلا رابط <b>${t.nl}</b></span>`:''}${t.na?`<span>غير متزامنة <b>${t.na}</b></span>`:''}</div>${autoBarHTML()}${mdayHTML()}${bulk.length?`<div class="autobar"><button class="btn wa hot" id="bulkB">${IC.wa} تذكير جماعي (${bulk.length})</button><span>لمن لم يُرصد حضوره أو سُجّل غائبًا/متأخرًا ولم يُذكَّر</span></div>`:''}
   <div class="bar-row"><button class="btn" id="quickB" type="button">⚡ الوضع السريع</button>${!isFol()?'<button class="btn" data-archive type="button">📜 أرشيف الإرسال</button>':''}${notiBtnHTML()}</div>
   <div class="list">`;
  list.forEach(r=>{const k=mk(V.date,r.p,r.c);const m=S.marks[k];const sent=S.sent[k];const ph=normPhone(r.ph);
    h+=`<div class="row" data-st="${m?m.st:''}"><div class="who"><div class="cls">${esc(r.c)}</div><div class="tch"><button class="tlink" data-teacher="${esc(r.t)}">الأستاذ/ ${esc(r.t)}</button></div>${r.s?`<div class="les" title="${esc(r.s)}">📘 ${esc(r.s)}</div>`:''}${(()=>{const x=dayX(V.date,r);return x?`<div class="les"><span class="pill ${KLD[x.k][0]}">${KLD[x.k][1]}</span>${x.ti?` ${esc(x.ti)}`:''}</div>`:''})()}</div>
     <div class="acts">
      ${effLink(V.date,r)?`<a class="btn" href="${esc(effLink(V.date,r))}" target="_blank" rel="noopener">${IC.teams} Teams</a>`:isNA(V.date,r)?`<span class="pill">بلا اجتماع</span>`:`<span class="pill bad">بلا رابط</span>`}
      <div class="seg" role="group" aria-label="حالة المعلم">${['ok','late','bad'].map(v=>`<button data-k="${esc(k)}" data-t="${esc(r.t)}" data-v="${v}" aria-pressed="${m&&m.st===v}">${ST[v]}</button>`).join('')}</div>
      ${isNA(V.date,r)&&!m?'':ph?(apiOn()?`<button class="btn wa ${hotWA(k,m,sent)?'hot':''}" data-api="${esc(k)}" type="button">${IC.wa} ${sent?'إعادة التذكير':'إرسال تذكير'}</button>`:`<a class="btn wa ${hotWA(k,m,sent)?'hot':''}" data-sent="${esc(k)}" href="${esc(waUrl(r.ph,remindText(r,V.date)))}" target="_blank" rel="noopener">${IC.wa} تذكير</a>`):`<span class="pill">لا جوال</span>`}
     </div>
     ${noteHTML(k,m,sent,r)}
    </div>`});
  return h+'</div>'+`<p class="muted small" style="margin-top:14px">زر «تذكير» يفتح واتساب برسالة جاهزة، وتضغط «إرسال» بنفسك. إن لم يدخل المعلم بعد التذكير فاختر «غائب».</p>`}

function dayView(){const d=wd(V.date);
  if(d<0)return dayBar('تقرير اليوم')+`<div class="empty">التاريخ المختار إجازة.</div>`;
  const R=dayReport(V.date);const t=R.t;
  let h=dayBar('تقرير اليوم')+`<div class="section stats num">
    <div class="stat"><b>${R.pct}%</b><span>نسبة الحضور</span></div><div class="stat ok"><b>${t.ok}</b><span>حاضر</span></div>
    <div class="stat late"><b>${t.late}</b><span>متأخر</span></div><div class="stat bad"><b>${t.bad}</b><span>غائب</span></div></div>
   <div class="section"><h3>الحصص</h3><div class="tbl"><table class="num"><thead><tr><th>الحصة</th><th>الوقت</th><th>حاضر</th><th>متأخر</th><th>غائب</th><th>لم يُرصد</th><th>التوزيع</th></tr></thead><tbody>`;
  S.settings.times.forEach((tm,i)=>{const p=i+1;const L=S.rows.filter(r=>r.d===d&&r.p===p);if(!L.length)return;const x=tally(L,V.date);const w=v=>v/x.total*100;
    h+=`<tr><td><button class="btn" data-goto="${p}">ح${p}</button></td><td>${tm[0]}</td><td class="c">${x.ok}</td><td class="c">${x.late}</td><td class="c">${x.bad}</td><td class="c">${x.un}</td>
     <td><div class="mini"><i class="ok" style="width:${w(x.ok)}%"></i><i class="late" style="width:${w(x.late)}%"></i><i class="bad" style="width:${w(x.bad)}%"></i></div></td></tr>`});
  h+=`</tbody></table></div></div>`;
  const per={};S.rows.filter(r=>r.d===d).forEach(r=>{const m=S.marks[mk(V.date,r.p,r.c)];if(!m&&isNA(V.date,r))return;const o=per[r.t]||(per[r.t]={t:r.t,n:0,ok:0,late:0,bad:0,un:0});o.n++;if(m)o[m.st]++;else o.un++});
  const arr=Object.values(per).sort((a,b)=>b.bad-a.bad||b.late-a.late||a.t.localeCompare(b.t,'ar'));
  h+=`<div class="section"><h3>المعلمون</h3><div class="tbl"><table class="num"><thead><tr><th>المعلم</th><th>حصصه</th><th>حاضر</th><th>متأخر</th><th>غائب</th><th>لم يُرصد</th></tr></thead><tbody>
   ${arr.map(o=>`<tr><td><button class="tlink" data-teacher="${esc(o.t)}">الأستاذ/ ${esc(o.t)}</button></td><td class="c">${o.n}</td><td class="c">${o.ok}</td><td class="c" style="color:${o.late?'var(--late)':''}">${o.late}</td><td class="c" style="color:${o.bad?'var(--bad)':''}">${o.bad}</td><td class="c">${o.un}</td></tr>`).join('')}
   </tbody></table></div></div>`;
  h+=folProgressHTML(V.date);
  h+=msgBlock('رسالة التقرير للمدير',R.text,'rep-day');
  return h}

function msgBlock(title,text,id){const ph=normPhone(S.settings.mgrPh);
  return `<div class="section"><h3>${title}</h3><div class="card"><pre class="msg" id="${id}">${esc(text)}</pre>
   <div class="bar-row">${ph?`<a class="btn primary" href="${esc(waUrl(S.settings.mgrPh,text))}" target="_blank" rel="noopener">${IC.wa} إرسال للمدير الأستاذ/ ${esc(S.settings.mgr)}</a>`:`<span class="pill">أضف جوال المدير من الإعداد</span>`}
   <button class="btn" data-copy="${id}">${IC.copy} نسخ النص</button>${id==='rep-week'||id==='rep-month'?`<button class="btn" id="dlRange" data-kind="${id==='rep-month'?'month':'week'}">${IC.dl} تقرير للطباعة / PDF</button><button class="btn" data-xls="${id==='rep-month'?'month':'week'}">${IC.dl} Excel</button>`:''}${id==='rep-day'?`<button class="btn" id="dlDay">${IC.dl} تقرير اليوم مع اللقطات (HTML)</button>`:''}</div></div></div>`}

function weekView(){const W=weekData(V.date);const T=W.T;
  let h=dayBar('تقرير الأسبوع')+`<p class="muted small num" style="margin:4px 0 0">من ${fmtDate(W.days[0])} إلى ${fmtDate(W.days[4])}</p>
   <div class="section stats num"><div class="stat"><b>${W.pct}%</b><span>نسبة الحضور</span></div><div class="stat ok"><b>${T.ok}</b><span>حاضر</span></div>
   <div class="stat late"><b>${T.late}</b><span>متأخر</span></div><div class="stat bad"><b>${T.bad}</b><span>غائب</span></div></div>
   ${insightsHTML(W)}
   <div class="section"><h3>الأيام</h3><div class="tbl"><table class="num"><thead><tr><th>اليوم</th><th>حاضر</th><th>متأخر</th><th>غائب</th><th>لم يُرصد</th><th>النسبة</th></tr></thead><tbody>
   ${W.byDay.map(x=>{const m=x.t.ok+x.t.late+x.t.bad;return `<tr><td><button class="btn" data-day="${x.ds}">${DAYS[x.k]}</button></td><td class="c">${x.t.ok}</td><td class="c">${x.t.late}</td><td class="c">${x.t.bad}</td><td class="c">${x.t.un}</td><td class="c">${m?Math.round((x.t.ok+x.t.late)/m*100)+'%':'—'}</td></tr>`}).join('')}
   </tbody></table></div></div>
   <div class="section"><h3>انضباط المعلمين</h3>${teachersTable(W)}</div>`;
  h+=msgBlock('رسالة التقرير الأسبوعي للمدير',W.text,'rep-week');
  return h}

function setupView(){const s=S.settings;const nT=new Set(S.rows.map(r=>r.t)).size;const byDay=DAYS.map((x,i)=>S.rows.filter(r=>r.d===i).length);
  return `<div class="daybar"><h2>الإعداد والجدول</h2></div>
  ${readyHTML()}
  <div class="section"><h3>١. جدول المدرسة</h3><div class="card" style="display:grid;gap:14px">
   <ol class="steps"><li>نزّل القالب واملأه في Excel (صف لكل حصة).</li><li>احفظه Excel أو CSV ثم ارفعه هنا.</li><li>الرفع يستبدل الجدول الحالي، ويبقى الرصد السابق كما هو.</li></ol>
   <div class="cols"><code>اليوم</code><code>الحصة (1–7)</code><code>الصف</code><code>المعلم</code><code>الجوال</code><code>رابط Teams (اختياري)</code></div>
   <div class="bar-row" style="margin:0"><button class="btn primary" id="dlTpl">${IC.dl} تنزيل القالب (CSV)</button><button class="btn" id="cpTpl">${IC.copy} نسخ القالب</button></div>
   <label class="drop" id="drop" for="file"><b>${IC.up} اختر ملف الجدول أو اسحبه هنا</b><br><span class="small muted">xlsx · xls · csv</span>
    <input type="file" id="file" accept=".xlsx,.xls,.csv,text/csv" hidden></label>
   <p class="small muted" style="margin:0">يقبل أيضًا ملف «الخطة الأسبوعية» المصدَّر من مدرستي كما هو، ويُحتفظ بجوالات المعلمين وروابط Teams المحفوظة سابقًا.</p>
   ${mpullSetupHTML()}
   ${icsHTML()}
   <details><summary class="small" style="cursor:pointer;font-weight:600;color:var(--accent)">أو الصق الجدول مباشرة من Excel أو منصة مدرستي</summary>
    <textarea class="pastebox" id="pasteT" placeholder="حدّد الجدول مع صف العناوين في Excel، انسخه (Ctrl+C) والصقه هنا (Ctrl+V)" style="margin-top:8px"></textarea>
    <div style="margin-top:8px"><button class="btn primary" id="pasteB" type="button">قراءة الجدول الملصوق</button></div></details>
   <div class="small num" id="sum">${S.demo?'الجدول الحالي: <b>المدرسة التجريبية</b> · ':''}${S.rows.length} حصة · ${nT} معلم · ${byDay.map((n,i)=>`${DAYS[i]} ${n}`).join(' · ')}</div>
  </div></div>
  ${phonesHTML()}
  <div class="section"><h3>٢. بيانات المدرسة</h3><div class="card" style="display:grid;gap:12px">
   <div class="grid2"><label class="f">اسم المدرسة<input id="s-school" value="${esc(s.school)}"></label>
    <label class="f">رمز دخول المدير<input id="s-pin" inputmode="numeric" value="${esc(s.pin)}" placeholder="اتركه فارغًا لإلغاء القفل"></label>
    <label class="f">رمز دخول المتابع<input id="s-fpin" inputmode="numeric" value="${esc(s.fpin||'')}" placeholder="اتركه فارغًا لتعطيل دخول المتابع"></label>    <label class="f">اسم المدير<input id="s-mgr" value="${esc(s.mgr)}"></label>
    <label class="f">جوال المدير<input id="s-mgrPh" inputmode="tel" dir="ltr" value="${esc(s.mgrPh)}" placeholder="05xxxxxxxx"></label></div>

   <div style="display:grid;gap:8px"><div class="small muted">المتابعون: يدخلون برمز المتابع ثم يختار كل منهم اسمه، ويرى حصصه المسندة فقط (بلا تحديد = كل الحصص).</div>
    <div id="folList" style="display:grid;gap:8px">${S.settings.fols.map(folRowHTML).join('')}</div>
    <div><button class="btn" id="addFol" type="button">+ إضافة متابع</button></div></div>
   <div><div class="small muted" style="margin-bottom:6px">أوقات الحصص السبع (بداية – نهاية)</div><div class="times num">
    ${s.times.map((t,i)=>`<div><b>${i+1}</b><input type="time" id="t-${i}-0" value="${t[0]}" aria-label="بداية الحصة ${i+1}"><input type="time" id="t-${i}-1" value="${t[1]}" aria-label="نهاية الحصة ${i+1}"></div>`).join('')}</div></div>
   <div><button class="btn primary" id="saveSet">حفظ الإعداد</button></div>
  </div></div>
  <div class="section"><h3>٣. النسخ الاحتياطي ونقل البيانات</h3><div class="card" style="display:grid;gap:12px">
   <p class="small muted" style="margin:0">كل البيانات (الجدول والرصد) محفوظة في متصفح هذا الجهاز فقط. صدّر نسخة دوريًا، واستوردها في جهاز آخر لنقل العمل.</p>
   <div class="bar-row" style="margin:0"><button class="btn" id="exp">${IC.dl} تصدير نسخة (JSON)</button><button class="btn" id="expCp">${IC.copy} نسخ النسخة</button>
    <label class="btn" for="imp">${IC.up} استيراد نسخة</label><input type="file" id="imp" accept=".json,application/json" hidden></div>
   <div class="bar-row" style="margin:0"><button class="btn danger" id="clrMarks">مسح الرصد فقط</button><button class="btn danger" id="reset">مسح كل شيء والعودة للمدرسة التجريبية</button></div>
  </div></div>${autoSetupHTML()}${syncSetupHTML()}${planSetupHTML()}${sendSetupHTML()}${tplHTML()}`}

function lockView(){return `<div class="lock"><span class="mark" style="margin:auto;width:48px;height:48px;border-radius:12px" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"  style="width:26px;height:26px"><path d="M7.5 9.75A6.75 6.75 0 0 1 14.25 16.5" stroke="#7fe0d6"/><path d="M7.5 4.5A12 12 0 0 1 19.5 16.5"/><circle cx="7.5" cy="16.5" r="2.4" fill="#7fe0d6" stroke="none"/></svg></span>
  <h1 style="font-size:24px">راصد المبسّط</h1><div class="muted">${esc(S.settings.school)}</div><div class="pill" style="justify-self:center">دخول المدير أو المتابع</div>
  <form id="lockF"><input id="pin" type="password" inputmode="numeric" autocomplete="off" aria-label="رمز الدخول" placeholder="••••"><p id="lockErr" class="small" style="color:var(--bad);min-height:1.5em;margin:6px 0"></p>
  <button class="btn primary" style="width:100%;justify-content:center">دخول</button></form>
  <details class="join"><summary>الانضمام لمدرسة من جهاز آخر</summary>
   <form id="joinF" style="display:grid;gap:8px;margin-top:10px"><input id="jCode" dir="ltr" autocomplete="off" placeholder="رمز المدرسة (مثل ABCD-2345)" aria-label="رمز المدرسة">
   <input id="jKey" type="password" inputmode="numeric" autocomplete="off" placeholder="رمز الدخول (المدير أو المتابع)" aria-label="رمز الدخول">
   <input id="jName" autocomplete="off" placeholder="اسمك (يظهر بجانب رصدك)" aria-label="الاسم">
   <button class="btn primary" style="justify-content:center">انضمام</button><p id="jErr" class="small" style="color:var(--bad);margin:0"></p></form>
   <p class="small muted" style="margin:6px 0 0">الانضمام يستبدل بيانات هذا الجهاز ببيانات المدرسة.</p></details>
  ${S.demo?'<p class="small muted">المدرسة التجريبية: المدير <b class="num">1234</b> · المتابع <b class="num">5678</b></p>':''}
  <button class="btn danger" id="forgot" style="justify-self:center">نسيت الرمز</button><p class="small muted">إعداد وتطوير: عبدالمجيد السيد · 0561955430${PWA?' · <a href="about/">ما هو راصد؟</a>':''}</p></div>`}

/* ============ الأحداث ============ */
function bindLock(){$('#pin').focus();
  const jf=$('#joinF');if(jf)jf.addEventListener('submit',async e=>{e.preventDefault();const b=jf.querySelector('button');b.disabled=true;$('#jErr').textContent='';
    try{await joinSchool($('#jCode').value.trim(),$('#jKey').value.trim(),$('#jName').value.trim())}catch(err){$('#jErr').textContent=String(err.message||err)}finally{b.disabled=false}});
  $('#lockF').addEventListener('submit',e=>{e.preventDefault();const v=$('#pin').value.trim();let r='';
    if(S.settings.pin&&v===S.settings.pin)r='mgr';else if(S.settings.fpin&&v===S.settings.fpin)r='fol';else if(S.sync&&v===S.sync.key)r=S.sync.role;
    if(r){store.sset('rl-role',r);if(r==='fol')V.tab='now';render();syncNow()}else{$('#lockErr').textContent='الرمز غير صحيح، حاول مرة أخرى.';$('#pin').select()}});
  twoStep($('#forgot'),'اضغط مرة أخرى لمسح كل البيانات',()=>{S=demoState();S.auto={on:false,sound:true,skip:[],sk:[],wa:{remind:false,report:false,max:40}};save();store.sset('rl-role','');render();toast('مُسحت البيانات وعادت المدرسة التجريبية')})}

function twoStep(btn,msg,fn){if(!btn)return;const orig=btn.innerHTML;btn.addEventListener('click',()=>{if(btn.dataset.arm){fn();return}
  btn.dataset.arm=1;btn.textContent=msg;setTimeout(()=>{if(btn.isConnected){delete btn.dataset.arm;btn.innerHTML=orig}},4000)})}

function bind(){
  document.querySelectorAll('.per').forEach(b=>b.onclick=()=>{V.p=+b.dataset.p;render()});
  const di=$('#date');if(di)di.onchange=()=>{if(di.value){V.date=di.value;render()}};
  const gt=$('#goToday');if(gt)gt.onclick=()=>{V.date=today();V.p=curPeriod(S.settings.times).idx;render()};
  document.querySelectorAll('.seg button').forEach(b=>b.onclick=()=>{const k=b.dataset.k,v=b.dataset.v;
    if(S.marks[k]&&S.marks[k].st===v){delete S.marks[k];markSync(k);save();render();return}else S.marks[k]={st:v,at:hm(),t:b.dataset.t,by:byName()};markSync(k);save();render()});
  document.querySelectorAll('[data-sent]').forEach(a=>a.addEventListener('click',()=>{S.sent[a.dataset.sent]=hm();markSync(a.dataset.sent);save();setTimeout(render,50)}));
  document.querySelectorAll('[data-goto]').forEach(b=>b.onclick=()=>{V.p=+b.dataset.goto;location.hash='now'});
  document.querySelectorAll('[data-day]').forEach(b=>b.onclick=()=>{V.date=b.dataset.day;location.hash='day'});
  document.querySelectorAll('[data-copy]').forEach(b=>b.onclick=()=>copyText($('#'+b.dataset.copy).textContent));
  const dr=$('#dlRange');if(dr)dr.onclick=()=>{const W=dr.dataset.kind==='month'?monthData(V.date):weekData(V.date);saveFile(`${W.kind==='month'?'تقرير-شهري':'تقرير-أسبوعي'}-${W.from}.html`,weekHTML(W),'text/html')};
  const dd=$('#dlDay');if(dd)dd.onclick=async()=>saveFile(`تقرير-يوم-${V.date}.html`,await dayHTML(V.date),'text/html');
  document.querySelectorAll('[data-week]').forEach(b=>b.onclick=()=>{V.date=b.dataset.week;location.hash='week'});
  const rn=$('#runNow');if(rn)rn.onclick=()=>{chrome.runtime.sendMessage({cmd:'runNow',date:V.date,p:V.p});toast('بدأ الفحص، وستفتح الإضافة نافذة Teams')};
  document.querySelectorAll('[data-img]').forEach(b=>b.onclick=()=>showImg(b.dataset.img));
  const lo=$('#logout');if(lo)lo.onclick=()=>{if(isFol())store.set('rl-fname','');store.sset('rl-role','');V.tab='now';V.p=null;render()};
  const wb=$('#wizB');if(wb)wb.onclick=openWizard;
  const ib=$('#instB');if(ib)ib.onclick=async()=>{if(!DEFER)return;DEFER.prompt();try{await DEFER.userChoice}catch(e){}DEFER=null;render()};
  const ix=$('#iosX');if(ix)ix.onclick=()=>{store.set('rl-ios','1');render()};
  const bb=$('#bulkB');if(bb)bb.onclick=openBulk;
  const qb=$('#quickB');if(qb)qb.onclick=openQuick;const nb=$('#notiB');if(nb)nb.onclick=enableNoti;
  document.querySelectorAll('[data-xls]').forEach(b=>b.onclick=()=>exportXLSX(b.dataset.xls));
  if(V.tab==='setup')bindSetup();
}

const TPL_HEAD=['اليوم','الحصة','الصف','المعلم','الجوال','رابط Teams'];
function tplCSV(){return '﻿'+[TPL_HEAD,['الأحد','1','الأول أ','اسم المعلم','05xxxxxxxx','https://teams.microsoft.com/l/meetup-join/...'],['الأحد','2','الأول أ','اسم المعلم','05xxxxxxxx','']]
  .map(r=>r.map(c=>/[",\n]/.test(c)?`"${c.replace(/"/g,'""')}"`:c).join(',')).join('\r\n')}

const OPENSEC=new Set([0]);
function bindSetup(){
  document.querySelectorAll('.panel .section').forEach((sec,i)=>{const h=sec.querySelector(':scope>h3');if(!h)return;
    sec.classList.add('fold');h.classList.add('fold-h');h.setAttribute('role','button');h.tabIndex=0;h.setAttribute('aria-expanded',OPENSEC.has(i));
    if(!OPENSEC.has(i))sec.classList.add('closed');
    const tg=()=>{const c=sec.classList.toggle('closed');h.setAttribute('aria-expanded',!c);c?OPENSEC.delete(i):OPENSEC.add(i)};
    h.onclick=tg;h.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();tg()}}});
  $('#dlTpl').onclick=()=>saveFile('قالب-جدول-راصد.csv',tplCSV(),'text/csv');
  bindPhones();bindSend();bindTpl();bindIcs();loadPrices();if(((S.auto.wa||{}).via)==='api')loadSendCfg();
  const mg=$('#mpGo');if(mg)mg.onclick=()=>{chrome.runtime.sendMessage({cmd:'mpOpen'});toast('افتح مدرستي واتبع اللوحة الظاهرة أسفل الصفحة')};
  const mw=$('#mpWeek');if(mw)mw.onchange=()=>{S.auto.mweekly=mw.checked;save();toast(mw.checked?'فُعّل التحديث الأسبوعي':'أُوقف التحديث الأسبوعي')};
  const ma=$('#mdAuto');if(ma)ma.onchange=()=>{if(ma.checked&&!proOK()){ma.checked=false;toast('السحب التلقائي ضمن الباقة الاحترافية');return}S.auto.mday=ma.checked;save();toast(ma.checked?'فُعّل سحب حصص اليوم':'أُوقف سحب حصص اليوم')};
  $('#cpTpl').onclick=()=>copyText(TPL_HEAD.join('\t')+'\nالأحد\t1\tالأول أ\tاسم المعلم\t05xxxxxxxx\t');
  const drop=$('#drop'),fi=$('#file');
  fi.onchange=()=>fi.files[0]&&readSchedule(fi.files[0]);
  ['dragenter','dragover'].forEach(e=>drop.addEventListener(e,ev=>{ev.preventDefault();drop.classList.add('over')}));
  ['dragleave','drop'].forEach(e=>drop.addEventListener(e,ev=>{ev.preventDefault();drop.classList.remove('over')}));
  drop.addEventListener('drop',ev=>{const f=ev.dataTransfer.files[0];if(f)readSchedule(f)});
  $('#saveSet').onclick=()=>{const s=S.settings;s.school=$('#s-school').value.trim()||s.school;s.pin=$('#s-pin').value.trim();s.fpin=$('#s-fpin').value.trim();s.fols=[...document.querySelectorAll('.folrow')].map(r=>({name:r.querySelector('.fname').value.trim(),ph:cleanPh((r.querySelector('.fph')||{}).value||''),periods:[...r.querySelectorAll('.pers input:checked')].map(x=>+x.value)})).filter(f=>f.name);if(s.fpin&&s.fpin===s.pin){toast('رمز المتابع يجب أن يختلف عن رمز المدير');return}if(S.sync&&!s.pin){toast('لا يمكن حذف رمز المدير والمزامنة مفعّلة');return}
    s.mgr=$('#s-mgr').value.trim();s.mgrPh=$('#s-mgrPh').value.trim();
    s.times=s.times.map((t,i)=>[$('#t-'+i+'-0').value||t[0],$('#t-'+i+'-1').value||t[1]]);
    store.sset('rl-role','mgr');save();render();toast('حُفظ الإعداد')};
  const backup=()=>JSON.stringify({app:'rased-lite',v:1,saved:new Date().toISOString(),...S},null,1);
  $('#exp').onclick=()=>saveFile(`نسخة-راصد-${today()}.json`,backup(),'application/json');
  $('#expCp').onclick=()=>copyText(backup());
  $('#imp').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const o=JSON.parse(await f.text());
    if(!o.settings||!Array.isArray(o.rows))throw 0;S={demo:!!o.demo,settings:o.settings,rows:o.rows,marks:o.marks||{},sent:o.sent||{},auto:Object.assign({on:false,sound:true,skip:[],sk:[]},o.auto||{})};
    store.sset('rl-role','mgr');save();V.date=null;V.p=null;render();toast('استُوردت النسخة')}catch(_){toast('الملف ليس نسخة راصد صالحة')}};
  const sa=$('#saveAuto');if(sa)sa.onclick=()=>{const raw=$('#autoSkip').value;const list=raw.split(/[،,]/).map(x=>x.trim()).filter(Boolean);const sk=[];
    list.forEach(x=>{const p=parseInt(x.replace(/\D/g,''),10);const d=dayIdx(x.replace(/\d/g,''));if(d>=0&&p>=1&&p<=7)sk.push(d+'-'+p)});
    S.auto=Object.assign(S.auto,{on:$('#autoOn').checked,sound:$('#autoSound').checked,skip:list,sk,wa:Object.assign({},S.auto.wa,{remind:$('#waRemind').checked,esc:$('#waEsc').checked,pre:$('#waPre').checked,prep:!!($('#waPrep')&&$('#waPrep').checked),morn:$('#waMorn').checked,week:$('#waWeek').checked,report:$('#waReport').checked,max:Math.max(1,Math.min(200,+$('#waMax').value||40))})});save();render();toast(S.auto.on?'الفحص الآلي مفعّل':'الفحص الآلي متوقف')};
  const wt=$('#waTest');if(wt)wt.onclick=()=>{if(!S.settings.mgrPh){toast('أضف جوال المدير في بيانات المدرسة');return}WATEST=null;$('#waTestOut').textContent='⏳ جارٍ الإرسال… راقب نافذة الفحص';chrome.runtime.sendMessage({cmd:'waTest'})};
  const lb=$('#licB');if(lb)lb.onclick=activateLicense;
  const rt=$('#runTest');if(rt)rt.onclick=()=>{let link=$('#testLink').value.trim(),t=$('#testT').value.trim();
    if(!link){const d=wd(today());const r=S.rows.find(x=>x.l&&x.d===d)||S.rows.find(x=>x.l);if(r){link=r.l;t=t||r.t}}
    if(!link){toast('لا يوجد رابط للاختبار');return}
    TEST={at:hm(),done:false,steps:[{m:'إرسال الطلب للإضافة',at:hm()}]};$('#testOut').innerHTML=testHTML();
    chrome.runtime.sendMessage({cmd:'test',link,teacher:t});toast('بدأ الاختبار، راقب نافذة الفحص')};
  const pb=$('#pasteB');if(pb)pb.onclick=()=>{const v=$('#pasteT').value;if(!v.trim()){toast('الصق الجدول أولًا');return}readPasted(v)};
  const af=$('#addFol');if(af)af.onclick=()=>{$('#folList').insertAdjacentHTML('beforeend',folRowHTML());$('#folList').lastElementChild.querySelector('.fname').focus()};
  const fl=$('#folList');if(fl)fl.addEventListener('click',e=>{const d=e.target.closest('[data-delfol]');if(d)d.closest('.folrow').remove()});
  const so=$('#syncOn');if(so)so.onclick=enableSync;
  const cc=$('#cpCode');if(cc)cc.onclick=()=>copyText(fmtCode(S.sync.code));
  const sn=$('#syncNowB');if(sn)sn.onclick=()=>{SYNC_ST.err='';syncNow()};
  twoStep($('#syncOff'),'اضغط مرة أخرى لإيقاف المزامنة هنا',()=>{S.sync=null;S.pend={};save();render();toast('أُوقفت المزامنة في هذا الجهاز')});
  twoStep($('#clrMarks'),'اضغط مرة أخرى لمسح الرصد',()=>{Object.keys(S.marks).concat(Object.keys(S.sent)).forEach(markSync);S.marks={};S.sent={};save();render();toast('مُسح الرصد')});
  twoStep($('#reset'),'اضغط مرة أخرى لمسح كل شيء',()=>{S=demoState();S.auto={on:false,sound:true,skip:[],sk:[],wa:{remind:false,report:false,max:40}};save();store.sset('rl-role','mgr');V.date=null;V.p=null;render();toast('عادت المدرسة التجريبية')});
}

/* ============ جوالات المعلمين: لصق ومطابقة، رابط تسجيل ذاتي، جدول تعبئة ============ */
const PH_RE=/(?:\+?966|00966|0)?5\d{8}/;
function cleanPh(s){const d=String(s||'').replace(/[٠-٩]/g,x=>'٠١٢٣٤٥٦٧٨٩'.indexOf(x)).replace(/[\s\-().]/g,'');const m=d.match(PH_RE);if(!m)return'';return '05'+m[0].slice(-8)}
function nameToks(s){return normAr(String(s||'').replace(/(ال)?(استاذ|أستاذ|الأستاذ|معلم|المعلم)\s*[/.:]?/g,' ').replace(/[^؀-ۿ\s]/g,' '))
  .replace(/(^|\s)عبد\s+/g,'$1عبد').replace(/(^|\s)ابو\s+/g,'$1ابو').split(' ').filter(w=>w.length>1&&!['بن','ابن','بنت','ال'].includes(w))}
function teachersList(){return [...new Set(S.rows.map(r=>r.t))].sort((a,b)=>a.localeCompare(b,'ar'))}
function matchTeacher(name,list){const q=nameToks(name);if(!q.length)return null;let best=null,bs=0,second=0;
  for(const t of list){const w=nameToks(t);if(!w.length)continue;let s=0;if(w[0]===q[0])s+=2;else continue;
    const last=q[q.length-1];if(q.length>1&&w[w.length-1]===last)s+=2;q.slice(1).forEach(x=>{if(w.includes(x))s+=1});
    if(q.length>1&&q.every(x=>w.includes(x)))s+=1;
    if(s>bs){second=bs;bs=s;best=t}else if(s>second)second=s}
  return bs>=(q.length>1?4:2)&&bs>second?best:null}
function parsePhoneList(txt){const out=[];let pend='';
  String(txt||'').split(/\r?\n/).forEach(line=>{const ph=cleanPh(line);const nm=line.replace(/[0-9٠-٩+\-().]/g,' ').replace(/[,\t;|:،]/g,' ').replace(/\s+/g,' ').trim();
    if(ph){const n=/[؀-ۿ]{2,}/.test(nm)?nm:pend;if(n)out.push({name:n,ph});pend=''}else if(/[؀-ۿ]{2,}/.test(nm))pend=nm});
  return out}
function phStats(){const T=teachersList();const has=new Set(S.rows.filter(r=>cleanPh(r.ph)).map(r=>r.t));return{T,miss:T.filter(t=>!has.has(t))}}
function phoneOf(t){const r=S.rows.find(x=>x.t===t&&x.ph);return r?r.ph:''}
function setPhone(t,ph){let n=0;S.rows.forEach(r=>{if(r.t===t){r.ph=ph;n++}});return n}
function phonesHTML(){if(isFol())return'';const st=phStats();const link=S.sync?`${location.protocol==='https:'&&!/claude/.test(location.host)?location.origin:'https://rased-lite.wasl.uk'}/t/?s=${fmtCode(S.sync.code)}`:'';
  return `<div class="section"><h3>جوالات المعلمين ${st.miss.length?`<span class="pill late">ينقص ${st.miss.length}</span>`:`<span class="pill ok">مكتملة</span>`}</h3><div class="card" style="display:grid;gap:14px">
   <p class="small muted" style="margin:0">لدى المدرسة ${st.T.length} معلم. الجوال يُستخدم للتذكير بواتساب فقط، ولا يظهر في أي تقرير أو صفحة عامة.</p>
   ${EXT?`<div style="display:grid;gap:8px;background:var(--accent-soft);border-radius:12px;padding:12px"><b>⚡ الأسرع: سحب الأرقام من منصة مدرستي</b>
    <p class="small muted" style="margin:0">يفتح مدرستي؛ ادخل «الإدارة المدرسية ← المعلمون» واضغط «سحب الأرقام من هذه الصفحة» في لوحة راصد، ثم «إرسال إلى راصد». تُعتمد الأرقام تلقائيًا لكل معلم تطابق اسمه، ولا يُعرض عليك إلا ما لم يتطابق.</p>
    <div><button class="btn primary" id="phMad" type="button">سحب الأرقام من مدرستي</button></div></div>`:`<p class="small muted" style="margin:0">⚡ السحب المباشر للأرقام من منصة مدرستي متاح في إضافة «راصد الآلي».</p>`}
   ${EXT?`<details><summary class="small" style="cursor:pointer;font-weight:600;color:var(--accent)">طرق أخرى (عند الحاجة فقط)${st.miss.length?` · ينقص ${st.miss.length} رقم`:''}</summary><div style="display:grid;gap:14px;margin-top:10px">`:''}
   <div style="display:grid;gap:8px"><b>١. لصق قائمة أرقام</b>
    <p class="small muted" style="margin:0">الصق أسماء وأرقامًا بأي شكل: من Excel، أو كشف، أو قائمة أعضاء مجموعة واتساب. يطابقها راصد مع أسماء الجدول حتى لو اختلفت الصيغة.</p>
    <textarea class="pastebox" id="phPaste" placeholder="خالد السالم 0551234567&#10;سعد محمد العتيبي - 966501234567"></textarea>
    <div><button class="btn primary" id="phMatch" type="button">مطابقة</button></div></div>
   <div style="display:grid;gap:8px"><b>٢. رابط يسجّل فيه المعلم رقمه بنفسه</b>
    ${S.sync?`<div class="bar-row" style="margin:0"><code dir="ltr" style="background:var(--sunk);padding:6px 10px;border-radius:8px;font-size:13px">${esc(link)}</code><button class="btn" id="phCpLink" type="button">${IC.copy} نسخ رسالة للمعلمين</button><button class="btn primary" id="phPull" type="button">جلب ما سجّله المعلمون</button></div>
     <p class="small muted" style="margin:0">يكتب المعلم اسمه ورقمه فقط، ولا تعرض الصفحة أي رقم. ثم اضغط «جلب ما سجّله المعلمون» لمطابقته واعتماده.</p>`
    :`<p class="small muted" style="margin:0">يتطلب تفعيل «المزامنة بين الأجهزة» أولًا (القسم ٥).</p>`}</div>
   <div style="display:grid;gap:8px"><b>٣. تعبئة يدوية</b>
    <label style="display:flex;gap:8px;align-items:center" class="small"><input type="checkbox" id="phOnlyMiss" ${st.miss.length?'checked':''}> إظهار من ينقصه رقم فقط</label>
    <div class="tbl" style="max-height:360px;overflow:auto"><table><thead><tr><th>المعلم</th><th>الجوال</th></tr></thead><tbody id="phBody">${phRowsHTML(st.miss.length?st.miss:st.T)}</tbody></table></div>
    <div><button class="btn primary" id="phSave" type="button">حفظ الأرقام</button></div></div>
   ${EXT?'</div></details>':''}
  </div></div>`}
function phRowsHTML(list){return list.map(t=>`<tr><td>${esc(t)}</td><td><input class="phin" data-t="${esc(t)}" dir="ltr" inputmode="tel" value="${esc(phoneOf(t))}" placeholder="05xxxxxxxx" style="width:150px;background:var(--bg);border:1px solid var(--line);border-radius:8px;padding:5px 8px"></td></tr>`).join('')||'<tr><td colspan="2" class="muted">لا يوجد</td></tr>'}
function phPreview(items,src){const T=teachersList();
  const rows=items.map(x=>({...x,m:matchTeacher(x.name,T)}));
  const d=document.createElement('div');d.className='sheet';
  d.innerHTML=`<div><h2 style="font-size:18px">مطابقة الأرقام ${src?'('+esc(src)+')':''}</h2>
   <p class="small muted" style="margin:0">طابق راصد ${rows.filter(r=>r.m).length} من ${rows.length}. راجع المعلم المقابل لكل رقم، وغيّره أو اختر «تجاهل».</p>
   <div class="tbl"><table><thead><tr><th>الاسم كما ورد</th><th>الجوال</th><th>معلم الجدول</th></tr></thead><tbody>${rows.map((r,i)=>`<tr><td>${esc(r.name)}</td><td dir="ltr" class="num">${esc(r.ph)}</td>
    <td><select data-i="${i}" class="phsel" style="max-width:260px;background:var(--bg);border:1px solid var(--line);border-radius:8px;padding:4px"><option value="">— تجاهل —</option>${T.map(t=>`<option ${t===r.m?'selected':''}>${esc(t)}</option>`).join('')}</select>${phoneOf(r.m)&&phoneOf(r.m)!==r.ph?' <span class="pill late">سيستبدل رقمًا سابقًا</span>':''}</td></tr>`).join('')}</tbody></table></div>
   <div class="bar-row"><button class="btn primary" id="phApply">اعتماد</button><button class="btn" id="phClose">إغلاق</button></div></div>`;
  document.body.append(d);
  d.querySelector('#phClose').onclick=()=>d.remove();
  d.querySelector('#phApply').onclick=()=>{let n=0;d.querySelectorAll('.phsel').forEach(s=>{if(s.value){setPhone(s.value,rows[+s.dataset.i].ph);n++}});d.remove();save();render();toast(`حُفظ ${n} رقم`)}}
function bindPhones(){
  const md=$('#phMad');if(md)md.onclick=()=>{chrome.runtime.sendMessage({cmd:'mpOpen'});toast('افتح «الإدارة المدرسية ← المعلمون» في مدرستي')};
  const m=$('#phMatch');if(m)m.onclick=()=>{const it=parsePhoneList($('#phPaste').value);if(!it.length){toast('لم أجد أرقام جوال (تبدأ بـ 05)');return}phPreview(it,'')};
  const om=$('#phOnlyMiss');if(om)om.onchange=()=>{const st=phStats();$('#phBody').innerHTML=phRowsHTML(om.checked?st.miss:st.T)};
  const sv=$('#phSave');if(sv)sv.onclick=()=>{let n=0,bad=0;document.querySelectorAll('.phin').forEach(i=>{const v=i.value.trim();const c=v?cleanPh(v):'';if(v&&!c){bad++;return}if(c!==phoneOf(i.dataset.t)){setPhone(i.dataset.t,c);n++}});save();render();toast(`حُفظ ${n} رقم`+(bad?` · ${bad} رقم غير صحيح`:''))};
  const cl=$('#phCpLink');if(cl)cl.onclick=()=>{const link=document.querySelector('#phCpLink').parentElement.querySelector('code').textContent;
    copyText(`السلام عليكم ورحمة الله وبركاته\nنأمل من الزملاء المعلمين تسجيل رقم الجوال في راصد لاستقبال تذكيرات الحصص الافتراضية:\n${link}\nشاكرين تعاونكم\n${S.settings.school}`)};
  const pl=$('#phPull');if(pl)pl.onclick=async()=>{pl.disabled=true;try{const r=await rpc('lite_phone_list',{p_code:S.sync.code,p_key:S.sync.key});const it=(r.list||[]).map(x=>({name:x.name,ph:cleanPh(x.phone)})).filter(x=>x.ph);
    if(!it.length)toast('لم يسجّل أي معلم بعد');else phPreview(it,'تسجيل المعلمين')}catch(e){toast(String(e.message||e))}pl.disabled=false};
}

/* ============ قراءة الجدول ============ */
function csvParse(t){const out=[];let row=[],c='',q=false;t=t.replace(/^﻿/,'');
  for(let i=0;i<t.length;i++){const ch=t[i];if(q){if(ch==='"'){if(t[i+1]==='"'){c+='"';i++}else q=false}else c+=ch}
    else if(ch==='"')q=true;else if(ch===','||ch==='\t'||ch===';'){row.push(c);c=''}else if(ch==='\n'||ch==='\r'){if(ch==='\r'&&t[i+1]==='\n')i++;row.push(c);out.push(row);row=[];c=''}else c+=ch}
  if(c||row.length){row.push(c);out.push(row)}return out}
const normAr=s=>String(s||'').trim().replace(/[إأآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/\s+/g,' ');
function dayIdx(v){const s=normAr(v);const n=parseInt(s,10);if(n>=1&&n<=5&&/^\d+$/.test(s))return n-1;
  const names=['احد','اثنين','ثلاثاء','اربعاء','خميس'];for(let i=0;i<5;i++)if(s.replace(/^ال/,'').includes(names[i].replace(/ه$/,'')))return i;
  if(s.includes('ثلاث'))return 2;if(s.includes('ربع'))return 3;return -1}
function parseAOA(aoa){
  const hi=aoa.findIndex(r=>r&&r.some(c=>normAr(c).includes('معلم'))&&r.some(c=>/صف|فصل/.test(normAr(c))));
  if(hi<0)throw new Error('لم أجد صف العناوين (اليوم، الحصة، الصف، المعلم…). استخدم القالب أو انسخ الجدول مع صف العناوين.');
  const H=aoa[hi].map(normAr);const col=(...ks)=>H.findIndex(h=>ks.some(k=>h.includes(k)));
  const cD=col('يوم'),cP=col('حصه','حصة'),cC=col('صف','فصل'),cT=col('معلم'),cPh=col('جوال','هاتف','رقم','موبايل'),cL=col('رابط','teams','link'),cLs=col('عنوان الدرس','درس'),cSb=col('ماده');
  if([cD,cP,cC,cT].some(x=>x<0))throw new Error('الأعمدة الأساسية ناقصة: اليوم، الحصة، الصف، المعلم');
  const rows=[];let bad=0;const seen=new Set();
  aoa.slice(hi+1).forEach(r=>{if(!r||r.every(c=>String(c).trim()===''))return;const d=dayIdx(r[cD]);const p=parseInt(String(r[cP]).replace(/[٠-٩]/g,x=>'٠١٢٣٤٥٦٧٨٩'.indexOf(x)),10);
    const c=String(r[cC]||'').trim(),t=String(r[cT]||'').trim().replace(/^(ال)?(استاذ|أستاذ)\s*[/.:]?\s*|^أ\s*[/.]\s*/,'');
    if(d<0||!(p>=1&&p<=7)||!c||!t){bad++;return}
    const key=d+'|'+p+'|'+c;if(seen.has(key))return;seen.add(key);
    const les=String((cLs>=0&&r[cLs])||(cSb>=0&&r[cSb])||'').replace(/\s+/g,' ').trim().slice(0,90);
    let l=cL>=0?String(r[cL]||'').trim():'';if(l&&!/^https?:\/\//i.test(l))l='';
    const o={d,p,c,t,ph:cPh>=0?String(r[cPh]||'').trim():'',l};if(les)o.s=les;rows.push(o)});
  if(!rows.length)throw new Error('لم تُقرأ أي حصة صالحة');
  return{rows,bad}}
function textToAOA(txt){txt=txt.replace(/^﻿/,'');if(txt.includes('\t'))return txt.split(/\r?\n/).map(l=>l.split('\t'));return csvParse(txt)}
async function fileToAOA(f){const isCSV=/\.csv$|\.txt$/i.test(f.name)||/text\//.test(f.type);
  if(isCSV){const txt=await f.text();return window.XLSX?XLSX.utils.sheet_to_json(XLSX.read(txt,{type:'string'}).Sheets[XLSX.read(txt,{type:'string'}).SheetNames[0]],{header:1,defval:''}):textToAOA(txt)}
  if(!window.XLSX)throw new Error('تعذّر تحميل قارئ Excel، احفظ الملف CSV أو الصق الجدول');
  const wb=XLSX.read(await f.arrayBuffer(),{type:'array'});return XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,defval:'',raw:false})}
/* تحديث الجدول (مثل الخطة الأسبوعية من مدرستي) دون فقد الجوالات والروابط المحفوظة */
function keepOld(rows){if(S.demo||!S.rows.length)return 0;const nk=s=>normAr(s).replace(/\s/g,'');
  const ph={},lk={},lk2={};S.rows.forEach(r=>{if(r.ph)ph[nk(r.t)]=r.ph;if(r.l){lk[r.c+'|'+nk(r.t)]=r.l;lk2[r.d+'|'+r.p+'|'+r.c]=r.l}});
  let n=0;rows.forEach(r=>{const t=nk(r.t);if(!r.ph&&ph[t]){r.ph=ph[t];n++}if(!r.l){const l=lk[r.c+'|'+t]||lk2[r.d+'|'+r.p+'|'+r.c];if(l){r.l=l;n++}}});return n}
function applyRows(res){
  const kept=keepOld(res.rows);
  if(S.demo){S.marks={};S.sent={};S.settings.school=S.settings.school.includes('تجريبية')?'اسم مدرستك':S.settings.school;S.settings.mgr='';S.settings.mgrPh='';S.settings.pin='';S.settings.fpin='';S.settings.fols=[]}
  S.rows=res.rows;S.demo=false;save();V.date=null;V.p=null;render();
  toast(`حُمّل ${res.rows.length} حصة`+(kept?` · احتُفظ بالجوالات والروابط السابقة`:'')+(res.bad?` · تُجوهل ${res.bad} سطر غير مكتمل`:''))}
async function readSchedule(f){try{applyRows(parseAOA(await fileToAOA(f)))}catch(e){toast(String(e.message||'تعذّرت قراءة الملف'))}}
function readPasted(txt){try{applyRows(parseAOA(textToAOA(txt)))}catch(e){toast(String(e.message||e))}}

/* ---- عدة متابعين ---- */
function folRowHTML(f){f=f||{name:'',periods:[]};return `<div class="folrow"><div class="top-r"><input class="fname" placeholder="اسم المتابع" value="${esc(f.name)}" aria-label="اسم المتابع"><input class="fph" placeholder="جواله (للتنبيه)" dir="ltr" inputmode="tel" value="${esc(f.ph||'')}" aria-label="جوال المتابع" style="max-width:150px"><button class="btn danger" type="button" data-delfol>حذف</button></div>
  <div class="pers" aria-label="الحصص المسندة">${[1,2,3,4,5,6,7].map(p=>`<label><input type="checkbox" value="${p}" ${f.periods&&f.periods.includes(p)?'checked':''}>${p}</label>`).join('')}</div></div>`}
function folProgressHTML(date){const fols=S.settings.fols||[];if(!fols.length||isFol())return'';const d=wd(date);
  const rowsD=S.rows.filter(r=>r.d===d&&r.l);
  const items=fols.map(f=>{const per=f.periods&&f.periods.length?f.periods:[1,2,3,4,5,6,7];const mine=rowsD.filter(r=>per.includes(r.p));
    const done=mine.filter(r=>{const m=S.marks[mk(date,r.p,r.c)];return m&&m.by===f.name}).length;return{f,n:mine.length,done,pct:mine.length?Math.round(done/mine.length*100):0}});
  return `<div class="section"><h3>إنجاز المتابعين</h3><div class="tbl"><table class="num"><thead><tr><th>المتابع</th><th>حصصه المسندة</th><th>رصدها</th><th>الإنجاز</th></tr></thead><tbody>
   ${items.map(x=>`<tr><td>${esc(x.f.name)}</td><td class="c">${x.n}</td><td class="c">${x.done}</td><td><div class="mini"><i class="ok" style="width:${x.pct}%"></i></div> <span class="small">${x.pct}%</span></td></tr>`).join('')}
   </tbody></table></div></div>`}

/* ---- التذكير الجماعي ---- */
function bulkTargets(list){return list.filter(r=>{const k=mk(V.date,r.p,r.c);const m=S.marks[k];return normPhone(r.ph)&&!S.sent[k]&&(!m||m.st!=='ok')})}
function openBulk(){const list=bulkTargets(rowsFor(V.date,V.p));if(!list.length){toast('لا يوجد من يحتاج تذكيرًا');return}
  const el=document.createElement('div');el.className='sheet';
  el.innerHTML=`<div role="dialog" aria-label="تذكير جماعي"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><h2 style="font-size:18px">تذكير جماعي · الحصة ${V.p}</h2><button class="btn" data-x>إغلاق</button></div>
   <p class="small muted" style="margin:0">${apiOn()?'يُرسل التذكير مباشرة عبر واتساب الرسمي دون فتح واتساب.':'اضغط «إرسال» لكل معلم، فيفتح واتساب برسالة جاهزة. بعد الإرسال ارجع هنا للمعلم التالي.'}</p>
   <div style="display:grid;gap:8px">${list.map(r=>{const k=mk(V.date,r.p,r.c);const m=S.marks[k];return `<div class="bulk-row"><div><b>${esc(r.c)}</b> · الأستاذ/ ${esc(r.t)} <span class="pill ${m?m.st:''}">${m?ST[m.st]:'لم يُرصد'}</span></div>
     ${apiOn()?`<button class="btn wa hot" data-apib="${esc(k)}" type="button">${IC.wa} إرسال</button>`:`<a class="btn wa hot" data-bulk="${esc(k)}" href="${esc(waUrl(r.ph,remindText(r,V.date)))}" target="_blank" rel="noopener">${IC.wa} إرسال</a>`}</div>`}).join('')}</div>
   ${apiOn()?`<div><button class="btn primary" data-apiall type="button">إرسال للجميع الآن (${list.length})</button></div>`:''}</div>`;
  el.addEventListener('click',e=>{if(e.target===el||e.target.closest('[data-x]')){el.remove();render();return}
    const ab=e.target.closest('[data-apib]');if(ab){apiRemind(ab.dataset.apib,ab).then(ok=>{if(ok)ab.outerHTML=`<span class="pill ok">✓ أُرسل ${S.sent[ab.dataset.apib]}</span>`});return}
    const aa=e.target.closest('[data-apiall]');if(aa){aa.disabled=true;(async()=>{for(const b of [...el.querySelectorAll('[data-apib]')]){const k=b.dataset.apib;if(await apiRemind(k,b))b.outerHTML=`<span class="pill ok">✓ أُرسل ${S.sent[k]}</span>`}aa.textContent='اكتمل الإرسال'})();return}
    const a=e.target.closest('[data-bulk]');if(a){const k=a.dataset.bulk;S.sent[k]=hm();markSync(k);save();setTimeout(()=>{a.outerHTML=`<span class="pill ok">✓ أُرسل ${S.sent[k]}</span>`},60)}});
  document.body.append(el)}

/* ---- معالج البداية ---- */
let WZ=null;
function openWizard(){WZ={step:1,school:'',mgr:'',mgrPh:'',rows:null,bad:0,pin:'',fpin:'',fols:'',sync:false,err:''};drawWizard()}
function drawWizard(){document.querySelectorAll('.sheet.wz').forEach(x=>x.remove());const w=WZ;const el=document.createElement('div');el.className='sheet wz';
  const steps=`<div class="wiz-steps">${[1,2,3].map(i=>`<i class="${i<=w.step?'on':''}"></i>`).join('')}</div>`;
  let body='';
  if(w.step===1)body=`<h2 style="font-size:19px">١. بيانات المدرسة</h2>
    <label class="f">اسم المدرسة<input id="wSchool" value="${esc(w.school)}"></label>
    <label class="f">اسم المدير<input id="wMgr" value="${esc(w.mgr)}"></label>
    <label class="f">جوال المدير (لإرسال التقارير)<input id="wPh" dir="ltr" inputmode="tel" value="${esc(w.mgrPh)}" placeholder="05xxxxxxxx"></label>`;
  if(w.step===2)body=`<h2 style="font-size:19px">٢. جدول الحصص</h2>
    <p class="small muted" style="margin:0">الأعمدة: اليوم، الحصة (1–7)، الصف، المعلم، الجوال، رابط Teams (اختياري).</p>
    <div class="bar-row" style="margin:0"><button class="btn" id="wTpl" type="button">${IC.dl} تنزيل القالب</button><label class="btn primary" for="wFile">${IC.up} اختيار ملف Excel أو CSV</label><input type="file" id="wFile" accept=".xlsx,.xls,.csv" hidden></div>
    <textarea class="pastebox" id="wPaste" placeholder="أو انسخ الجدول من Excel أو منصة مدرستي (مع صف العناوين) والصقه هنا"></textarea>
    <div class="small" id="wRows">${w.rows?`✅ قُرئت ${w.rows.length} حصة لـ ${new Set(w.rows.map(r=>r.t)).size} معلم${w.bad?` · تُجوهل ${w.bad} سطر`:''}`:''}</div>`;
  if(w.step===3)body=`<h2 style="font-size:19px">٣. الرموز والمتابعون</h2>
    <label class="f">رمز دخول المدير (4 أرقام على الأقل)<input id="wPin" inputmode="numeric" value="${esc(w.pin)}" placeholder="مثل 4826"></label>
    <label class="f">رمز المتابعين (اختياري)<input id="wFpin" inputmode="numeric" value="${esc(w.fpin)}" placeholder="مثل 7391"></label>
    <label class="f">أسماء المتابعين (اختياري، تفصل بينها بفاصلة)<input id="wFols" value="${esc(w.fols)}" placeholder="مثل: سعد، خالد"></label>
    <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="wSync" ${w.sync?'checked':''}> تفعيل المزامنة بين الأجهزة الآن (يحتاج إنترنت)</label>`;
  el.innerHTML=`<div role="dialog" aria-label="معالج البداية"><div style="display:flex;justify-content:space-between;align-items:center"><b>ابدأ مدرستك</b><button class="btn" data-x>إغلاق</button></div>${steps}${body}
    <p class="small" id="wErr" style="color:var(--bad);margin:0">${esc(w.err)}</p>
    <div class="bar-row" style="margin:0;justify-content:space-between">${w.step>1?'<button class="btn" id="wBack">السابق</button>':'<span></span>'}<button class="btn primary" id="wNext">${w.step<3?'التالي':'إنهاء والبدء'}</button></div></div>`;
  document.body.append(el);
  el.addEventListener('click',e=>{if(e.target===el||e.target.closest('[data-x]'))el.remove()});
  const keep=()=>{if(w.step===1){w.school=$('#wSchool').value.trim();w.mgr=$('#wMgr').value.trim();w.mgrPh=$('#wPh').value.trim()}
    if(w.step===3){w.pin=$('#wPin').value.trim();w.fpin=$('#wFpin').value.trim();w.fols=$('#wFols').value;w.sync=$('#wSync').checked}};
  if(w.step===2){$('#wTpl').onclick=()=>saveFile('قالب-جدول-راصد.csv',tplCSV(),'text/csv');
    const got=(res)=>{w.rows=res.rows;w.bad=res.bad;w.err='';drawWizard()},bad=(e)=>{w.err=String(e.message||e);drawWizard()};
    $('#wFile').onchange=async e=>{const f=e.target.files[0];if(f)try{got(parseAOA(await fileToAOA(f)))}catch(x){bad(x)}};
    $('#wPaste').addEventListener('paste',()=>setTimeout(()=>{const v=$('#wPaste').value;if(v.trim())try{got(parseAOA(textToAOA(v)))}catch(x){bad(x)}},30))}
  const back=$('#wBack');if(back)back.onclick=()=>{keep();w.step--;w.err='';drawWizard()};
  $('#wNext').onclick=async()=>{keep();
    if(w.step===1&&!w.school){w.err='اكتب اسم المدرسة';return drawWizard()}
    if(w.step===2&&!w.rows){const v=$('#wPaste').value;if(v.trim()){try{const r=parseAOA(textToAOA(v));w.rows=r.rows;w.bad=r.bad}catch(x){w.err=String(x.message||x);return drawWizard()}}else{w.err='ارفع الجدول أو الصقه أولًا';return drawWizard()}}
    if(w.step<3){w.step++;w.err='';return drawWizard()}
    if(w.pin.length<4){w.err='رمز المدير 4 أرقام على الأقل';return drawWizard()}
    if(w.fpin&&w.fpin===w.pin){w.err='رمز المتابعين يجب أن يختلف عن رمز المدير';return drawWizard()}
    const fols=w.fols.split(/[،,]/).map(x=>x.trim()).filter(Boolean).map(name=>({name,periods:[]}));
    S={demo:false,settings:{school:w.school,mgr:w.mgr,mgrPh:w.mgrPh,pin:w.pin,fpin:w.fpin,fols,times:DEF_TIMES.map(x=>x.slice())},rows:w.rows,marks:{},sent:{},auto:{on:false,sound:true,skip:[],sk:[]},pend:{}};
    save();store.sset('rl-role','mgr');el.remove();V.date=null;V.p=null;V.tab='now';render();toast('تم إعداد المدرسة');
    if(w.sync)enableSync()}}

/* ---- التثبيت كتطبيق ---- */
const PWA=('serviceWorker' in navigator)&&location.protocol==='https:'&&!EXT&&/(wasl\.uk|github\.io)$/.test(location.hostname);
let DEFER=null;
if(PWA){navigator.serviceWorker.register('sw.js').catch(()=>{});
  addEventListener('beforeinstallprompt',e=>{e.preventDefault();DEFER=e;if(!needLock())render()});
  addEventListener('appinstalled',()=>{DEFER=null;toast('ثُبّت راصد على جهازك')})}
const IOS=/iphone|ipad|ipod/i.test(navigator.userAgent)&&!navigator.standalone;
function installBar(){if(!PWA)return'';
  if(DEFER)return `<div class="demo-bar"><span>📲 ثبّت راصد كتطبيق على جهازك ليفتح بضغطة.</span><button class="btn" id="instB">تثبيت</button></div>`;
  if(IOS&&!store.get('rl-ios'))return `<div class="demo-bar"><span>📲 للتثبيت على الآيفون: زر المشاركة ← «إضافة إلى الشاشة الرئيسية».</span><button class="btn" id="iosX">حسنًا</button></div>`;
  return''}



/* ============ تقرير الأسبوع للطباعة ============ */
function weekHTML(W){const s=S.settings;
  return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${W.title} – ${esc(s.school)}</title>
<style>body{font-family:Tahoma,"Segoe UI",sans-serif;margin:32px;color:#15211d}h1{font-size:20px;margin:0}p{color:#5a6964}table{border-collapse:collapse;width:100%;margin-top:14px;font-size:13px}
th,td{border:1px solid #d5e3e2;padding:6px 10px;text-align:right}th{background:#e4f2f1}.k{display:flex;gap:24px;margin:16px 0}.k b{display:block;font-size:22px}.bad{color:#b0281f}
button{padding:8px 16px;margin-top:16px}@media print{button{display:none}body{margin:12mm}}</style></head><body>
${logoTag()}<h1>${W.title} لحضور المعلمين – ${esc(s.school)}</h1><p>${esc(W.span)}</p>
<div class="k"><div><b>${W.pct}%</b>نسبة الحضور</div><div><b>${W.T.ok}</b>حاضر</div><div><b>${W.T.late}</b>متأخر</div><div class="bad"><b>${W.T.bad}</b>غائب</div></div>
<table><tr><th>المعلم</th><th>مرصودة</th><th>حاضر</th><th>متأخر</th><th>غائب</th><th>النسبة</th><th>مواضع الغياب</th></tr>
${W.teachers.map(o=>`<tr><td>الأستاذ/ ${esc(o.t)}</td><td>${o.n}</td><td>${o.ok}</td><td>${o.late}</td><td class="${o.bad?'bad':''}">${o.bad}</td><td>${o.pct}%</td><td>${esc(o.list.join('، '))}</td></tr>`).join('')}</table>
<p style="margin-top:24px">المدير: الأستاذ/ ${esc(s.mgr||'')} &nbsp;&nbsp; التوقيع: ............</p>
<div style="margin-top:28px;font-size:12px;color:#5a6964;border-top:1px solid #d5e3e2;padding-top:8px">راصد المبسّط · إعداد وتطوير: عبدالمجيد السيد · 0561955430</div>
<button onclick="print()">طباعة / حفظ PDF</button></body></html>`}

async function dayHTML(date){const R=dayReport(date);const s=S.settings;let res={};
  if(EXT)res=(await chrome.storage.local.get('res:'+date))['res:'+date]||{};
  const items=[...R.bad.map(r=>({r,st:'bad'})),...R.late.map(r=>({r,st:'late'}))].sort((a,b)=>a.r.p-b.r.p);const ids=[];
  items.forEach(it=>{const a=res[mk(date,it.r.p,it.r.c)];it.sh=(a&&a.checks||[]).filter(c=>c.img);it.sh.forEach(c=>ids.push('img:'+c.img))});
  const imgs=EXT&&ids.length?await chrome.storage.local.get(ids):{};
  return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>تقرير اليوم – ${esc(s.school)} – ${date}</title>
<style>body{font-family:Tahoma,"Segoe UI",sans-serif;margin:32px;color:#15211d}h1{font-size:20px;margin:0}p{color:#5a6964}table{border-collapse:collapse;width:100%;margin-top:14px;font-size:13px}
th,td{border:1px solid #d5e3e2;padding:6px 10px;text-align:right;vertical-align:top}th{background:#e4f2f1}.k{display:flex;gap:24px;margin:16px 0}.k b{display:block;font-size:22px}.bad{color:#b0281f}.late{color:#a86200}
td img{width:260px;display:block;margin:4px 0;border:1px solid #d5e3e2}.f{margin-top:28px;font-size:12px;color:#5a6964;border-top:1px solid #d5e3e2;padding-top:8px}button{padding:8px 16px;margin-top:16px}@media print{button{display:none}body{margin:10mm}tr{page-break-inside:avoid}}</style></head><body>
${logoTag()}<h1>تقرير حضور المعلمين – ${esc(s.school)}</h1><p>${DAYS[wd(date)]||''} ${fmtDate(date)}</p>
<div class="k"><div><b>${R.pct}%</b>نسبة الحضور</div><div><b>${R.t.ok}</b>حاضر</div><div class="late"><b>${R.t.late}</b>متأخر</div><div class="bad"><b>${R.t.bad}</b>غائب</div><div><b>${R.t.un}</b>لم يُرصد</div></div>
${items.length?`<table><tr><th>الحصة</th><th>الصف</th><th>المعلم</th><th>الحالة</th><th>الوقت</th><th>لقطات الفحص</th></tr>
${items.map(it=>{const m=S.marks[mk(date,it.r.p,it.r.c)]||{};return `<tr><td>${it.r.p}</td><td>${esc(it.r.c)}</td><td>الأستاذ/ ${esc(it.r.t)}</td><td class="${it.st}">${ST[it.st]}</td><td>${esc(m.at||'')}</td><td>${it.sh.map(c=>imgs['img:'+c.img]?`<div>فحص ${c.n} – ${esc(c.at)}<img src="${imgs['img:'+c.img]}" alt=""></div>`:'').join('')||'—'}</td></tr>`}).join('')}</table>`:'<p>حضور كامل في كل الحصص المرصودة.</p>'}
<p style="margin-top:24px">المدير: الأستاذ/ ${esc(s.mgr||'')} &nbsp;&nbsp; التوقيع: ............</p>
<div class="f">راصد المبسّط · إعداد وتطوير: عبدالمجيد السيد · 0561955430</div>
<button onclick="print()">طباعة / حفظ PDF</button></body></html>`}

/* ================= راصد v2: الجاهزية، نصوص الرسائل، الشعار، روابط Teams من التقويم، الوضع السريع، المؤشرات، التصدير، الأسعار والطلبات ================= */
/* ---- نصوص الرسائل القابلة للتعديل ---- */
const TPLD={
 rem:'الأستاذ/ {الاسم}\nالسلام عليكم ورحمة الله وبركاته\nحصتك ({الحصة}) للصف {الصف} بدأت الساعة {الوقت}، نأمل الدخول إلى الحصة الافتراضية الآن.\nرابط الحصة: {الرابط}\nشاكرين تعاونكم\n{المدرسة}',
 pre:'الأستاذ/ {الاسم}\nالسلام عليكم ورحمة الله وبركاته\nتذكير بحصتك ({الحصة}) للصف {الصف} الساعة {الوقت}.\nرابط الحصة: {الرابط}\nشاكرين تعاونكم\n{المدرسة}',
 esc:'تنبيه متابعة – {المدرسة}\nالأستاذ/ {الاسم} لم يدخل الحصة ({الحصة}) للصف {الصف} حتى الساعة {الوقت}.',
 thanks:'الأستاذ/ {الاسم}\nالسلام عليكم ورحمة الله وبركاته\nنشكر لكم انضباطكم في الحصص الافتراضية، فقد بلغت نسبة حضوركم {النسبة}% هذا الشهر.\nبارك الله في جهودكم\n{المدرسة}',
 prep:'الأستاذ/ {الاسم}\nالسلام عليكم ورحمة الله وبركاته\nحصتك ({الحصة}) للصف {الصف} اليوم لم تُحضَّر بعد في منصة مدرستي، نأمل تحضيرها قبل موعدها الساعة {الوقت}.\nشاكرين تعاونكم\n{المدرسة}',
 nudge:'الأستاذ/ {الاسم}\nالسلام عليكم ورحمة الله وبركاته\nنود التذكير بأهمية الدخول إلى الحصص الافتراضية في وقتها، فقد سُجّل هذا الشهر تأخر ({التأخر}) وغياب ({الغياب}).\nشاكرين تعاونكم\n{المدرسة}'};
const TPLN={rem:'تذكير المعلم عند عدم دخوله',pre:'تذكير قبل الحصة',esc:'تنبيه المتابع/المدير',thanks:'رسالة شكر للمعلم',nudge:'تنبيه ودّي للمعلم',prep:'تذكير بتحضير الحصة في مدرستي'};
const TPL_BAN=/المحترم|سعادة|لطيف|الرصد الآلي|آلي|آليًا|اليا|آليا/;
const tplOf=k=>((S.settings.tpl||{})[k])||TPLD[k];
function fillTpl(t,v){let s=String(t);const map={'الاسم':v.name,'الحصة':v.period,'الصف':v.class,'الوقت':v.time,'الرابط':v.link,'المدرسة':v.school,'النسبة':v.pct,'التأخر':v.late,'الغياب':v.bad};
  s=s.split('\n').filter(line=>!(/\{الرابط\}/.test(line)&&!v.link)).join('\n');
  return s.replace(/\{([^{}]+)\}/g,(m,k)=>k in map?String(map[k]??''):m)}
function tplCheck(k,t){t=String(t||'').trim();if(!t)return'النص فارغ';if(TPL_BAN.test(t))return'لا تُستخدم الألقاب (المحترم، سعادة، لطيف) ولا يُذكر أسلوب الفحص';
  if(['rem','pre','thanks','nudge','prep'].includes(k)&&!/^الأستاذ\/ \{الاسم\}/.test(t))return'رسالة المعلم تبدأ بـ «الأستاذ/ {الاسم}»';if(t.length>900)return'النص طويل';return''}
function tplHTML(){if(isFol())return'';return `<div class="section"><h3>٨. نصوص الرسائل وشعار التقارير</h3><div class="card" style="display:grid;gap:12px">
  <p class="small muted" style="margin:0">المتغيرات: {الاسم} {الحصة} {الصف} {الوقت} {الرابط} {المدرسة} {النسبة} {التأخر} {الغياب}. سطر الرابط يُحذف تلقائيًا إن لم يكن للحصة رابط.</p>
  ${Object.keys(TPLD).map(k=>`<label class="f">${TPLN[k]}<textarea class="pastebox tplT" data-k="${k}" style="min-height:${k==='esc'?70:120}px">${esc(tplOf(k))}</textarea></label>`).join('')}
  <div class="bar-row" style="margin:0"><button class="btn primary" id="tplSave" type="button">حفظ النصوص</button><button class="btn" id="tplReset" type="button">استعادة الافتراضي</button></div>
  <div style="display:grid;gap:8px;border-top:1px solid var(--line);padding-top:12px"><b>شعار المدرسة في التقارير</b>
   <div class="bar-row" style="margin:0">${S.settings.logo?`<img src="${S.settings.logo}" alt="الشعار" style="height:48px;border-radius:8px;background:#fff;padding:4px">`:''}<label class="btn" for="logoF">${IC.up} ${S.settings.logo?'تغيير الشعار':'رفع الشعار'}</label><input type="file" id="logoF" accept="image/*" hidden>${S.settings.logo?'<button class="btn danger" id="logoX" type="button">حذف</button>':''}</div></div>
 </div></div>`}
function bindTpl(){const sv=$('#tplSave');if(sv)sv.onclick=()=>{const o={};for(const ta of document.querySelectorAll('.tplT')){const k=ta.dataset.k,v=ta.value.trim();const e=tplCheck(k,v);if(e){toast(TPLN[k]+': '+e);ta.focus();return}if(v!==TPLD[k])o[k]=v}
   S.settings.tpl=o;save();toast('حُفظت النصوص')};
  const rs=$('#tplReset');if(rs)rs.onclick=()=>{S.settings.tpl={};save();render();toast('عادت النصوص الافتراضية')};
  const lf=$('#logoF');if(lf)lf.onchange=()=>{const f=lf.files[0];if(!f)return;const img=new Image();img.onload=()=>{const c=document.createElement('canvas');const sc=Math.min(1,160/Math.max(img.width,img.height));c.width=Math.round(img.width*sc);c.height=Math.round(img.height*sc);
    c.getContext('2d').drawImage(img,0,0,c.width,c.height);S.settings.logo=c.toDataURL('image/png');save();render();toast('حُفظ الشعار')};img.src=URL.createObjectURL(f)};
  const lx=$('#logoX');if(lx)lx.onclick=()=>{delete S.settings.logo;save();render()}}
const logoTag=()=>S.settings.logo?`<img src="${S.settings.logo}" alt="" style="height:56px;float:left;margin-inline-start:12px">`:'';

/* ---- فحص الجاهزية ---- */
function readyItems(){const s=S.settings,d=wd(today()),st=phStats();const today_=S.rows.filter(r=>r.d===d);const noL=S.rows.filter(r=>!r.l).length;
  const it=[];const add=(ok,title,detail,fix)=>it.push({ok,title,detail,fix});
  add(S.demo?0:2,'جدول الحصص',S.demo?'تعرض المدرسة التجريبية؛ ارفع جدولك أو اسحبه من مدرستي':`${S.rows.length} حصة لـ ${st.T.length} معلم`,'sched');
  add(!st.miss.length?2:st.miss.length<=3?1:0,'جوالات المعلمين',st.miss.length?`ينقص ${st.miss.length} رقم`:'مكتملة','#phPaste');
  add(!noL?2:noL<=S.rows.length*0.1?1:0,'روابط Teams',noL?`${noL} حصة بلا رابط${d>=0?` (اليوم ${today_.filter(r=>!r.l).length})`:''}`:'مكتملة','#icsF');
  add(s.mgrPh?2:0,'جوال المدير',s.mgrPh?'موجود':'أضفه لاستقبال التقارير والتنبيهات','#s-school');
  add(s.pin?2:1,'رمز دخول المدير',s.pin?'مضبوط':'بدون رمز: أي شخص يفتح الجهاز يرى الرصد','#s-school');
  if((s.fols||[]).length)add(S.sync?2:0,'المزامنة مع المتابعين',S.sync?'مفعّلة':'لديك متابعون والمزامنة غير مفعّلة','#syncOn,#syncNowB');
  const via=(S.auto.wa&&S.auto.wa.via)||'web';
  if(via==='api')add(SENDCFG&&SENDCFG.ok&&(SENDCFG.wa.provider||SENDCFG.sms.provider)?2:0,'الإرسال من الخادم',SENDCFG&&SENDCFG.ok?((SENDCFG.wa.provider||'')+' '+(SENDCFG.sms.provider||'')).trim()||'لم يُضبط مزوّد':'جارٍ التحقق…','#viaSave');
  else add(EXT?(WATEST&&WATEST.ok?2:1):1,'الإرسال',EXT?(WATEST&&WATEST.ok?'واتساب ويب يعمل':'جرّب «رسالة اختبار للمدير» للتأكد من واتساب ويب'):'يدويًا عبر واتساب (الإرسال الآلي يحتاج الإضافة أو الخادم)','#waTest,#viaSave');
  add(EXT?2:1,'إضافة راصد الآلي',EXT?'مثبتة':'غير مثبتة على هذا الجهاز (للفحص الآلي والسحب من مدرستي)','dl');
  if(EXT)add(!S.auto.on?1:(HB&&HB.err?0:2),'الفحص الآلي',!S.auto.on?'متوقف':(HB?`آخر فحص ${HB.at}${HB.err?' – '+HB.err:''}`:'مفعّل، لم يبدأ بعد اليوم'),'#autoOn');
  const p=curPlan(),dl=daysLeft();add(p==='free'?1:(dl!=null&&dl<=7?1:2),'الباقة',PLANS[p]+(S.sync&&dl!=null&&p!=='free'?` · متبقٍ ${dl} يوم`:''),'#licIn');
  return it}
function readyHTML(){if(isFol())return'';const it=readyItems();const bad=it.filter(x=>x.ok===0).length,warn=it.filter(x=>x.ok===1).length;
  const ic=['❌','⚠️','✅'];
  return `<div class="section"><h3>فحص الجاهزية ${bad?`<span class="pill bad">${bad} يحتاج إصلاح</span>`:warn?`<span class="pill late">${warn} تنبيه</span>`:'<span class="pill ok">جاهز</span>'}</h3><div class="card" style="display:grid;gap:6px">
   ${it.map(x=>`<div style="display:flex;gap:10px;align-items:center;justify-content:space-between;background:var(--surface);border-radius:10px;padding:8px 10px"><span>${ic[x.ok]} <b>${x.title}</b> <span class="small muted">· ${esc(x.detail)}</span></span>${x.ok<2?(x.fix==='dl'?`<a class="btn" href="https://rased-lite.wasl.uk/rased-auto.zip" target="_blank" rel="noopener">تنزيل</a>`:`<button class="btn" type="button" data-fix="${esc(x.fix)}">إصلاح</button>`):''}</div>`).join('')}
  </div></div>`}
document.addEventListener('click',e=>{const b=e.target.closest('[data-fix]');if(!b)return;const f=b.dataset.fix;
  const go=sel=>{const el=document.querySelector(sel);if(!el)return false;const sec=el.closest('.section');if(sec&&sec.classList.contains('closed'))sec.querySelector('.fold-h').click();setTimeout(()=>{el.scrollIntoView({behavior:'smooth',block:'center'});try{el.focus()}catch(_){}},60);return true};
  if(f==='sched'){go('#drop');return}if(f==='#viaSave'&&((S.auto.wa||{}).via)!=='api'&&S.sync&&proOK()){S.auto.wa=Object.assign({},S.auto.wa,{via:'api'});save();render();setTimeout(()=>go('#viaSave'),80);return}
  for(const s of f.split(','))if(go(s))return;toast('القسم غير متاح في هذا الجهاز')});

/* ---- تقرير الصباح ---- */
function mornText(date){const d=wd(date);if(d<0)return'';const L=S.rows.filter(r=>r.d===d);const noL=L.filter(r=>!r.l);const T=[...new Set(L.map(r=>r.t))];const noP=T.filter(t=>!cleanPh(phoneOf(t)));
  const lines=[`☀️ جاهزية اليوم – ${S.settings.school}`,`${DAYS[d]} ${fmtDate(date)}`,'',`📚 الحصص: ${L.length} · المعلمون: ${T.length}`];
  if(noL.length){lines.push('',`🔗 حصص بلا رابط (${noL.length}):`);noL.sort((a,b)=>a.p-b.p).slice(0,15).forEach(r=>lines.push(`• الحصة ${r.p} – ${r.c} – الأستاذ/ ${r.t}`));if(noL.length>15)lines.push('• …')}
  const MD=dayOf_(date);if(MD){lines.push('',`📅 من مدرستي: متزامنة ${MD.sum.sync} · غير متزامنة ${MD.sum.async} · لم تُحضَّر ${MD.sum.unprep}`);if(MD.un.length){MD.un.slice().sort((a,b)=>a.p-b.p).slice(0,12).forEach(x=>lines.push(`• الحصة ${x.p} – ${x.c} – الأستاذ/ ${x.t}`));if(MD.un.length>12)lines.push('• …')}}
  if(noP.length){lines.push('',`📵 معلمون بلا جوال (${noP.length}):`);noP.slice(0,10).forEach(t=>lines.push(`• الأستاذ/ ${t}`))}
  if(!noL.length&&!noP.length)lines.push('','✅ كل الحصص لها روابط وكل المعلمين لهم جوالات.');
  return lines.join('\n')}

/* ---- مؤشرات الأسبوع ---- */
function weekInsights(W){const prev=weekData(addD(W.days[0],-7));const per={},day={};
  W.days.forEach(ds=>{const k=wd(ds);if(k<0)return;S.rows.filter(r=>r.d===k).forEach(r=>{const m=S.marks[mk(ds,r.p,r.c)];if(!m||m.st==='ok')return;per[r.p]=(per[r.p]||0)+1;day[k]=(day[k]||0)+(m.st==='bad'?1:0)})});
  const tp=Object.entries(per).sort((a,b)=>b[1]-a[1]).slice(0,3),td=Object.entries(day).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]).slice(0,2);
  const pm=prev.T.ok+prev.T.late+prev.T.bad,delta=pm?W.pct-prev.pct:null;
  const lines=[];if(delta!=null)lines.push(`${delta>=0?'▲':'▼'} ${Math.abs(delta)}% عن الأسبوع الماضي (${prev.pct}%)`);
  if(tp.length)lines.push('أكثر الحصص تأخرًا/غيابًا: '+tp.map(([p,n])=>`الحصة ${p} (${n})`).join('، '));
  if(td.length)lines.push('أكثر الأيام غيابًا: '+td.map(([d,n])=>`${DAYS[d]} (${n})`).join('، '));
  return{delta,prev,tp,td,lines}}
function insightsHTML(W){const I=weekInsights(W);if(!I.lines.length)return'';
  return `<div class="section"><h3>مؤشرات الأسبوع</h3><div class="card" style="display:grid;gap:6px">${I.delta!=null?`<div style="font-size:18px;font-weight:700;color:${I.delta>=0?'var(--ok)':'var(--bad)'}">${I.delta>=0?'▲':'▼'} ${Math.abs(I.delta)}% <span class="small muted" style="font-weight:400">عن الأسبوع الماضي (${I.prev.pct}%)</span></div>`:''}
   ${I.tp.length?`<div class="small">⏱ أكثر الحصص تأخرًا أو غيابًا: <b>${I.tp.map(([p,n])=>`الحصة ${p} (${n})`).join('، ')}</b></div>`:''}${I.td.length?`<div class="small">❌ أكثر الأيام غيابًا: <b>${I.td.map(([d,n])=>`${DAYS[d]} (${n})`).join('، ')}</b></div>`:''}</div></div>`}
function weekRepText(date){const W=weekData(date);const I=weekInsights(W);return W.text+(I.lines.length?'\n\n📈 مؤشرات:\n'+I.lines.map(x=>'• '+x).join('\n'):'')}

/* ---- تصدير Excel ---- */
function exportXLSX(kind){if(!window.XLSX){toast('قارئ Excel غير متاح الآن');return}const W=kind==='month'?monthData(V.date):weekData(V.date);const wb=XLSX.utils.book_new();
  const sum=[['المدرسة',S.settings.school],['الفترة',W.span||''],['نسبة الحضور',W.pct+'%'],['حاضر',W.T.ok],['متأخر',W.T.late],['غائب',W.T.bad],['لم يُرصد',W.T.un||0],[],['إعداد وتطوير: عبدالمجيد السيد · 0561955430']];
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(sum),'ملخص');
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['المعلم','مرصودة','حاضر','متأخر','غائب','النسبة','مواضع الغياب'],...W.teachers.map(o=>['الأستاذ/ '+o.t,o.n,o.ok,o.late,o.bad,o.pct/100,o.list.join('، ')])]),'المعلمون');
  const det=[['التاريخ','اليوم','الحصة','الصف','المعلم','الحالة','الوقت','بواسطة']];
  W.days.forEach(ds=>{const k=wd(ds);if(k<0)return;S.rows.filter(r=>r.d===k).sort((a,b)=>a.p-b.p||a.c.localeCompare(b.c,'ar')).forEach(r=>{const m=S.marks[mk(ds,r.p,r.c)];det.push([ds,DAYS[k],r.p,r.c,'الأستاذ/ '+(m&&m.t||r.t),m?ST[m.st]:'لم يُرصد',m?m.at||'':'',m?(m.by||''):''])})});
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(det),'تفاصيل الرصد');
  wb.Workbook={Views:[{RTL:true}]};const out=XLSX.write(wb,{bookType:'xlsx',type:'array'});
  saveFile(`راصد-${kind==='month'?'شهري':'أسبوعي'}-${W.from}.xlsx`,new Uint8Array(out),'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')}

/* ---- ملف المعلم: الاتجاه والاستجابة والرسائل ---- */
function teacherTrend(name){const out=[];let d=V.date;while(wd(d)<0)d=addD(d,-1);let ws=addD(d,-wd(d));
  for(let i=0;i<6;i++){const s=addD(ws,-7*i);let n=0,good=0;for(let j=0;j<5;j++){const ds=addD(s,j);for(const[k,m]of Object.entries(S.marks)){if(!k.startsWith(ds+'|'))continue;if(teacherOf(k,m)!==name)continue;n++;if(m.st!=='bad')good++}}
    out.unshift({s,n,pct:n?Math.round(good/n*100):null})}return out}
function teacherExtraHTML(name){const tr=teacherTrend(name);let rem=0,resp=0;for(const k of Object.keys(S.sent)){const m=S.marks[k];if(teacherOf(k,m)!==name)continue;rem++;if(m&&m.st!=='bad')resp++}
  return `<div class="card" style="display:grid;gap:8px;background:var(--tint)"><b class="small">آخر 6 أسابيع</b>
   <div style="display:flex;gap:6px;align-items:flex-end;height:70px">${tr.map(w=>`<div style="flex:1;display:grid;justify-items:center;gap:2px" title="${w.s}"><span class="small num">${w.pct==null?'—':w.pct+'%'}</span><i style="display:block;width:100%;border-radius:6px 6px 2px 2px;background:${w.pct==null?'var(--sunk)':w.pct>=90?'var(--ok)':w.pct>=75?'var(--late)':'var(--bad)'};height:${w.pct==null?4:Math.max(4,w.pct*0.45)}px"></i></div>`).join('')}</div>
   <div class="small muted">📩 التذكيرات: ${rem}${rem?` · استجاب ${resp} (${Math.round(resp/rem*100)}%)`:''}</div></div>`}
async function teacherMsg(name,kind){const ph=phoneOf(name);if(!cleanPh(ph)){toast('لا يوجد جوال لهذا المعلم');return}
  const from=V.date.slice(0,8)+'01';let ok=0,late=0,bad=0;for(const[k,m]of Object.entries(S.marks)){const d=k.slice(0,10);if(d<from||d>V.date||teacherOf(k,m)!==name)continue;m.st==='ok'?ok++:m.st==='late'?late++:bad++}
  const n=ok+late+bad;const text=fillTpl(tplOf(kind),{name,school:S.settings.school,pct:n?Math.round((ok+late)/n*100):0,late,bad});
  if(apiOn()){try{const j=await apiSend(kind,ph,{name,school:S.settings.school},text,kind+'|'+name+'|'+V.date.slice(0,7));toast(j.dup?'أُرسلت هذا الشهر سابقًا':'أُرسلت')}catch(e){toast(String(e.message||e))}}
  else window.open(waUrl(ph,text),'_blank','noopener')}
document.addEventListener('click',e=>{const b=e.target.closest('[data-tmsg]');if(!b)return;teacherMsg(b.dataset.name,b.dataset.tmsg)});

/* ---- روابط Teams من تقويم Outlook/Teams (ملف .ics) ---- */
function icsParse(txt){const lines=String(txt).replace(/\r\n[ \t]/g,'').replace(/\n[ \t]/g,'').split(/\r?\n/);const ev=[];let cur=null;
  for(const ln of lines){if(ln==='BEGIN:VEVENT'){cur={};continue}if(ln==='END:VEVENT'){if(cur)ev.push(cur);cur=null;continue}if(!cur)continue;
    const i=ln.indexOf(':');if(i<0)continue;const head=ln.slice(0,i),val=ln.slice(i+1);const name=head.split(';')[0].toUpperCase();
    if(name==='DTSTART'){cur.start=val;cur.z=/Z$/.test(val)}else if(name==='RRULE')cur.rrule=val;else if(name==='SUMMARY')cur.sum=val;else if(name==='DESCRIPTION')cur.desc=val;else if(name==='LOCATION')cur.loc=val;
    else if(name==='ORGANIZER'){const m=head.match(/CN=("?)([^;:"]+)\1/i);cur.org=m?m[2]:''}else if(name==='X-MICROSOFT-SKYPETEAMSMEETINGURL')cur.url=val}
  return ev.map(e=>{const all=[e.url,e.desc,e.loc].join(' ').replace(/\\n/g,' ').replace(/\\,/g,',').replace(/\\;/g,';');const m=all.match(/https:\/\/teams\.microsoft\.com\/l\/meetup-join\/[^\s"<>\\]+/i);
    const s=e.start||'';const y=+s.slice(0,4),mo=+s.slice(4,6),d=+s.slice(6,8),h=+s.slice(9,11)||0,mi=+s.slice(11,13)||0;let dt=e.z?new Date(Date.UTC(y,mo-1,d,h,mi)):new Date(y,mo-1,d,h,mi);
    const days=[];const by=(e.rrule||'').match(/BYDAY=([A-Z,0-9-]+)/);if(by)by[1].split(',').forEach(x=>{const k=['SU','MO','TU','WE','TH'].indexOf(x.replace(/[^A-Z]/g,''));if(k>=0)days.push(k)});else if(dt.getDay()<=4)days.push(dt.getDay());
    return{link:m?m[0]:'',days,min:dt.getHours()*60+dt.getMinutes(),text:normAr([e.sum,e.desc&&e.desc.slice(0,300)].join(' ')),org:e.org||'',sum:e.sum||''}}).filter(x=>x.link&&x.days.length)}
function icsMatch(evs,overwrite){const res=[];const used=new Set();const nk=s=>normAr(s).replace(/\s/g,'');
  for(const e of evs){let p=0;S.settings.times.forEach((t,i)=>{if(Math.abs(mins(t[0])-e.min)<=15)p=i+1});if(!p)continue;
    for(const d of e.days){const cand=S.rows.filter(r=>r.d===d&&r.p===p);if(!cand.length)continue;
      let hit=cand.filter(r=>e.text.replace(/\s/g,'').includes(nk(r.c)));
      if(hit.length!==1){const T=[...new Set((hit.length?hit:cand).map(r=>r.t))];const mt=matchTeacher(e.org||e.sum,T);if(mt)hit=(hit.length?hit:cand).filter(r=>r.t===mt)}
      if(hit.length!==1)continue;const r=hit[0];const key=r.d+'|'+r.p+'|'+r.c;if(used.has(key))continue;used.add(key);
      if(!r.l||overwrite&&r.l!==e.link)res.push({r,link:e.link,old:r.l})}}
  return res}
function icsHTML(){if(isFol())return'';const noL=S.rows.filter(r=>!r.l).length;return `<div class="card" style="display:grid;gap:8px;margin-top:4px"><b>🔗 روابط Teams من التقويم ${noL?`<span class="pill late">${noL} حصة بلا رابط</span>`:'<span class="pill ok">مكتملة</span>'}</b>
   <p class="small muted" style="margin:0">صدّر تقويم الحصص من Outlook أو Teams بصيغة ‎.ics‎ وارفعه هنا، فيطابق راصد كل اجتماع مع الحصة (اليوم والوقت والفصل أو المعلم) ويضع رابطها. الملف يُقرأ على جهازك فقط.</p>
   <div class="bar-row" style="margin:0"><label class="btn primary" for="icsF">${IC.up} رفع ملف التقويم (.ics)</label><input type="file" id="icsF" accept=".ics,text/calendar" hidden>
   <label class="small" style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="icsOver"> استبدال الروابط الموجودة إن اختلفت</label></div></div>`}
function bindIcs(){const f=$('#icsF');if(f)f.onchange=async()=>{const file=f.files[0];if(!file)return;try{const ev=icsParse(await file.text());if(!ev.length){toast('لم أجد اجتماعات Teams في الملف');return}
  const res=icsMatch(ev,$('#icsOver').checked);if(!res.length){toast(`قُرئ ${ev.length} اجتماع، ولم يُطابَق جديد`);return}
  const d=document.createElement('div');d.className='sheet';d.innerHTML=`<div><h2 style="font-size:18px">روابط من التقويم</h2><p class="small muted" style="margin:0">قُرئ ${ev.length} اجتماع، وطوبق ${res.length} حصة.</p>
   <div class="tbl"><table><thead><tr><th>اليوم</th><th>الحصة</th><th>الفصل</th><th>المعلم</th><th>الحالة</th></tr></thead><tbody>${res.slice(0,300).map(x=>`<tr><td>${DAYS[x.r.d]}</td><td class="num">${x.r.p}</td><td>${esc(x.r.c)}</td><td>${esc(x.r.t)}</td><td>${x.old?'استبدال':'جديد'}</td></tr>`).join('')}</tbody></table></div>
   <div class="bar-row"><button class="btn primary" id="icsOk">اعتماد</button><button class="btn" id="icsNo">إلغاء</button></div></div>`;document.body.append(d);
  d.querySelector('#icsNo').onclick=()=>d.remove();d.querySelector('#icsOk').onclick=()=>{res.forEach(x=>{x.r.l=x.link});d.remove();save();render();toast(`أُضيف ${res.length} رابط`)}}
  catch(e){toast('تعذّر قراءة الملف')}f.value=''}}

/* ---- الوضع السريع للمتابع ---- */
function openQuick(){const list=rowsFor(V.date,V.p);if(!list.length){toast('لا حصص في هذه الحصة');return}let i=Math.max(0,list.findIndex(r=>!S.marks[mk(V.date,r.p,r.c)]));
  const el=document.createElement('div');el.className='sheet quick';
  const draw=()=>{const r=list[i],k=mk(V.date,r.p,r.c),m=S.marks[k];const done=list.filter(x=>S.marks[mk(V.date,x.p,x.c)]).length;
    el.innerHTML=`<div style="max-width:520px;min-height:calc(100vh - 32px);align-content:start"><div style="display:flex;justify-content:space-between;align-items:center"><b>الحصة ${V.p} · ${done}/${list.length}</b><button class="btn" data-q="x">إغلاق</button></div>
     <div class="prog"><i class="ok" style="width:${done/list.length*100}%"></i></div>
     <div style="text-align:center;padding:26px 8px;background:var(--surface);border-radius:18px"><div style="font-size:34px;font-weight:700">${esc(r.c)}</div><div class="muted" style="font-size:18px;margin-top:6px">الأستاذ/ ${esc(r.t)}</div>
      ${r.s?`<div class="small muted" style="margin-top:6px">📘 ${esc(r.s)}</div>`:''}${m?`<div style="margin-top:10px"><span class="pill ${m.st}">${ST[m.st]} ${m.at}</span></div>`:''}
      ${r.l?`<a class="btn" style="margin-top:14px" href="${esc(r.l)}" target="_blank" rel="noopener">${IC.teams} فتح الحصة</a>`:''}</div>
     <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px">${['ok','late','bad'].map(v=>`<button data-q="${v}" style="min-height:84px;border-radius:16px;border:0;font-size:20px;font-weight:700;color:#fff;background:var(--${v})">${ST[v]}</button>`).join('')}</div>
     <div style="display:flex;justify-content:space-between"><button class="btn" data-q="prev">→ السابق</button>${cleanPh(r.ph)?(apiOn()?`<button class="btn wa" data-api="${esc(k)}">${IC.wa} تذكير</button>`:`<a class="btn wa" data-sent="${esc(k)}" href="${esc(waUrl(r.ph,remindText(r,V.date)))}" target="_blank" rel="noopener">${IC.wa} تذكير</a>`):''}<button class="btn" data-q="next">التالي ←</button></div></div>`};
  el.addEventListener('click',e=>{const b=e.target.closest('[data-q]');const sn=e.target.closest('[data-sent]');if(sn){S.sent[sn.dataset.sent]=hm();markSync(sn.dataset.sent);save()}if(!b)return;const q=b.dataset.q;
    if(q==='x'){el.remove();render();return}if(q==='prev'){i=(i-1+list.length)%list.length;draw();return}if(q==='next'){i=(i+1)%list.length;draw();return}
    const r=list[i],k=mk(V.date,r.p,r.c);S.marks[k]={st:q,at:hm(),t:r.t,by:byName()};markSync(k);save();try{navigator.vibrate&&navigator.vibrate(30)}catch(_){}
    const nx=list.findIndex((x,j)=>j>i&&!S.marks[mk(V.date,x.p,x.c)]);const nx2=list.findIndex(x=>!S.marks[mk(V.date,x.p,x.c)]);i=nx>=0?nx:nx2>=0?nx2:i;draw()});
  let sx=null;el.addEventListener('touchstart',e=>{sx=e.touches[0].clientX},{passive:true});el.addEventListener('touchend',e=>{if(sx==null)return;const dx=e.changedTouches[0].clientX-sx;sx=null;if(Math.abs(dx)>60){i=dx>0?(i+1)%list.length:(i-1+list.length)%list.length;draw()}});
  draw();document.body.append(el)}

/* ---- تنبيهات الجهاز للمتابع ---- */
const NOTI=()=>{try{return 'Notification' in window&&Notification.permission==='granted'&&store.get('rl-noti')==='1'}catch(e){return false}};
function notiBtnHTML(){if(!('Notification' in window)||!S.sync)return'';if(NOTI())return'';return `<button class="btn" id="notiB" type="button">🔔 تفعيل التنبيهات</button>`}
async function enableNoti(){try{const p=await Notification.requestPermission();if(p==='granted'){store.set('rl-noti','1');toast('فُعّلت التنبيهات');render()}else toast('لم يُسمح بالتنبيهات من المتصفح')}catch(e){toast('التنبيهات غير مدعومة هنا')}}
async function localNotify(title,body){if(!NOTI())return;try{const reg=navigator.serviceWorker&&await navigator.serviceWorker.getRegistration();if(reg)reg.showNotification(title,{body,icon:'icon-192.png',lang:'ar',dir:'rtl',tag:title+body});else new Notification(title,{body})}catch(e){}}
function notifyMarks(list){if(!NOTI())return;const mine=myPeriods();(list||[]).forEach(m=>{if(!m.st||m.st==='ok'||m.by===byName())return;const[d,p,c]=m.k.split('|');if(d!==today())return;if(isFol()&&mine.length&&!mine.includes(+p))return;
  localNotify(`راصد · الحصة ${p} · ${c}`,`الأستاذ/ ${m.t||''}: ${ST[m.st]}${m.by?' – '+m.by:''}`)})}

/* ---- الأسعار والطلبات ---- */
let PRICES=null;
function loadPrices(){if(PRICES)return;PRICES={_l:1};rpc('lite_prices',{}).then(p=>{PRICES=Object.assign({},p);try{store.set('rl-prices',JSON.stringify(PRICES))}catch(e){}if(V.tab==='setup')render()}).catch(()=>{try{PRICES=JSON.parse(store.get('rl-prices'))||null}catch(e){PRICES=null}})}
const price=k=>{const P=PRICES&&!PRICES._l?PRICES:(()=>{try{return JSON.parse(store.get('rl-prices'))}catch(e){return null}})()||{basic:149,pro:349,multi_discount:25,multi_min:5,trial_days:14,currency:'ر.س'};return P[k]};
async function orderPlan(plan){if(!S.sync){toast('فعّل المزامنة أولًا ليرتبط الطلب بمدرستك');return}
  try{const r=await rpc('lite_order_create',{p_code:S.sync.code,p_key:S.sync.key,p_plan:plan,p_contact:S.settings.mgr||'',p_phone:S.settings.mgrPh||''});
    const msg=`السلام عليكم، طلب اشتراك راصد المبسّط\nرقم الطلب: ${r.id}\nالمدرسة: ${S.settings.school}\nرمز المدرسة: ${fmtCode(S.sync.code)}\nالباقة: ${PLANS[plan]} – ${r.amount} ${price('currency')}`;
    const d=document.createElement('div');d.className='sheet';d.innerHTML=`<div><h2 style="font-size:18px">طلب رقم ${r.id} · ${PLANS[plan]}</h2>
     <p style="margin:0">المبلغ: <b class="num">${r.amount} ${esc(price('currency'))}</b></p>
     ${r.pay?`<a class="btn primary" href="${esc(r.pay)}" target="_blank" rel="noopener">الدفع الإلكتروني</a>`:''}${r.bank?`<div class="card small" style="white-space:pre-wrap">${esc(r.bank)}</div>`:''}
     <p class="small muted" style="margin:0">بعد الدفع أرسل رقم الطلب، وتُفعَّل باقتك تلقائيًا فور تأكيد الدفع دون إدخال أي كود.</p>
     <div class="bar-row"><a class="btn wa hot" href="${esc(waUrl(r.contact||'966561955430',msg))}" target="_blank" rel="noopener">${IC.wa} إرسال الطلب</a><button class="btn" data-ox>إغلاق</button></div></div>`;
    d.onclick=e=>{if(e.target===d||e.target.closest('[data-ox]'))d.remove()};document.body.append(d)}
  catch(e){toast(String(e.message||e))}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-order]');if(b)orderPlan(b.dataset.order)});

/* ---- أرشيف الإرسال: رسائل الخادم + ما أُرسل من واتساب الجهاز ---- */
const KIND={rem:'تذكير المعلم',pre:'تذكير قبل الحصة',esc:'تنبيه متابعة',rep:'تقرير اليوم',morn:'تقرير الصباح',week:'تقرير الأسبوع',thanks:'رسالة شكر',nudge:'تنبيه ودّي',prep:'تذكير بالتحضير',test:'رسالة اختبار'};
const SRC_ERR=e=>String(e||'').replace(/wsk_[A-Za-z0-9]+/g,'wsk_••••').slice(0,140);
async function openArchive(days){days=days||1;const since=addD(today(),-(days-1));const rows=[];let srvErr='';
  if(S.sync&&S.sync.role==='mgr'){try{const r=await rpc('lite_send_list',{p_code:S.sync.code,p_key:S.sync.key,p_days:days});
    (r.list||[]).forEach(x=>{const m=String(x.dkey||'').match(/(\d{4}-\d{2}-\d{2})\|(\d)\|([^|]+)/);const d=new Date(x.at);
      rows.push({at:d,day:ymd(d),time:`${pad(d.getHours())}:${pad(d.getMinutes())}`,kind:KIND[x.kind]||x.kind,who:x.name||'',where:m?`الحصة ${m[2]} – ${m[3]}`:'',to:x.phone||(x.to?'•••'+x.to:''),via:x.ch==='sms'?'رسالة نصية':x.ch==='whatsapp'?'واتساب (الخادم)':'—',ok:x.ok,err:SRC_ERR(x.err)})})}
    catch(e){srvErr=String(e.message||e)}}
  const srvOn=S.sync&&S.sync.role==='mgr'&&!srvErr;
  for(const[k,v]of Object.entries(S.sent)){const[d,p,c]=k.split('|');if(!d||d<since)continue;const auto=String(v).includes('🤖'),api=/📨|✉️/.test(String(v));if(api&&srvOn)continue;
    const tm=String(v).replace(/[^\d:]/g,'');const at=new Date(`${d}T${tm||'00:00'}:00`);const r=S.rows.find(x=>x.d===wd(d)&&x.p===+p&&x.c===c);
    rows.push({at,day:d,time:tm,kind:'تذكير المعلم',who:teacherOf(k,S.marks[k])||(r&&r.t)||'',where:`الحصة ${p} – ${c}`,to:r&&r.ph?cleanPh(r.ph)||r.ph:'',via:auto?'واتساب ويب (آلي)':api?'الخادم':'واتساب الجهاز',ok:true,err:''})}
  rows.sort((a,b)=>b.at-a.at);const ok=rows.filter(r=>r.ok).length,bad=rows.length-ok;const byK={};rows.forEach(r=>byK[r.kind]=(byK[r.kind]||0)+1);
  document.querySelectorAll('.sheet.arch').forEach(x=>x.remove());
  const el=document.createElement('div');el.className='sheet arch';el.innerHTML=`<div role="dialog" aria-label="أرشيف الإرسال">
   <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><h2 style="font-size:19px">📜 أرشيف الإرسال</h2><button class="btn" data-ax>إغلاق</button></div>
   <div class="tabs" style="margin:0">${[[1,'اليوم'],[7,'7 أيام'],[30,'30 يومًا']].map(([v,t])=>`<a href="#" data-ad="${v}" ${v===days?'aria-current="page"':''}>${t}</a>`).join('')}</div>
   <div class="stats num"><div class="stat"><b>${rows.length}</b><span>رسالة</span></div><div class="stat ok"><b>${ok}</b><span>أُرسلت</span></div><div class="stat bad"><b>${bad}</b><span>تعذّر</span></div><div class="stat"><b>${Object.keys(byK).length}</b><span>نوع</span></div></div>
   ${Object.keys(byK).length?`<div class="small muted">${Object.entries(byK).map(([k,n])=>`${k}: <b>${n}</b>`).join(' · ')}</div>`:''}
   ${srvErr?`<div class="alertbar">تعذّر جلب سجل الخادم: ${esc(srvErr)}</div>`:''}
   ${!S.sync?'<p class="small muted" style="margin:0">يعرض ما أُرسل من هذا الجهاز. فعّل المزامنة ليظهر سجل الإرسال من الخادم أيضًا.</p>':''}
   ${rows.length?`<div class="tbl" style="max-height:60vh;overflow:auto"><table class="num"><thead><tr><th>الوقت</th><th>النوع</th><th>بخصوص</th><th>الحصة</th><th>الجوال</th><th>الطريقة</th><th>الحالة</th></tr></thead><tbody>
    ${rows.map(r=>`<tr><td>${days>1?esc(r.day.slice(5))+' ':''}${esc(r.time)}</td><td>${esc(r.kind)}</td><td>${r.who?'الأستاذ/ '+esc(r.who):'—'}</td><td>${esc(r.where)||'—'}</td><td dir="ltr">${esc(r.to)||'—'}</td><td>${esc(r.via)}</td><td>${r.ok?'<span class="pill ok">أُرسلت</span>':`<span class="pill bad" title="${esc(r.err)}">تعذّر</span><div class="small" style="color:var(--bad);white-space:normal;max-width:240px">${esc(r.err)}</div>`}</td></tr>`).join('')}</tbody></table></div>
    <div class="bar-row" style="margin:0"><button class="btn" data-acsv>${IC.dl} تصدير CSV</button></div>`:'<div class="empty" style="margin:0">لا رسائل في هذه المدة.</div>'}</div>`;
  el.addEventListener('click',e=>{if(e.target===el||e.target.closest('[data-ax]')){el.remove();return}const a=e.target.closest('[data-ad]');if(a){e.preventDefault();openArchive(+a.dataset.ad);return}
    if(e.target.closest('[data-acsv]')){const q=v=>'"'+String(v??'').replace(/"/g,'""')+'"';const csv='﻿'+[['التاريخ','الوقت','النوع','بخصوص','الحصة','الجوال','الطريقة','الحالة','الخطأ'],...rows.map(r=>[r.day,r.time,r.kind,r.who,r.where,r.to,r.via,r.ok?'أُرسلت':'تعذّر',r.err])].map(x=>x.map(q).join(',')).join('\n');
      saveFile(`أرشيف-الإرسال-${today()}.csv`,csv,'text/csv')}});
  document.body.append(el)}
document.addEventListener('click',e=>{const b=e.target.closest('[data-archive]');if(b){e.preventDefault();openArchive(1)}});

/* ============ التوجيه والساعة ============ */
function route(){V.anim=true;setTimeout(()=>{V.anim=false},50);const h=(location.hash||'').slice(1);V.tab=['now','day','week','month','setup'].includes(h)?h:'now';render();window.scrollTo(0,0)}
addEventListener('hashchange',route);
setInterval(()=>{const c=$('#clock');if(c)c.textContent=hm()},15000);
pushCfg();
route();
syncNow();
