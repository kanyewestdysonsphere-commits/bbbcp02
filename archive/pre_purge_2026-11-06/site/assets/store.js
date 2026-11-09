/* LegalConsult.md — client-side data layer.
   Two modes, same interface for the pages:
   · remote (window.LC_API, set by server.py): the server is the source of truth;
     this file keeps a copy, writes through to /api, and polls for changes.
   · static (GitHub Pages, display copy): cases live in localStorage of this browser,
     seeded with demo cases. If storage is blocked, everything works in memory. */
(function(){
const KEY='lc.demo.v3';
const REMOTE=!!window.LC_API;
let mem=null, persistent=true, isAdmin=false, catP=null;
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
  document:['Primită','Proiect generat de AI','Verificare','Validat','Gata în cont']
};

function seed(){
  const d=new Date(), p=yymm(d), t=now();
  const id=n=>`LC-${p}-${pad(n,4)}`;
  const h=(s,ago,note)=>({status:s,at:t-ago,note:note||''});
  return {v:1, seq:144, rules:[], auto:{}, cases:[
    {id:id(137),kind:'question',domain:'Salarii',title:'Contribuții pentru primul angajat',
     question:'Angajez primul om la SRL în Moldova. Ce plătesc lunar?',
     ai:'Pe scurt: pe salariu se rețin impozitul pe venit și prima medicală, iar angajatorul plătește contribuția socială.\n1. Impozit pe venit 12%\n2. Prima medicală 9%, din salariu\n3. Contribuția socială a angajatorului 24%\n4. Darea de seamă IPC21 până la 25 a lunii următoare',
     answer:'',corrected:false,status:'ai',contact:'',created:t-20*DAY,updated:t-20*DAY,paid:true,
     offer:{catalog_id:'declaratie-firma',title:'O declarație a firmei, depusă pentru dvs.',price_label:'[—]',why:'Salariile se declară lunar, până la 25. Le putem depune noi.'},accepted_offer:null,
     history:[h('nou',20*DAY),h('ai',20*DAY,'Răspuns AI trimis')]},
    {id:id(138),kind:'document',domain:'Declarații',title:'Declarație fiscală',
     question:'Am vândut un apartament în Chișinău anul trecut. Depuneți CET18 pentru mine?',
     ai:'Proiect generat de AI. Acte necesare: contractul de vânzare, contractul de cumpărare inițial, dovezile de plată.',
     answer:'Declarația CET18 a fost pregătită și depusă prin Cabinetul personal. Recipisa e în cont.',
     corrected:true,status:'delivered',contact:'',created:t-15*DAY,updated:t-13*DAY,paid:true,
     history:[h('nou',15*DAY),h('ai',15*DAY),h('review',15*DAY),h('validated',14*DAY,'Corectat și validat'),h('delivered',13*DAY)]},
    {id:id(139),kind:'question',domain:'e-Factura',title:'Termen de transmitere e-Factura',
     question:'În România, în cât timp trimit factura în e-Factura?',
     ai:'Pe scurt: în 5 zile lucrătoare de la emitere.\n1. Format XML, standard CIUS-RO\n2. Transmitere prin SPV sau din programul de facturare\n3. Verificați mesajul de validare',
     answer:'',corrected:false,status:'ai',contact:'',created:t-2*DAY,updated:t-2*DAY,paid:true,
     offer:{catalog_id:'ro-efactura',title:'Configurarea RO e-Factura',price_label:'[—]',why:'Configurăm accesul și trimitem prima factură împreună.'},accepted_offer:null,
     history:[h('nou',2*DAY),h('ai',2*DAY,'Răspuns AI trimis')]},
    {id:id(141),kind:'question',domain:'TVA',title:'Înregistrare în TVA',
     question:'SRL în Moldova, vânzări de 1,1 milioane lei în 10 luni. Devin plătitor de TVA?',
     ai:'Pe scurt: la depășirea plafonului în 12 luni consecutive, înregistrarea devine obligatorie.\n1. Urmăriți vânzările lunar\n2. Cereți înregistrarea în termen\n3. Puteți cere și înregistrarea benevolă',
     answer:'Corect. Adaug: cu ritmul actual depășiți plafonul în 1–2 luni. Pregătim cererea acum.',
     corrected:true,status:'delivered',contact:'',created:t-9*DAY,updated:t-7*DAY,paid:true,
     offer:{catalog_id:'md-tva-inreg',title:'Înregistrarea ca plătitor de TVA (MD)',price_label:'[—]',why:'Depășiți plafonul în 1–2 luni.'},accepted_offer:'md-tva-inreg',
     history:[h('nou',9*DAY),h('ai',9*DAY),h('review',9*DAY,'Verificare cerută'),h('validated',8*DAY,'Corectat și validat'),h('delivered',7*DAY)]},
    {id:id(142),kind:'document',domain:'e-Factura',title:'Configurare e-Factura',
     question:'SRL nou în România, facturez doar firme.',
     ai:'Proiect generat de AI. Pași: certificat digital calificat, înregistrare în SPV, conectarea programului de facturare la RO e-Factura, prima factură de test.',
     answer:'',corrected:false,status:'review',contact:'[—]',created:t-DAY,updated:t-3600e3,paid:false,
     history:[h('nou',DAY),h('ai',DAY,'Proiect generat, surse atașate'),h('review',3600e3,'Verificare în curs')]},
    {id:id(144),kind:'question',domain:'Control fiscal',title:'Control fiscal anunțat',sensitive:true,
     question:'Am primit o înștiințare de control fiscal.',
     ai:'',answer:'',corrected:false,status:'sens',contact:'',created:t-1800e3,updated:t-1800e3,paid:true,
     offer:null,accepted_offer:null,
     history:[h('nou',1800e3),h('sens',1800e3,'Agentul nu a răspuns. Marcat sensibil.')]}
  ]};
}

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
  /* the price list: server first, the embedded fallback when the route is missing or the server is down */
  catalog(){
    const fb=window.LC_CATALOG||{items:[]};
    if(!REMOTE) return Promise.resolve(fb);
    if(!catP) catP=call('/api/catalog').then(j=>(j&&Array.isArray(j.items)&&j.items.length)?j:fb,()=>fb);
    return catP;
  },
  /* the owner accepts the human act offered on a case → a service request linked to it.
     remote: POST /api/cases/<id>/accept; if the route does not exist yet, a plain service request carries the link in its text. */
  accept(id,offer){
    const c=api.get(id), cid=offer&&(offer.catalog_id||offer.id);
    if(REMOTE){
      return call('/api/cases/'+encodeURIComponent(id)+'/accept',{catalog_id:cid}).then(j=>{pull().catch(()=>{});return j;},e=>{
        if(e.status!==404&&e.status!==405) throw e;
        return call('/api/cases',{title:offer.title,question:`Ofertă acceptată din nr. ${id}.\n${c?c.question:''}`.slice(0,6000),
          country:c&&c.country||'',client:c&&c.client||'',domain:c&&c.domain||'Declarații'}).then(j=>{pull().catch(()=>{});return j;});
      });
    }
    const req=api.create({kind:'document',domain:c&&c.domain||'Declarații',title:offer.title,question:`Ofertă acceptată din nr. ${id}.\n${c?c.question:''}`,
      paid:false,status:'nou',note:'Ofertă acceptată',offer:{catalog_id:cid,title:offer.title,price_label:offer.price_label},accepted_offer:cid,link:id});
    api.update(req.id,{status:'review'},'La consultant: confirmă prețul și pașii');
    if(c) api.update(id,{accepted_offer:cid},'Ofertă acceptată: '+offer.title);
    return Promise.resolve({case:api.get(id),service:api.get(req.id)});
  },
  /* accounts (remote only): GET /api/me → {email} | 401 (anonymous) | 404 (accounts not built yet: hide login) */
  /* a reminder date on one of my cases (remote only): 'YYYY-MM-DD' or null to remove */
  remind(id,date){ return call('/api/cases/'+encodeURIComponent(id)+'/reminder',{date:date||null}).then(j=>{pull().catch(()=>{});return j;}); },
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
