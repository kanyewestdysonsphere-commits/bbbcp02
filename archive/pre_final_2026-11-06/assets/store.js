/* LegalConsult.md — client-side data layer.
   Two modes, same interface for the pages:
   · remote (window.LC_API, set by server.py): the server is the source of truth;
     this file keeps a copy, writes through to /api, and polls for changes.
   · static (GitHub Pages, display copy): cases live in localStorage of this browser,
     empty at the start. If storage is blocked, everything works in memory. */
(function(){
const KEY='lc.demo.v4';
const REMOTE=!!window.LC_API;
let mem=null, persistent=true, isAdmin=false;
const listeners=[];

/* remote: an anonymous random token identifies this browser's cases; the admin key lives in the tab only */
let token=null, akey=null;
try{ akey=sessionStorage.getItem('lc.admin'); }catch(e){}
function tok(){
  if(token) return token;
  try{ token=localStorage.getItem('lc.token'); }catch(e){}
  if(!token||!/^[A-Za-z0-9_-]{16,64}$/.test(token)){
    const a=new Uint8Array(24); crypto.getRandomValues(a);
    token=Array.from(a,b=>(b%36).toString(36)).join('')+Date.now().toString(36);
    try{ localStorage.setItem('lc.token',token); }catch(e){}
  }
  return token;
}
/* opts.signal: an AbortSignal (the chat's cancel); opts.timeout: ms, then the request is aborted.
   Errors carry .status (0 = network), .aborted, .timeout so the pages can say the right thing. */
function call(path,body,opts){
  opts=opts||{};
  const h={'X-LC-Token':tok()}; if(body) h['Content-Type']='application/json'; if(akey) h['X-LC-Admin']=akey;
  const ac=typeof AbortController==='function'?new AbortController():null; let timedOut=false, tm=null;
  if(ac&&opts.signal){ if(opts.signal.aborted) ac.abort(); else opts.signal.addEventListener('abort',()=>ac.abort(),{once:true}); }
  if(ac&&opts.timeout) tm=setTimeout(()=>{timedOut=true;ac.abort();},opts.timeout);
  return fetch(path,{method:body?'POST':'GET',headers:h,body:body?JSON.stringify(body):undefined,credentials:'same-origin',cache:'no-store',signal:ac?ac.signal:undefined})
    .then(async r=>{const j=await r.json().catch(()=>({}));if(!r.ok){const e=new Error(j.error||('HTTP '+r.status));e.status=r.status;throw e;}return j;},
      err=>{const e=new Error(timedOut?'timeout':(err&&err.name==='AbortError')?'aborted':'network');e.status=0;
        e.timeout=timedOut;e.aborted=!timedOut&&!!(err&&err.name==='AbortError');e.offline=!e.aborted&&!e.timeout;throw e;})
    .finally(()=>{if(tm)clearTimeout(tm);});
}
/* emit only when something changed: a re-render every poll steals focus from open text fields */
let lastSnap='', lastErr=null;
function pull(){
  return call('/api/cases').then(j=>{read();mem.cases=j.cases||[];if(j.rules)mem.rules=j.rules;if(j.auto)mem.auto=j.auto;if(j.domains)mem.domains=j.domains;
    const was=api.loaded, hadErr=!!lastErr; isAdmin=!!j.admin;api.loaded=true;lastErr=null;
    const snap=JSON.stringify([j.cases,j.rules,j.auto,isAdmin]);
    if(!was||hadErr||snap!==lastSnap){lastSnap=snap;emit();}
    return j;},
  e=>{const changed=!lastErr||lastErr.status!==e.status;lastErr=e;if(changed)emit();throw e;});
}

const pad=(n,l)=>String(n).padStart(l,'0');
const yymm=d=>pad(d.getFullYear()%100,2)+pad(d.getMonth()+1,2);
const now=()=>Date.now();
const DAY=864e5;

/* status → labels for each side, css class, step on the 5-step track */
const S={
  nou:      {client:'Primită',              admin:'Nou',          cc:'new',  ac:'new',  step:0},
  ai:       {client:'Generat de AI',        admin:'Răspuns AI',   cc:'ai',   ac:'ai',   step:1},
  review:   {client:'La consultant',        admin:'De revizuit',  cc:'wait', ac:'wait', step:2},
  sens:     {client:'La consultant',        admin:'Sensibil',     cc:'wait', ac:'sens', step:2},
  taken:    {client:'Preluat de consultant',admin:'Preluat',      cc:'wait', ac:'hum',  step:2},
  rejected: {client:'Se corectează',        admin:'Respins',      cc:'wait', ac:'sens', step:2},
  validated:{client:'Validat de consultant',admin:'Validat',      cc:'hum',  ac:'ok',   step:3},
  delivered:{client:'Livrat în cont',       admin:'Livrat',       cc:'ok',   ac:'ok',   step:4}
};
const ORDER=['nou','ai','review','sens','taken','rejected','validated','delivered'];
const OPEN=['nou','review','sens','taken','rejected'];          /* waiting for the consultant */
const TRACK={
  question:['Primită','Răspuns AI','La consultant','Validată','Livrată în cont'],
  request:['Primită','Proiect','Verificare','Validat','Gata în cont']
};

function seed(){ return {v:1,seq:0,rules:[],auto:{},cases:[]}; }

function read(){
  if(mem) return mem;
  if(REMOTE) return mem={v:1,seq:0,rules:[],auto:{},domains:[],cases:[]};
  try{ const raw=localStorage.getItem(KEY); if(raw){ const d=JSON.parse(raw); if(d&&d.v===1&&Array.isArray(d.cases)) return mem=d; } }
  catch(e){ persistent=false; }
  mem=seed(); write(); return mem;
}
function write(){
  if(REMOTE) return;
  try{ localStorage.setItem(KEY,JSON.stringify(mem)); persistent=true; }catch(e){ persistent=false; }
}
/* a write that did not reach the server: unreachable → the pages show the banner; refused → re-read the truth */
function failed(e){ if(e&&e.status===0){ lastErr=e; emit(); } else console.warn('LegalConsult: modificarea nu a fost acceptată', e&&e.message); pull().catch(()=>{}); }
function emit(){ listeners.forEach(f=>{try{f();}catch(e){console.error(e);}}); }
/* other tabs: re-read and re-render */
addEventListener('storage',e=>{ if(!REMOTE&&(e.key===KEY||e.key===null)){ mem=null; read(); emit(); } });

const api={
  STATUS:S, ORDER, OPEN, TRACK,
  remote:REMOTE, loaded:!REMOTE, call, refresh:pull,
  get isAdmin(){ return isAdmin; },
  /* last failed poll (null when the server answers): .status 0 = unreachable */
  get error(){ return lastErr; },
  get hasAdminKey(){ return !!akey; },
  setAdminKey(k){ akey=k||null; if(!k){ isAdmin=false; lastSnap=''; } try{ k?sessionStorage.setItem('lc.admin',k):sessionStorage.removeItem('lc.admin'); }catch(e){} },
  domains(){ return (read().domains||[]).slice(); },
  get persistent(){ read(); return REMOTE||persistent; },
  all(){ return read().cases.slice().sort((a,b)=>b.created-a.created); },
  get(id){ return read().cases.find(c=>c.id===id)||null; },
  create(p){
    const d=read(); d.seq+=1;
    const t=now(), st=p.status||'nou';
    const c=Object.assign({kind:'question',domain:'General',title:'',question:'',ai:'',answer:'',corrected:false,contact:'',paid:true},p,
      {id:`LC-${yymm(new Date())}-${pad(d.seq%10000,4)}`,status:st,created:t,updated:t,history:[{status:st,at:t,note:p.note||''}]});
    delete c.note;
    d.cases.push(c); write(); emit(); return c;
  },
  update(id,patch,note){
    const d=read(), c=d.cases.find(x=>x.id===id); if(!c) return null;
    const prev=c.status; Object.assign(c,patch); c.updated=now();
    if(patch.status&&patch.status!==prev||note) c.history.push({status:c.status,at:c.updated,note:note||''});
    write(); emit();
    if(REMOTE) call('/api/cases/'+encodeURIComponent(id),{patch,note:note||''}).then(pull).catch(failed);
    return c;
  },
  setStatus(id,status,note){ return api.update(id,{status},note); },
  /* accounts (remote only): GET /api/me → {email} | 401 (anonymous) | 404 (accounts not built yet: hide login) */
  me(){ if(!REMOTE) return Promise.resolve({state:'off'});
    return call('/api/me').then(j=>{const me=j&&(j.account||(j.email?j:null));
      return me?{state:'in',me}:(j&&j.login===false?{state:'off'}:{state:'out'});},e=>({state:e.status===401?'out':'off'})); },
  authStart(email){ return call('/api/auth/start',{email}); },
  authVerify(email,code){ return call('/api/auth/verify',{email,code}).then(j=>{pull().catch(()=>{});return j;}); },
  authLogout(){ return call('/api/auth/logout',{}).then(j=>{pull().catch(()=>{});return j;}); },
  addRule(text){ if(REMOTE){ call('/api/admin/rules',{text}).then(pull).catch(failed); return; } const d=read(); d.rules.push({text,at:now()}); write(); emit(); },
  rules(){ return read().rules.slice(); },
  setAuto(domain,level){ if(REMOTE){ read().auto[domain]=level; call('/api/admin/auto',{domain,level}).catch(failed); return; } const d=read(); d.auto[domain]=level; write(); },
  auto(){ return Object.assign({},read().auto); },
  reset(){ if(REMOTE){ pull().catch(()=>{}); return; } mem=seed(); write(); emit(); },
  on(f){ listeners.push(f); },
  /* helpers shared by the pages */
  esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch])); },
  text(s){ return api.esc(s).replace(/\n/g,'<br>'); },
  date(ms){ const d=new Date(ms); return pad(d.getDate(),2)+'.'+pad(d.getMonth()+1,2)+' · '+pad(d.getHours(),2)+':'+pad(d.getMinutes(),2); },
  badge(status,side){ const s=S[status]||S.nou; return `<span class="st ${side==='admin'?s.ac:s.cc}">${api.esc(side==='admin'?s.admin:s.client)}</span>`; }
};
window.LCStore=api;
if(REMOTE){ pull().catch(()=>{}); setInterval(()=>{ if(!document.hidden) pull().catch(()=>{}); },5000); }
})();
