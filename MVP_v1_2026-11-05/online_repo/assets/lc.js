/* LegalConsult.md — prototype behaviour. No backend: the agent is scripted. */
(function(){
const NS='http://www.w3.org/2000/svg';
const el=(t,a,p)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);p&&p.appendChild(e);return e;};
const $=s=>document.querySelector(s);
const mobile=()=>matchMedia('(max-width:760px)').matches;
const seeded=s=>()=>(s=(s*16807)%2147483647)/2147483647;

/* ---------------- header + drawer ---------------- */
const top=$('#top'), drawer=$('#drawer'), burger=$('.burger');
if(top){ const on=()=>top.classList.toggle('solid',scrollY>40); on(); addEventListener('scroll',on,{passive:true}); }
if(burger&&drawer){
  /* closed drawer is inert: off-screen links must not take Tab focus */
  let open=false;
  const focusables=()=>[...drawer.querySelectorAll('a[href],button:not([disabled])')];
  const set=(o,restore)=>{open=o;drawer.classList.toggle('open',o);burger.setAttribute('aria-expanded',o);drawer.setAttribute('aria-hidden',!o);
    drawer.inert=!o;if(o){drawer.setAttribute('role','dialog');drawer.setAttribute('aria-modal','true');drawer.setAttribute('aria-label','Meniu');}
    document.documentElement.style.overflow=o?'hidden':'';document.body.style.overflow=o?'hidden':'';
    if(o) drawer.querySelector('.close').focus(); else if(restore) burger.focus();};
  drawer.inert=true;
  burger.addEventListener('click',()=>set(true));
  drawer.querySelector('.close').addEventListener('click',()=>set(false,true));
  drawer.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>set(false)));
  document.addEventListener('keydown',e=>{
    if(!open) return;
    if(e.key==='Escape'){e.preventDefault();set(false,true);return;}
    if(e.key==='Tab'){const f=focusables(),a=f[0],z=f[f.length-1];
      if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus();}
      else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus();}}
  });
  /* resized to desktop while open: burger disappears, so close and unlock */
  matchMedia('(max-width:1080px)').addEventListener('change',m=>{if(!m.matches&&open)set(false);});
}

/* ---------------- shared: the lava spine ---------------- */
function defs(svg){
  const d=el('defs',{},svg);
  d.innerHTML=`<filter id="goo-${svg.id}" x="-50%" y="-10%" width="200%" height="120%">
    <feGaussianBlur in="SourceGraphic" stdDeviation="7" result="b"/>
    <feColorMatrix in="b" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9" result="g"/>
    <feComposite in="SourceGraphic" in2="g" operator="atop"/></filter>`;
  return d;
}
function spine(svg,y0,y1,blobs,rnd){
  const g=el('g',{},svg);
  el('rect',{x:684,y:y0,width:44,height:y1-y0,fill:'#140d08'},g);
  const liq=el('g',{filter:`url(#goo-${svg.id})`},g);
  el('rect',{x:697,y:y0,width:18,height:y1-y0,fill:'#e8731f'},liq);
  const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
  for(let i=0;i<blobs;i++){
    const r=6+rnd()*9, cx=699+rnd()*14, a=y0+rnd()*(y1-y0), b=y0+rnd()*(y1-y0);
    const c=el('circle',{cx,cy:a,r,fill:rnd()<.5?'#e8731f':'#f39a3d'},liq);
    if(!still){
      el('animate',{attributeName:'cy',values:`${a};${b};${a}`,dur:(9+rnd()*14)+'s',repeatCount:'indefinite',calcMode:'spline',keySplines:'.45 0 .55 1;.45 0 .55 1'},c);
      el('animate',{attributeName:'r',values:`${r};${r*1.35};${r}`,dur:(5+rnd()*6)+'s',repeatCount:'indefinite'},c);
    }
  }
  [684,726.6].forEach(x=>el('rect',{x,y:y0,width:2.4,height:y1-y0,fill:'#efe6da'},g));
  [690.8,717.8].forEach(x=>el('rect',{x,y:y0,width:1.2,height:y1-y0,fill:'#efe6da',opacity:.5},g));
}

/* ---------------- the building (hero) ---------------- */
const B=$('#building');
if(B){
  const rnd=seeded(11);
  const d=defs(B);
  const TOWER='684,126 612,126 612,198 540,198 540,459 459,459 459,504 387,504 387,603 297,603 297,675 378,675 378,738 657,738 657,900 684,900';
  d.insertAdjacentHTML('beforeend',`<clipPath id="tower"><polygon points="${TOWER}"/></clipPath>`);
  el('rect',{x:-400,y:-200,width:2240,height:1300,fill:'#0c0a08'},B);
  /* marble is the ground: full bleed, dissolving into the night at the edges */
  d.insertAdjacentHTML('beforeend',`<radialGradient id="mfade" cx="48%" cy="46%" r="62%">
      <stop offset="0" stop-color="#fff" stop-opacity=".6"/><stop offset=".5" stop-color="#fff" stop-opacity=".3"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <mask id="mmask" maskUnits="userSpaceOnUse" x="-400" y="-200" width="2240" height="1300"><rect x="-400" y="-200" width="2240" height="1300" fill="url(#mfade)"/></mask>`);
  /* veins drawn, not photographed: turbulence creases → thin cream lines, sharp at any size */
  d.insertAdjacentHTML('beforeend',`<filter id="veins" x="-400" y="-200" width="2240" height="1300" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency=".0016 .0042" numOctaves="4" seed="7" result="t"/>
      <feColorMatrix in="t" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  44 0 0 0 -21.4" result="hi"/>
      <feColorMatrix in="t" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  -44 0 0 0 22.6" result="lo"/>
      <feComposite in="hi" in2="lo" operator="in" result="v0"/><feGaussianBlur in="v0" stdDeviation=".7" result="v"/>
      <feColorMatrix in="v" values="0 0 0 0 .94  0 0 0 0 .90  0 0 0 0 .85  0 0 0 1 0"/></filter>`);
  el('rect',{x:-400,y:-200,width:2240,height:1300,filter:'url(#veins)',mask:'url(#mmask)',opacity:.4,transform:'rotate(-24 720 450)'},B);
  const st=el('g',{fill:'#efe6da'},B);
  (window.LC_STAIRS||[]).forEach(([x,y,w,h])=>{ if(h>700&&(x===684||x===726.6)) return; el('rect',{x,y,width:w,height:h},st); });
  spine(B,-200,1100,18,rnd);
  const lab=(x,y,t,rot)=>{const e=el('text',{x,y,fill:'#efe6da','font-family':'ui-monospace,Menlo,monospace','font-size':12,'letter-spacing':3,opacity:.7},B);e.textContent=t;if(rot)e.setAttribute('transform',`rotate(90 ${x} ${y})`);};
  lab(700,150,'CORIDOR',1);
  const fit=()=>{ if(mobile()){B.setAttribute('viewBox','250 100 940 820');B.setAttribute('preserveAspectRatio','xMidYMid meet');B.style.aspectRatio='940/820';}
                  else{B.setAttribute('viewBox','0 0 1440 900');B.setAttribute('preserveAspectRatio','xMidYMid slice');B.style.aspectRatio='';} };
  fit(); addEventListener('resize',fit);
}

/* ---------------- the flare ---------------- */
const F=$('#flare');
if(F){
  defs(F);
  el('rect',{x:-400,y:-200,width:2240,height:1300,fill:'#0c0a08'},F);
  el('path',{d:'M684 -200 V340 C684 470 560 520 380 560 C220 596 60 640 -400 700 V1100 H1840 V700 C1380 640 1220 596 1060 560 C880 520 728 470 728 340 V-200 Z',fill:'#e8731f'},F);
  spine(F,-200,330,8,seeded(3));
}

/* ---------------- cloud pages: whipped paint, mirrored on the spine axis ---------------- */
/* edge = rounded rect pushed inward by a wave that only reads |x-centre|, so left mirrors right */
function paintEdge(w,h,i,amp,seed,inset=0){
  const cx=w/2, R=Math.min(90,h/4), ph=seed*1.7;
  const x0=i+inset,y0=i+inset,x1=w-i-inset,y1=h-i-inset;
  /* whip: a skewed wave, crest leans away from the axis like a palette-knife lip */
  const whip=t=>{const s=Math.sin(t);return .5+.5*(s+.32*Math.sin(2*t+.9))/1.25;};
  const f=(ax,y)=>amp*(.68*whip(ax/130+ph)+.32*whip(ax/46+y/70+ph*2.3)) * (.55+.45*Math.sin(y/(h/2.2)+ph)**2);
  const pts=[];
  const seg=(ax,ay,bx,by,nx,ny)=>{const L=Math.hypot(bx-ax,by-ay),n=Math.max(2,Math.ceil(L/9));
    for(let k=0;k<n;k++){const x=ax+(bx-ax)*k/n,y=ay+(by-ay)*k/n,dd=f(Math.abs(x-cx),y);pts.push([x+nx*dd,y+ny*dd]);}};
  const arc=(ox,oy,a0)=>{for(let k=0;k<8;k++){const a=a0+k/8*Math.PI/2,x=ox+R*Math.cos(a),y=oy+R*Math.sin(a),dd=f(Math.abs(x-cx),y);
    pts.push([x-Math.cos(a)*dd,y-Math.sin(a)*dd]);}};
  seg(x0+R,y0,x1-R,y0,0,1); arc(x1-R,y0+R,-Math.PI/2);
  seg(x1,y0+R,x1,y1-R,-1,0); arc(x1-R,y1-R,0);
  seg(x1-R,y1,x0+R,y1,0,-1); arc(x0+R,y1-R,Math.PI/2);
  seg(x0,y1-R,x0,y0+R,1,0);  arc(x0+R,y0+R,Math.PI);
  /* catmull-rom → cubic, closed */
  const P=k=>pts[(k+pts.length)%pts.length], fx=v=>v.toFixed(1);
  let d=`M${fx(pts[0][0])} ${fx(pts[0][1])}`;
  for(let k=0;k<pts.length;k++){const a=P(k-1),b=P(k),c=P(k+1),e=P(k+2);
    d+=` C${fx(b[0]+(c[0]-a[0])/6)} ${fx(b[1]+(c[1]-a[1])/6)} ${fx(c[0]-(e[0]-b[0])/6)} ${fx(c[1]-(e[1]-b[1])/6)} ${fx(c[0])} ${fx(c[1])}`;}
  return d+' Z';
}
document.querySelectorAll('.cloud').forEach(c=>{
  const svg=el('svg',{class:'cloud-bg','aria-hidden':'true'}); c.prepend(svg);
  const body=el('path',{fill:'#fbf7f2'},svg);
  const ridge=el('path',{fill:'none',stroke:'#f39a3d','stroke-width':1.4,opacity:.45},svg);
  const drops=el('g',{fill:'#fbf7f2'},svg);
  const draw=()=>{const w=c.offsetWidth,h=c.offsetHeight,m=mobile(),i=m?10:22,amp=m?14:40,s=+c.dataset.seed||7;
    body.setAttribute('d',paintEdge(w,h,i,amp,s));
    ridge.setAttribute('d',paintEdge(w,h,i,amp*.8,s+.35,m?9:16));
    /* splatter: cream flicked off the edge into the orange, mirrored pairs */
    drops.innerHTML=''; const rnd=seeded(s*31), band=m?0:70;
    if(band) for(let k=0;k<11;k++){const y=60+rnd()*(h-120), dx=i-8-rnd()*band, r=1.4+rnd()*3.4;
      [dx,w-dx].forEach(x=>el('circle',{cx:x.toFixed(1),cy:y.toFixed(1),r:r.toFixed(1)},drops));}
  };
  draw(); new ResizeObserver(draw).observe(c);
});

/* ---------------- the assistant (scripted demo, cases saved in LCStore) ---------------- */
const Store=window.LCStore||null;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const reduced=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const msgs=$('#msgs'), quick=$('#quick'), form=$('#composer'), q=$('#q');
let send=()=>{};
/* the scripted answers: one source → chat HTML + plain text for the case file */
const ANS={
  rent:{lead:'Contract scris: cine închiriază, ce, pe cât, pe cât timp.',items:['Părțile și actul de proprietate','Adresa, starea, inventarul','Chiria și termenul de plată','Durata și rezilierea','Garanția și utilitățile'],domain:'Imobiliare',title:'Contract de chirie'},
  buy:{lead:'Înainte de avans, verificați proprietarul și sarcinile.',items:['Extrasul din Registrul bunurilor imobile','Ipoteci, interdicții, sechestre','Acordul soțului / coproprietarilor','Datorii la utilități','Forma autentică a contractului'],domain:'Imobiliare',title:'Cumpărare imobil'},
  general:{lead:'Depinde de acte și de termene.',items:['Termenele: unele drepturi se pierd','Păstrați dovezile scrise','Încercați o înțelegere, în scris'],domain:'General',title:'Întrebare'}
};
const ansHTML=a=>`<h4>Pe scurt</h4>${esc(a.lead)}<ol>${a.items.map(i=>`<li>${esc(i)}</li>`).join('')}</ol>`;
const ansText=a=>'Pe scurt: '+a.lead+'\n'+a.items.map((i,k)=>`${k+1}. ${i}`).join('\n');
const domainOf=t=>/salari|angaj|muncă|munca|concedi|preaviz/i.test(t)?'Muncă':/divor|copil|pensie aliment|familie|căsător|casator/i.test(t)?'Familie':/firm|srl|afacer|societ/i.test(t)?'Afaceri':null;
const short=t=>{t=t.replace(/\s+/g,' ').trim();return t.length>60?t.slice(0,57)+'…':t;};
const fallbackNo=()=>{const d=new Date();return 'LC-'+String(d.getFullYear()%100).padStart(2,'0')+String(d.getMonth()+1).padStart(2,'0')+'-'+(1000+Math.floor(Math.random()*9000));};
const contLink=id=>`<a href="cont.html#${encodeURIComponent(id)}">Urmăriți în cont →</a>`;
if(msgs&&quick&&form&&q){
  let stage=0, topic='general', first='', caseId=null, busy=0;
  const mine=new Set(), seen={};
  const AI='Generat de AI · nevalidat', OK='Validat de consultant';
  const add=(cls,meta,html)=>{const m=document.createElement('div');m.className='msg '+cls;m.innerHTML=(meta?`<span class="meta">${esc(meta)}</span>`:'')+html;msgs.appendChild(m);msgs.scrollTop=msgs.scrollHeight;return m;};
  const chips=l=>{quick.innerHTML='';l.forEach(t=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.onclick=()=>send(t);quick.appendChild(b);});};
  const typing=(fn,ms=700)=>{busy++;const t=add('ai','Asistent','· · ·');t.setAttribute('aria-hidden','true');setTimeout(()=>{t.remove();busy--;fn();},ms);};
  const save=p=>{if(!Store)return {id:fallbackNo()};const c=Store.create(p);mine.add(c.id);seen[c.id]=c.status;return c;};
  add('ai','Asistent','Bună ziua. Descrieți situația și vă întreb ce lipsește.');
  chips(['Contract de chirie','Cumpăr o casă','Salariu neplătit','Am primit o citație']);
  send=text=>{
    text=(text||'').trim(); if(!text||busy) return;
    add('user','Dvs.',esc(text)); quick.innerHTML=''; q.value='';
    if(/instan|citați|citati|penal|arest|poliți|polit|executor/i.test(text)){
      const c=save({kind:'question',domain:'Instanță',title:short(text),question:text,status:'sens',sensitive:true,note:'Agentul nu a răspuns. Marcat sensibil.'});
      typing(()=>add('sys','',`Caz complex. Transmis consultantului · nr. ${esc(c.id)}<br>Consultantul preia cazul și vă scrie în cont. ${contLink(c.id)}`));
      stage=9; return;}
    if(stage===0){
      first=text;
      topic=/chiri|închir|inchir|locaț|locat/i.test(text)?'rent':/cumpăr|cumpar|casă|casa|teren|vânz|vanz/i.test(text)?'buy':'general';
      typing(()=>{
        if(topic==='rent'){add('ai','Asistent · clarificare','Sunteți proprietarul sau chiriașul? Pe ce perioadă?');chips(['Proprietar, 1 an','Chiriaș, nedeterminat']);}
        else if(topic==='buy'){add('ai','Asistent · clarificare','Cumpărați direct sau prin agenție? Casa e înregistrată în Registrul bunurilor imobile?');chips(['Direct, e înregistrată','Prin agenție, nu știu']);}
        else{add('ai','Asistent · clarificare','Cine sunt părțile, când s-a întâmplat și ce acte aveți?');chips(['Am contract scris','Nu am acte']);}
      }); stage=1; return;}
    if(stage===1){
      const a=ANS[topic];
      const c=save({kind:'question',domain:domainOf(first)||a.domain,title:topic==='general'?short(first):a.title,
        question:first+'\n'+text,ai:ansText(a),status:'ai',note:'Răspuns AI trimis'});
      caseId=c.id;
      typing(()=>{
        const m=add('ai',AI,ansHTML(a)+`<div class="src">Temei legal: [act normativ, art. —] · nr. ${esc(c.id)}</div><div class="acts"><button type="button" class="btn btn-green btn-sm" data-a="val">Cere verificarea</button><button type="button" class="btn btn-line-ink btn-sm" data-a="doc">Vreau documentul</button></div>`);
        m.querySelector('[data-a=val]').onclick=e=>{e.currentTarget.disabled=true;
          if(Store)Store.setStatus(c.id,'review','Verificare cerută'); seen[c.id]='review';
          add('sys','',`Trimis consultantului · nr. ${esc(c.id)}<br>Răspunsul verificat apare aici și în cont. ${contLink(c.id)}`);};
        m.querySelector('[data-a=doc]').onclick=e=>{e.currentTarget.disabled=true;prefillDoc(topic,first);
          typing(()=>add('ai',AI,'Completați detaliile și primiți proiectul verificat în cont. <a href="#documente">Completează →</a>'));};
      }); stage=2; return;}
    if(caseId&&Store){const c=Store.get(caseId);if(c)Store.update(caseId,{question:c.question+'\n'+text},'Detaliu adăugat de beneficiar');}
    typing(()=>add('ai',AI,'Am notat. Puteți cere verificarea consultantului.'));
  };
  form.addEventListener('submit',e=>{e.preventDefault();send(q.value);});
  q.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();send(q.value);}});
  /* the consultant works in admin.html (another tab): his answer lands in this chat */
  if(Store) Store.on(()=>{mine.forEach(id=>{const c=Store.get(id);if(!c||c.status===seen[id])return;seen[id]=c.status;
    if(c.status==='validated'||c.status==='delivered') add('human',OK+(c.corrected?' · corectat':''),Store.text(c.answer||c.ai)+`<div class="src">nr. ${esc(c.id)} · ${contLink(c.id)}</div>`);
    else if(c.status==='taken') add('human','Consultant · a preluat cazul','Am preluat cazul. Vă scriu în cont cu pașii următori.');
    else if(c.status==='rejected') add('sys','',`Consultantul corectează răspunsul · nr. ${esc(c.id)}`);
  });});
}
/* hero question box + examples start the conversation */
const ha=$('#heroAsk'), hq=$('#heroQ');
if(ha&&hq){
  const go=t=>{if(!t.trim())return;const ag=$('#agent');if(ag)ag.scrollIntoView({behavior:reduced()?'auto':'smooth'});
    setTimeout(()=>{send(t);if(q)q.focus({preventScroll:true});},reduced()?0:500);hq.value='';};
  ha.addEventListener('submit',e=>{e.preventDefault();go(hq.value);});
  hq.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();go(hq.value);}});
  document.querySelectorAll('.ex a[data-q]').forEach(a=>a.onclick=e=>{e.preventDefault();go(a.dataset.q);});
}

/* ---------------- document request ---------------- */
const df=$('#docForm'), rc=$('#receipt');
function prefillDoc(topic,txt){
  const s=$('#dtype'), d=$('#ddesc'); if(!s||!d) return;
  s.value={rent:'Contract de chirie',buy:'Contract de vânzare-cumpărare'}[topic]||'Alt document';
  if(!d.value) d.value=txt;
}
if(df&&rc){
  df.addEventListener('input',e=>{if(e.target.setCustomValidity)e.target.setCustomValidity('');});
  const track=(i,steps)=>steps.map((s,k)=>`<li class="${k<i?'done':k===i?'now':''}">${esc(s)}</li>`).join('');
  df.addEventListener('submit',e=>{e.preventDefault();
    ['dmail','ddesc'].forEach(k=>{const f=$('#'+k);f.setCustomValidity(f.value.trim()?'':'Completați câmpul.');});
    if(!df.checkValidity()){df.reportValidity();return;}
    const type=$('#dtype').value, contact=$('#dmail').value.trim(), desc=$('#ddesc').value.trim();
    let id;
    if(Store){
      const c=Store.create({kind:'document',domain:'Contracte',title:type,question:desc,contact,paid:false,status:'nou',note:'Solicitare primită'});
      Store.update(c.id,{status:'ai',ai:`Proiect generat de AI: ${type}.\nDate primite: ${desc}\nDe completat de consultant: [clauze, temei legal].`},'Proiect generat de AI');
      Store.setStatus(c.id,'review','Verificare în curs'); id=c.id;
    } else id=fallbackNo();
    $('#rno').textContent=id;
    const tr=rc.querySelector('.track'); if(tr) tr.innerHTML=track(2,(Store&&Store.TRACK.document)||['Primită','Proiect generat de AI','Verificare','Validat','Gata în cont']);
    let more=rc.querySelector('.rc-more');
    if(!more){more=document.createElement('p');more.className='rc-more';rc.appendChild(more);}
    more.innerHTML=`<a class="btn btn-ink btn-sm" href="cont.html#${encodeURIComponent(id)}">Urmăriți în cont</a> <button type="button" class="btn btn-line-ink btn-sm" data-a="again">Altă solicitare</button>`;
    more.querySelector('[data-a=again]').onclick=()=>{df.reset();df.style.display='';rc.classList.remove('show');$('#dtype').focus();};
    df.style.display='none'; rc.classList.add('show'); rc.setAttribute('tabindex','-1'); rc.focus();});
}
})();
/* ?from=<id> hides everything before that element (for review screenshots) */
(function(){const id=new URLSearchParams(location.search).get('from');const t=id&&document.getElementById(id);if(!t)return;
  let n=t;while(n&&n!==document.body){let p=n.previousElementSibling;while(p){if(!p.matches('header,.drawer,svg[width="0"]'))p.style.display='none';p=p.previousElementSibling;}n=n.parentElement;}})();
