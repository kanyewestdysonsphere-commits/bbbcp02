/* LegalConsult.md — client-side data layer (prototype).
   No server: cases live in localStorage of this browser. If storage is blocked,
   everything still works in memory for the current page. */
(function(){
const KEY='lc.demo.v1';
let mem=null, persistent=true;
const listeners=[];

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
    {id:id(137),kind:'question',domain:'Muncă',title:'Termen de preaviz la reziliere',
     question:'Cât preaviz dau dacă vreau să plec de la serviciu?',
     ai:'Pe scurt: preavizul se dă în scris.\n1. Verificați contractul individual de muncă\n2. Depuneți cererea cu număr de înregistrare\n3. Calculați termenul din ziua depunerii',
     answer:'',corrected:false,status:'ai',contact:'',created:t-20*DAY,updated:t-20*DAY,paid:true,
     history:[h('nou',20*DAY),h('ai',20*DAY,'Răspuns AI trimis')]},
    {id:id(138),kind:'document',domain:'Imobiliare',title:'Procură pentru vânzare',
     question:'Am nevoie de o procură ca fratele meu să vândă apartamentul.',
     ai:'Proiect generat de AI. Procura indică: mandantul, mandatarul, imobilul, împuternicirile, termenul.',
     answer:'Proiect verificat. Procura se autentifică notarial.',
     corrected:true,status:'delivered',contact:'',created:t-15*DAY,updated:t-13*DAY,paid:true,
     history:[h('nou',15*DAY),h('ai',15*DAY),h('review',15*DAY),h('validated',14*DAY,'Corectat și validat'),h('delivered',13*DAY)]},
    {id:id(139),kind:'question',domain:'Muncă',title:'Salariu neachitat',
     question:'Angajatorul nu-mi plătește salariul de două luni.',
     ai:'Pe scurt: păstrați dovezile scrise ale raportului de muncă și ale sumelor datorate.\n1. Contractul de muncă și fluturașii de salariu\n2. Cererea scrisă către angajator\n3. Termenele: unele drepturi se pierd dacă așteptați',
     answer:'',corrected:false,status:'ai',contact:'',created:t-2*DAY,updated:t-2*DAY,paid:true,
     history:[h('nou',2*DAY),h('ai',2*DAY,'Răspuns AI trimis')]},
    {id:id(141),kind:'question',domain:'Imobiliare',title:'Verificare imobil înainte de cumpărare',
     question:'Vreau să cumpăr o casă. Ce verific înainte de avans?',
     ai:'Pe scurt: verificați proprietarul și sarcinile.\n1. Extrasul din Registrul bunurilor imobile\n2. Ipoteci, interdicții, sechestre\n3. Acordul soțului / coproprietarilor',
     answer:'Am verificat. Corect pentru situația descrisă. Adaug: cereți extrasul în ziua semnării, nu mai devreme.',
     corrected:true,status:'delivered',contact:'',created:t-9*DAY,updated:t-7*DAY,paid:true,
     history:[h('nou',9*DAY),h('ai',9*DAY),h('review',9*DAY,'Verificare cerută'),h('validated',8*DAY,'Corectat și validat'),h('delivered',7*DAY)]},
    {id:id(142),kind:'document',domain:'Contracte',title:'Contract de locațiune, apartament',
     question:'Închiriez un apartament pe 1 an. Ce trebuie să conțină contractul?',
     ai:'Proiect generat de AI. Contractul arată clar: părțile și dreptul de proprietate, imobilul și inventarul, chiria și modul de plată, durata și condițiile de reziliere, garanția și utilitățile.',
     answer:'',corrected:false,status:'review',contact:'[—]',created:t-DAY,updated:t-3600e3,paid:false,
     history:[h('nou',DAY),h('ai',DAY,'Proiect generat, surse atașate'),h('review',3600e3,'Verificare în curs')]},
    {id:id(144),kind:'question',domain:'Instanță',title:'Citație în instanță',sensitive:true,
     question:'Am primit o citație în instanță.',
     ai:'',answer:'',corrected:false,status:'sens',contact:'',created:t-1800e3,updated:t-1800e3,paid:true,
     history:[h('nou',1800e3),h('sens',1800e3,'Agentul nu a răspuns. Marcat sensibil.')]}
  ]};
}

function read(){
  if(mem) return mem;
  try{ const raw=localStorage.getItem(KEY); if(raw){ const d=JSON.parse(raw); if(d&&d.v===1&&Array.isArray(d.cases)) return mem=d; } }
  catch(e){ persistent=false; }
  mem=seed(); write(); return mem;
}
function write(){
  try{ localStorage.setItem(KEY,JSON.stringify(mem)); persistent=true; }catch(e){ persistent=false; }
}
function emit(){ listeners.forEach(f=>{try{f();}catch(e){console.error(e);}}); }
/* other tabs: re-read and re-render */
addEventListener('storage',e=>{ if(e.key===KEY||e.key===null){ mem=null; read(); emit(); } });

const api={
  STATUS:S, ORDER, OPEN, TRACK,
  get persistent(){ read(); return persistent; },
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
    write(); emit(); return c;
  },
  setStatus(id,status,note){ return api.update(id,{status},note); },
  addRule(text){ const d=read(); d.rules.push({text,at:now()}); write(); emit(); },
  rules(){ return read().rules.slice(); },
  setAuto(domain,level){ const d=read(); d.auto[domain]=level; write(); },
  auto(){ return Object.assign({},read().auto); },
  reset(){ mem=seed(); write(); emit(); },
  on(f){ listeners.push(f); },
  /* helpers shared by the pages */
  esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch])); },
  text(s){ return api.esc(s).replace(/\n/g,'<br>'); },
  date(ms){ const d=new Date(ms); return pad(d.getDate(),2)+'.'+pad(d.getMonth()+1,2)+' · '+pad(d.getHours(),2)+':'+pad(d.getMinutes(),2); },
  badge(status,side){ const s=S[status]||S.nou; return `<span class="st ${side==='admin'?s.ac:s.cc}">${api.esc(side==='admin'?s.admin:s.client)}</span>`; }
};
window.LCStore=api;
})();
