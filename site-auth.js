(()=>{
'use strict';
const box={"v":1,"salt":"u/vpFjp1WlaGjAKEAOgDRg==","iv":"Wz1RR9657XIaLHPr","iterations":600000,"data":"l/13NmhsHXQFZLEQcj/+f/L1gq6e2gHIU90l9at3vnQqtg=="}, dbName='dad-job-search-unlock-v1', token='job-site-session-v1', rev='job-site-lock-v1';
const enc=new TextEncoder(), dec=new TextDecoder();
const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
function store(mode,id,value){
 return new Promise((ok,no)=>{
  const req=indexedDB.open(dbName,1);
  req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('device'))req.result.createObjectStore('device');};
  req.onerror=()=>no(req.error);req.onblocked=()=>no(Error('Device storage is unavailable'));
  req.onsuccess=()=>{
   const db=req.result;
   try{
    const tx=db.transaction('device',mode==='get'?'readonly':'readwrite'),s=tx.objectStore('device');
    const rq=mode==='get'?s.get(id):mode==='put'?s.put(value,id):s.delete(id);
    tx.oncomplete=()=>{db.close();ok(rq.result);};
    tx.onerror=tx.onabort=()=>{db.close();no(tx.error);};
   }catch(e){db.close();no(e);}
  };
 });
}
const fromPassword=p=>crypto.subtle.importKey('raw',enc.encode(p),'PBKDF2',false,['deriveKey']);
async function aes(key,salt,iterations=600000){
 return crypto.subtle.deriveKey({name:'PBKDF2',salt:typeof salt==='string'?bytes(salt):salt,iterations,hash:'SHA-256'},key,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
async function decrypt(key,b){
 const k=await aes(key,b.salt,b.iterations);
 return dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(b.iv)},k,bytes(b.data)));
}
const valid=async k=>(await decrypt(k,box))==='job-site-access-v1';
function current(){try{return sessionStorage.getItem(token);}catch{return null;}}
function generation(){try{return localStorage.getItem(rev)||'';}catch{return '';}}
async function load(){
 const id=current();
 if(id){try{const r=await store('get','session:'+id);if(r?.until>Date.now()&&r.gen===generation()&&await valid(r.key))return r.key;if(r)await store('del','session:'+id);}catch{}}
 try{const k=await store('get','unlock');if(k&&await valid(k))return k;}catch{}
 return null;
}
async function rememberSession(key){
 let id=current();
 try{
  if(!id){id=crypto.randomUUID();sessionStorage.setItem(token,id);}
  await store('put','session:'+id,{key,until:Date.now()+86400000,gen:generation()});
  return true;
 }catch{return false;}
}
async function forget(){
 const id=current();
 try{sessionStorage.removeItem(token);}catch{}
 await Promise.all([store('del','unlock'),...(id?[store('del','session:'+id)]:[])]);
 try{localStorage.setItem(rev,crypto.randomUUID());}catch{}
}
async function localAmyKey(master){
 const label=enc.encode('amy-browser-private-v2');
 return aes(master,label);
}
function mount({gate,form,password,remember,message,open}){
 const b=form.querySelector('button');
 const doOpen=async key=>{await open(key);gate.hidden=true;};
 form.onsubmit=async e=>{
  e.preventDefault();if(b.disabled)return;b.disabled=true;message.textContent='Unlocking…';
  try{
   const k=await fromPassword(password.value.trim());
   if(!await valid(k))throw Error('Invalid password');
   const session=await rememberSession(k);
   if(remember.checked){try{await store('put','unlock',k);}catch{message.textContent='This browser could not remember this device.';}}
   password.value='';if(!session&&!remember.checked)message.textContent='This browser could not keep you signed in between tabs.';
   await doOpen(k);
  }catch{message.textContent='Could not unlock. Check the site password.';}
  finally{b.disabled=false;}
 };
 (async()=>{b.disabled=true;try{const k=await load();if(k){await doOpen(k);return;}}catch{}finally{b.disabled=false;}gate.hidden=false;})().catch(()=>{gate.hidden=false;b.disabled=false;});
}
window.addEventListener('storage',e=>{if(e.key===rev)location.reload();});
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
window.JobSiteAuth={load,rememberSession,forget,mount,localAmyKey,decrypt};
})();