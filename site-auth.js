(()=>{
'use strict';
const box={"v":1,"salt":"u/vpFjp1WlaGjAKEAOgDRg==","iv":"Wz1RR9657XIaLHPr","iterations":600000,"data":"l/13NmhsHXQFZLEQcj/+f/L1gq6e2gHIU90l9at3vnQqtg=="}, dbName='dad-job-search-unlock-v1', token='job-site-session-v1', rev='job-site-lock-v1';
const enc=new TextEncoder(), dec=new TextDecoder();
const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
let frameStorage=null;
const lockName='job-site-shared-storage-v1';
function setStorageAccess(handle){
 if(window.parent===window||!handle||frameStorage)throw Error('Invalid storage grant');
 const storage=handle.localStorage,db=handle.indexedDB,locks=handle.locks;
 if(!storage||typeof storage.getItem!=='function'||!db||typeof db.open!=='function'||!locks||typeof locks.request!=='function')throw Error('Unpartitioned storage handle required');
 frameStorage={storage,db,locks};
}
function localStore(){return frameStorage?frameStorage.storage:window.localStorage;}
function storeLock(fn){
 const locks=frameStorage?frameStorage.locks:navigator.locks;
 return locks?.request?locks.request(lockName,fn):Promise.resolve().then(fn);
}
function store(mode,id,value){
 return new Promise((ok,no)=>{
  const req=(frameStorage?frameStorage.db:indexedDB).open(dbName,1);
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
function current(){if(frameStorage)return null;try{return sessionStorage.getItem(token);}catch{return null;}}
function generation(){try{return localStore().getItem(rev)||'';}catch(e){if(frameStorage)throw e;return '';}}
async function load(){return storeLock(loadUnlocked);}
async function loadUnlocked(){
 const id=current();
 if(id){try{const r=await store('get','session:'+id);if(r?.until>Date.now()&&r.gen===generation()&&await valid(r.key))return r.key;if(r)await store('del','session:'+id);}catch{}}
 try{const k=await store('get','unlock');if(k&&await valid(k))return k;}catch{}
 return null;
}
async function rememberSession(key){
 if(frameStorage)return false;
 let id=current();
 try{
  if(!id){id=crypto.randomUUID();sessionStorage.setItem(token,id);}
  await store('put','session:'+id,{key,until:Date.now()+86400000,gen:generation()});
  return true;
 }catch{return false;}
}
async function forget(){return storeLock(async()=>{
 const id=current();
 if(!frameStorage)try{sessionStorage.removeItem(token);}catch{}
 // Publish revocation under the same lock as the encrypted Amy workspace.
 localStore().setItem(rev,crypto.randomUUID());
 await Promise.all([store('del','unlock'),...(id?[store('del','session:'+id)]:[])]);
});}
async function localAmyKey(master){
 const label=enc.encode('amy-browser-private-v2');
 return aes(master,label);
}
function mount({gate,form,password,remember,message,open}){
 const b=form.querySelector('button');
 const doOpen=async(key,gen)=>{if(gen!==generation())throw Error('Session revoked');await open(key,gen);if(gen!==generation())throw Error('Session revoked');gate.hidden=true;};
 form.onsubmit=async e=>{
  e.preventDefault();if(b.disabled)return;b.disabled=true;message.textContent='Unlocking…';
  try{
   const k=await fromPassword(password.value.trim());
   if(!await valid(k))throw Error('Invalid password');
   const {session,gen}=await storeLock(async()=>{
    const gen=generation();
    const session=await rememberSession(k);
    if(remember.checked){try{await store('put','unlock',k);}catch{message.textContent='This browser could not remember this device.';}}
    return {session,gen};
   });
   password.value='';if(!frameStorage&&!session&&!remember.checked)message.textContent='This browser could not keep you signed in between tabs.';
   await doOpen(k,gen);
  }catch{message.textContent='Could not unlock. Check the site password.';}
  finally{b.disabled=false;}
 };
 (async()=>{b.disabled=true;try{const gen=generation(),k=await load();if(k){await doOpen(k,gen);return;}}catch{}finally{b.disabled=false;}gate.hidden=false;})().catch(()=>{gate.hidden=false;b.disabled=false;});
}
window.addEventListener('storage',e=>{if(!frameStorage&&e.key===rev)location.reload();});
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
window.JobSiteAuth={load,rememberSession,forget,mount,localAmyKey,decrypt,setStorageAccess,localStore,storeLock,generation};
})();