/* =====================================================
   مخزن الحسابات المحلي وحالة الجلسة وقواعد الأسماء وكلمات المرور
   ===================================================== */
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
AUTH.fb=fileCfg();AUTH.auto=true; /* الربط من ملف js/firebase-config.js فقط، والمزامنة تلقائية دائماً */
function saveAuth(){try{localStorage.setItem(AKEY,JSON.stringify(AUTH))}catch(e){}}

/* ---------- حالة الجلسة ---------- */
const AU={mode:'lock',user:null,i:-1}; /* lock | admin | partner */
function sessSet(o){o.exp=Date.now()+(o.remember?7:1)*864e5;try{sessionStorage.setItem(SK,JSON.stringify(o));if(o.remember)localStorage.setItem(SK,JSON.stringify(o))}catch(e){}}
function sessGet(){try{const o=JSON.parse(sessionStorage.getItem(SK)||localStorage.getItem(SK)||'null');if(!o||!o.exp||o.exp<Date.now())return null;return o}catch(e){return null}}
function sessClear(){try{sessionStorage.removeItem(SK);localStorage.removeItem(SK)}catch(e){}}

/* ---------- لوجو افتراضي (يظهر بجوار اسم الموقع) ---------- */
const FPLOGO="icons/logo.svg";


/* ---------- حسابات Firebase Auth ---------- */
const ACC_DOMAIN='funpark.app';
const pinX=pin=>'fp#'+String(pin);          /* كلمة مرور الشريك = الرقم السري مع بادئة لتجاوز حد 6 أحرف */
const newPid=()=>Math.random().toString(36).slice(2,8);
function stripSecrets(){AUTH.users.forEach(u=>{delete u.salt;delete u.hash});AUTH.partners.forEach(p=>{delete p.pinSalt;delete p.pinHash})}
