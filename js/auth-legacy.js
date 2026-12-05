/* =====================================================
   تشفير SHA-256 القديم — يُستخدم فقط لترحيل الحسابات القديمة (قبل Firebase Auth) مرة واحدة.
   بعد ترحيل كل الحسابات يمكن حذف هذا الملف.
   ===================================================== */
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
