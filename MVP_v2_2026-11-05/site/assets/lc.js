/* LegalConsult.md — page behaviour: the building, the clouds, the assistant, the service form. */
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
/* one axis for everything: the blueprint draws the tube at x 684–729 (axis 706.5);
   SHIFT moves it onto the page centre (720), where the corridor spine, the flare and the clouds mirror */
const AXIS=706.5, SHIFT=720-AXIS;
function spine(svg,y0,y1,blobs,rnd){
  const g=el('g',{transform:`translate(${SHIFT} 0)`},svg);
  el('rect',{x:684,y:y0,width:45,height:y1-y0,fill:'#140d08'},g);
  const liq=el('g',{filter:`url(#goo-${svg.id})`},g);
  el('rect',{x:AXIS-9,y:y0,width:18,height:y1-y0,fill:'#e8731f'},liq);
  const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
  /* blobs ride the axis, so every bulge is mirrored; at full swell they stay inside the inner lines */
  for(let i=0;i<blobs;i++){
    const r=5+rnd()*6, a=y0+rnd()*(y1-y0), b=y0+rnd()*(y1-y0);
    const c=el('circle',{cx:AXIS,cy:a,r,fill:rnd()<.5?'#e8731f':'#f39a3d'},liq);
    if(!still){
      el('animate',{attributeName:'cy',values:`${a};${b};${a}`,dur:(9+rnd()*14)+'s',repeatCount:'indefinite',calcMode:'spline',keySplines:'.45 0 .55 1;.45 0 .55 1'},c);
      el('animate',{attributeName:'r',values:`${r};${r*1.3};${r}`,dur:(5+rnd()*6)+'s',repeatCount:'indefinite'},c);
    }
  }
  /* walls and inner lines, mirrored on the axis */
  [[22.5,2.4,1],[15,1.2,.5]].forEach(([d,w,o])=>[AXIS-d,AXIS+d].forEach(cx=>el('rect',{x:cx-w/2,y:y0,width:w,height:y1-y0,fill:'#efe6da',opacity:o},g)));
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
  const st=el('g',{fill:'#efe6da',transform:`translate(${SHIFT} 0)`},B);
  /* vertical lines inside the tube belong to the spine, which draws its own symmetric walls */
  (window.LC_STAIRS||[]).forEach(([x,y,w,h])=>{ if(w<3&&x>=680&&x<=730) return; el('rect',{x,y,width:w,height:h},st); });
  spine(B,-200,1100,18,rnd);
  const lab=(x,y,t,rot)=>{const e=el('text',{x,y,fill:'#efe6da','font-family':'ui-monospace,Menlo,monospace','font-size':12,'letter-spacing':3,opacity:.7},B);e.textContent=t;if(rot)e.setAttribute('transform',`rotate(90 ${x} ${y})`);};
  lab(AXIS+SHIFT-6,150,'CORIDOR',1);
  const fit=()=>{ if(mobile()){B.setAttribute('viewBox','250 100 940 820');B.setAttribute('preserveAspectRatio','xMidYMid meet');B.style.aspectRatio='940/820';}
                  else{B.setAttribute('viewBox','0 0 1440 900');B.setAttribute('preserveAspectRatio','xMidYMid slice');B.style.aspectRatio='';} };
  fit(); addEventListener('resize',fit);
}

/* ---------------- the flare ---------------- */
const F=$('#flare');
if(F){
  defs(F);
  el('rect',{x:-400,y:-200,width:2240,height:1300,fill:'#0c0a08'},F);
  el('path',{d:'M697.5 -200 V340 C697.5 470 560 520 380 560 C220 596 60 640 -400 700 V1100 H1840 V700 C1380 640 1220 596 1060 560 C880 520 742.5 470 742.5 340 V-200 Z',fill:'#e8731f'},F);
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

/* ---------------- the assistant ----------------
   remote (server.py): real answers from Claude + the fiscal knowledge base, cases on the server.
   static: a scripted demo, cases saved in LCStore (localStorage). */
const Store=window.LCStore||null;
const REMOTE=!!(Store&&Store.remote);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const reduced=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const msgs=$('#msgs'), quick=$('#quick'), form=$('#composer'), q=$('#q');
let send=()=>true;

/* context: country + client type, shared by the chat and the service form */
const ctx={country:'',client:''};
try{Object.assign(ctx,JSON.parse(localStorage.getItem('lc.ctx')||'{}'));}catch(e){}
const ctxBox=$('#chatCtx');
function setCtx(k,v){
  ctx[k]=ctx[k]===v?'':v;
  try{localStorage.setItem('lc.ctx',JSON.stringify(ctx));}catch(e){}
  paintCtx();
}
function paintCtx(){
  if(ctxBox) ctxBox.querySelectorAll('button[data-k]').forEach(b=>{const on=ctx[b.dataset.k]===b.dataset.v;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);});
  document.querySelectorAll('#deadlines li[data-c]').forEach(li=>{li.hidden=!!ctx.country&&li.dataset.c!==ctx.country;});
  const dc=$('#dcountry'), dk=$('#dclient');
  if(dc&&!dc.dataset.touched) dc.value=ctx.country; if(dk&&!dk.dataset.touched) dk.value=ctx.client;
}
if(ctxBox) ctxBox.addEventListener('click',e=>{const b=e.target.closest('button[data-k]');if(b)setCtx(b.dataset.k,b.dataset.v);});
paintCtx();
const side=$('#chatNote');
if(side&&REMOTE) Store.call('/api/health').then(h=>{side.textContent=h.ai?'Răspunsuri AI din baza fiscală LegalConsult. Sursele sunt ciorne până la validare.':'Mod bază de cunoștințe: răspunsuri din bază, fără AI.';}).catch(()=>{});

/* the scripted demo answers (static mode only) */
const ANS={
  tva:{lead:'Înregistrarea în TVA depinde de țară și de cifra de afaceri.',items:['Moldova: obligatorie peste plafonul din Codul fiscal, în 12 luni consecutive','România: peste plafonul de scutire pentru întreprinderi mici','Declarația de TVA: lunar, până la 25 a lunii următoare','Consultantul confirmă plafonul în vigoare'],domain:'TVA',title:'Înregistrare în TVA'},
  efact:{lead:'În România e-Factura e obligatorie pentru B2B și B2C. În Moldova depinde de categoria contribuabilului.',items:['România: transmitere în 5 zile lucrătoare, format XML','România: acces prin SPV, cu certificat digital','Moldova: sistemul e-Factura al SFS, cu semnătură electronică','Vă putem configura contul'],domain:'e-Factura',title:'e-Factura'},
  decl:{lead:'Declarația anuală a persoanei fizice: CET18 în Moldova, D212 în România.',items:['Moldova: CET18 până la 30 aprilie','România: D212 până la 25 mai','Pregătiți contractele, extrasele și dovezile de plată','O putem depune noi, cu împuternicire'],domain:'Declarații',title:'Declarația anuală'},
  general:{lead:'Depinde de țară, de tipul de venit și de termene.',items:['Spuneți țara: Moldova sau România','Firmă sau persoană fizică','Păstrați actele și dovezile de plată'],domain:'Altele',title:'Întrebare fiscală'}
};
const ansHTML=a=>`<h4>Pe scurt</h4>${esc(a.lead)}<ol>${a.items.map(i=>`<li>${esc(i)}</li>`).join('')}</ol>`;
const ansText=a=>'Pe scurt: '+a.lead+'\n'+a.items.map((i,k)=>`${k+1}. ${i}`).join('\n');
const topicOf=t=>/tva|plătitor|platitor|plafon/i.test(t)?'tva':/factur|spv/i.test(t)?'efact':/declara|cet18|d212|unic|chiri|venit/i.test(t)?'decl':'general';
const short=t=>{t=t.replace(/\s+/g,' ').trim();return t.length>60?t.slice(0,57)+'…':t;};
const fallbackNo=()=>{const d=new Date();return 'LC-'+String(d.getFullYear()%100).padStart(2,'0')+String(d.getMonth()+1).padStart(2,'0')+'-'+(1000+Math.floor(Math.random()*9000));};
const contLink=id=>`<a href="cont.html#${encodeURIComponent(id)}">Urmăriți în cont →</a>`;
const SENS=/control fiscal|inspec|contesta|executor|executare|sechest|poprire|instan|citați|citati|penal/i;
const SERVICE={tva:'Înregistrare TVA',efact:'Configurare e-Factura',decl:'Declarație fiscală'};

if(msgs&&quick&&form&&q){
  const KEY='lc.chat.v1';                       /* this tab's conversation (sessionStorage) */
  let stage=0, topic='general', first='', caseId=null, busy=0, ctl=null, curChips=[];
  const mine=new Set(), seen={}, conv=[];
  let log=[];                                   /* persisted messages: {c:class,m:meta,h:html,a:case id with buttons,d:pressed} */
  const AI='Generat de AI · nevalidat', OK='Validat de consultant';
  const sendBtn=form.querySelector('button[type=submit]'), live=$('#chatLive');
  const say=t=>{if(!live)return;live.textContent='';setTimeout(()=>{live.textContent=t;},60);};
  const persist=()=>{try{sessionStorage.setItem(KEY,JSON.stringify({v:1,log:log.slice(-60),stage,topic,first,caseId,conv:conv.slice(-20),mine:[...mine],seen,chips:curChips}));}catch(e){}};
  const node=(cls,meta,html)=>{const m=document.createElement('div');m.className='msg '+cls;m.innerHTML=(meta?`<span class="meta">${esc(meta)}</span>`:'')+html;msgs.appendChild(m);msgs.scrollTop=msgs.scrollHeight;return m;};
  /* o.temp: not saved (waiting bubble, errors); o.acts: case id for the two buttons */
  const add=(cls,meta,html,o)=>{o=o||{};const m=node(cls,meta,html);if(!o.temp){const e={c:cls,m:meta,h:html};if(o.acts)e.a=o.acts;log.push(e);m._e=e;persist();}return m;};
  const chips=l=>{curChips=l.slice();quick.innerHTML='';l.forEach(t=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.onclick=()=>send(t);quick.appendChild(b);});persist();};
  const typing=(fn,ms=700)=>{busy++;const t=add('ai','Asistent','· · ·',{temp:true});t.setAttribute('aria-hidden','true');setTimeout(()=>{t.remove();busy--;fn();},ms);};
  const save=p=>{if(!Store)return {id:fallbackNo()};const c=Store.create(p);mine.add(c.id);seen[c.id]=c.status;return c;};
  const track=c=>{if(!c)return;caseId=c.id;mine.add(c.id);seen[c.id]=c.status;};
  const ctxLabel=()=>[ctx.country==='MD'?'Moldova':ctx.country==='RO'?'România':'',ctx.client==='firma'?'Firmă':ctx.client==='persoana'?'Persoană fizică':''].filter(Boolean).join(' · ');
  const youMeta=()=>'Dvs.'+(ctxLabel()?' · '+ctxLabel():'');
  /* the two buttons under an answer */
  const answerActs=(m,id)=>{
    const e=m._e||{}, done=e.d||(e.d={});
    const vb=m.querySelector('[data-a=val]'), db=m.querySelector('[data-a=doc]');
    if(done.val&&vb) vb.disabled=true; if(done.doc&&db) db.disabled=true;
    if(vb) vb.onclick=ev=>{ev.currentTarget.disabled=true;done.val=1;
      if(Store)Store.setStatus(id,'review','Verificare cerută'); seen[id]='review';
      caseId=null; first=''; stage=0; conv.length=0;   /* the next question opens a new case */
      add('sys','',`Trimis consultantului · nr. ${esc(id)}<br>Răspunsul verificat apare aici și în cont. ${contLink(id)}`);};
    if(db) db.onclick=ev=>{ev.currentTarget.disabled=true;done.doc=1;persist();prefillDoc(topic,first);
      add('ai','Asistent','Completați detaliile și primiți serviciul în cont. <a href="#documente">Completează →</a>');};
  };
  const ACTS='<div class="acts"><button type="button" class="btn btn-green btn-sm" data-a="val">Cere verificarea</button><button type="button" class="btn btn-line-ink btn-sm" data-a="doc">Vreau serviciul</button></div>';
  const greet=()=>{add('ai','Asistent','Bună ziua. Întrebați despre taxe, declarații sau e-Factura. Alegeți țara de mai sus, dacă știți.');
    chips(['Mă înregistrez în TVA?','e-Factura: ce trebuie să fac?','Declarația anuală','Am primit un control fiscal']);};

  /* restore this tab's conversation, or start one */
  let saved=null; try{saved=JSON.parse(sessionStorage.getItem(KEY)||'null');}catch(e){}
  if(saved&&saved.v===1&&Array.isArray(saved.log)&&saved.log.length){
    log=saved.log; stage=saved.stage|0; topic=saved.topic||'general'; first=saved.first||''; caseId=saved.caseId||null;
    (saved.conv||[]).forEach(x=>conv.push(x)); (saved.mine||[]).forEach(x=>mine.add(x)); Object.assign(seen,saved.seen||{});
    log.forEach(e=>{const m=node(e.c,e.m,e.h);m._e=e;if(e.a)answerActs(m,e.a);});
    chips(saved.chips||[]);
  } else greet();
  const fresh=$('#chatNew');
  if(fresh) fresh.addEventListener('click',()=>{
    if(ctl) ctl.abort();
    try{sessionStorage.removeItem(KEY);}catch(e){}
    msgs.innerHTML=''; log=[]; stage=0; topic='general'; first=''; caseId=null; conv.length=0;
    greet(); say('Conversație nouă.'); q.focus();
  });

  /* waiting / busy: the send button becomes the stop button */
  const setBusy=on=>{
    if(!sendBtn) return;
    sendBtn.textContent=on?'Oprește':'Trimite';
    sendBtn.classList.toggle('btn-orange',!on); sendBtn.classList.toggle('btn-line-ink',on);
    sendBtn.setAttribute('aria-label',on?'Oprește răspunsul':'Trimite întrebarea');
    quick.querySelectorAll('button').forEach(b=>{b.disabled=on;});
  };

  if(REMOTE){
    /* real assistant */
    const srcHTML=l=>{const unv=l.some(s=>!s.verified);
      return `<b class="src-h">Surse</b><ul class="src-l">${l.map(s=>`<li>${esc(s.ref)}${s.url?` · <a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">textul oficial<span class="sr"> (se deschide în filă nouă)</span></a>`:''}${s.verified?'':' <span class="unv">neverificată</span>'}</li>`).join('')}</ul>`+
        (unv?'<p class="src-f">Neverificată: consultantul nu a confirmat încă textul acestei surse.</p>':'');};
    const reply=(r)=>{
      const R=r.reply||{}, c=r.case;
      if(R.kind==='clarify'){add('ai','Asistent · clarificare',esc(R.question));chips(R.options||[]);return R.question;}
      if(R.kind==='held'){add('sys','',esc(R.short));return R.short;}
      const steps=(R.steps||[]).length?`<ol>${R.steps.map(s=>`<li>${esc(s)}</li>`).join('')}</ol>`:'';
      if(R.kind==='answer'&&R.visible){
        topic=topicOf(first+' '+(R.domain||''));
        const m=add('ai',AI+(r.mode==='kb'?' · din bază':''),`<h4>Pe scurt</h4>${esc(R.short)}${steps}${R.note?`<p class="note">${esc(R.note)}</p>`:''}`+
          `<div class="src">${(R.sources||[]).length?srcHTML(R.sources):'Fără sursă în bază.'}<p class="src-no">nr. ${esc(c.id)} · informativ până la validare</p></div>${ACTS}`,{acts:c.id});
        answerActs(m,c.id);
        return [R.short,...(R.steps||[])].join('\n');
      }
      if(c&&c.status==='review'){add('sys','',`Răspunsul e pregătit și trece la consultant · nr. ${esc(c.id)}<br>Primiți răspunsul validat aici și în cont. ${contLink(c.id)}`);return 'Răspunsul trece la consultant.';}
      const why=R.kind==='refer'&&R.short?R.short:(R.sensitive?'Caz sensibil. Consultantul preia cazul și vă scrie în cont.':'Consultantul preia cazul.');
      add('sys','',`Caz transmis consultantului · nr. ${esc(c?c.id:'—')}<br>${esc(why)} ${c?contLink(c.id):''}`);
      caseId=null; first=''; conv.length=0;
      return why;
    };
    /* real answers take 10–40 s: the text changes so the wait never looks frozen */
    const waiting=()=>{
      const t=add('ai wait','Asistent',`<span class="w-a" aria-hidden="true"><span class="think" data-w>Analizez întrebarea</span><span class="w-s" data-s>Caut în baza fiscală.</span></span><button type="button" class="linkbtn w-x" data-x>Anulează</button>`,{temp:true});
      t.querySelector('[data-x]').onclick=()=>{if(ctl)ctl.abort();};
      msgs.setAttribute('aria-busy','true'); say('Asistentul analizează întrebarea. Apăsați Escape pentru a anula.');
      const set=(a,b)=>{const w=t.querySelector('[data-w]'),s=t.querySelector('[data-s]');if(w)w.textContent=a;if(s)s.textContent=b;};
      const tm=[setTimeout(()=>set('Verific sursele','Un răspuns complet durează de obicei 10–40 de secunde.'),8000),
                setTimeout(()=>{set('Încă lucrez','Întrebarea cere mai multă analiză. Puteți anula oricând.');say('Încă lucrez.');},25000)];
      return ()=>{tm.forEach(clearTimeout);t.remove();msgs.removeAttribute('aria-busy');};
    };
    const newRid=()=>{const a=new Uint8Array(12);crypto.getRandomValues(a);return 'r'+Array.from(a,b=>(b%36).toString(36)).join('')+Date.now().toString(36);};
    const fail=(e,text,rid)=>{
      if(e.aborted){
        if(!q.value) q.value=text;
        add('sys','','Oprit. Întrebarea e din nou în câmpul de mai jos. Modificați-o sau trimiteți-o din nou.',{temp:true});
        say('Oprit.'); q.focus(); return;}
      const msg=e.status===429?e.message:e.timeout?'Răspunsul durează prea mult. Încercați din nou sau scrieți întrebarea mai scurt.'
        :e.offline?'Nu am legătură cu serverul. Verificați internetul și încercați din nou.':'Asistentul nu a răspuns. Încercați din nou.';
      const m=add('sys err','',esc(msg)+(e.status===429?'':'<br><button type="button" class="btn btn-line-ink btn-sm" data-retry>Încearcă din nou</button>'),{temp:true});
      m.setAttribute('role','alert');
      const rb=m.querySelector('[data-retry]'); if(rb) rb.onclick=()=>{m.remove();ask(text,rid);};
    };
    /* one requestId per question: a retry reuses it, so the server never opens a second case */
    const ask=async(text,rid=newRid())=>{
      if(busy) return;
      conv.push({role:'user',text});
      busy++; ctl=new AbortController(); setBusy(true); const stop=waiting();
      try{
        const r=await Store.call('/api/ask',{messages:conv.slice(-20),country:ctx.country,client:ctx.client,caseId,requestId:rid},{signal:ctl.signal,timeout:90000});
        stop(); track(r.case);
        conv.push({role:'assistant',text:reply(r)}); persist();
        say('Răspuns primit.');
        Store.refresh().catch(()=>{});
      }catch(e){
        stop(); conv.pop(); persist(); fail(e,text,rid);
      }finally{busy--;ctl=null;setBusy(false);}
    };
    send=text=>{
      text=(text||'').trim(); if(!text) return true; if(busy) return false;
      add('user',youMeta(),esc(text)); quick.innerHTML=''; curChips=[]; q.value='';
      if(/^moldova\b/i.test(text)) setCtx('country','MD'); else if(/^rom[aâ]nia\b/i.test(text)) setCtx('country','RO');
      if(!first) first=text;
      ask(text); return true;
    };
  } else {
    /* scripted demo */
    send=text=>{
      text=(text||'').trim(); if(!text) return true; if(busy) return false;
      add('user',youMeta(),esc(text)); quick.innerHTML=''; curChips=[]; q.value='';
      if(SENS.test(text)){
        const c=save({kind:'question',domain:'Control fiscal',title:short(text),question:text,status:'sens',sensitive:true,note:'Agentul nu a răspuns. Marcat sensibil.'});
        typing(()=>add('sys','',`Caz sensibil. Transmis consultantului · nr. ${esc(c.id)}<br>Consultantul preia cazul și vă scrie în cont. ${contLink(c.id)}`));
        stage=9; persist(); return true;}
      if(stage===0){
        first=text; topic=topicOf(text);
        typing(()=>{
          if(topic==='tva'){add('ai','Asistent · clarificare','Moldova sau România? Firmă sau persoană fizică?');chips(['Moldova, SRL','România, SRL']);}
          else if(topic==='efact'){add('ai','Asistent · clarificare','Pentru ce țară? Facturați firme sau persoane fizice?');chips(['România, către firme','Moldova']);}
          else if(topic==='decl'){add('ai','Asistent · clarificare','Ce venituri ați avut? Chirii, vânzări, venituri din străinătate?');chips(['Chirie','Vânzare de imobil']);}
          else{add('ai','Asistent · clarificare','Pentru ce țară întrebați și sunteți firmă sau persoană fizică?');chips(['Moldova, persoană fizică','România, firmă']);}
        }); stage=1; persist(); return true;}
      if(stage===1){
        const a=ANS[topic];
        const c=save({kind:'question',domain:a.domain,title:topic==='general'?short(first):a.title,
          question:first+'\n'+text,ai:ansText(a),status:'ai',note:'Răspuns AI trimis'});
        caseId=c.id;
        typing(()=>{
          const m=add('ai',AI,ansHTML(a)+`<div class="src">Demonstrație. Sursele apar în versiunea cu AI.<p class="src-no">nr. ${esc(c.id)} · informativ până la validare</p></div>${ACTS}`,{acts:c.id});
          answerActs(m,c.id);
        }); stage=2; persist(); return true;}
      if(caseId&&Store){const c=Store.get(caseId);if(c)Store.update(caseId,{question:c.question+'\n'+text},'Detaliu adăugat de beneficiar');}
      typing(()=>add('ai',AI,'Am notat. Puteți cere verificarea consultantului.'));
      return true;
    };
  }
  form.addEventListener('submit',e=>{e.preventDefault();if(ctl){ctl.abort();return;}send(q.value);});
  q.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&ctl){e.preventDefault();ctl.abort();return;}
    if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();if(!ctl)send(q.value);}
  });
  /* the composer grows with the text, up to its max-height */
  const grow=()=>{q.style.height='auto';q.style.height=Math.min(q.scrollHeight+2,140)+'px';};
  q.addEventListener('input',grow);
  /* the consultant works in admin.html: the answer lands in this chat */
  const validatedAt=c=>{const h=(c.history||[]).filter(x=>x.status==='validated').pop();return h?Store.date(h.at):'';};
  if(Store) Store.on(()=>{let changed=false;mine.forEach(id=>{const c=Store.get(id);if(!c||c.status===seen[id])return;const was=seen[id];seen[id]=c.status;changed=true;
    if(c.status==='validated'||c.status==='delivered'){ if(was!=='validated'||c.status!=='delivered'){const w=validatedAt(c);
      add('human',OK+(c.corrected?' · corectat':''),Store.text(c.answer||c.ai)+
        `<p class="v-note">Verificat și asumat de consultant${w?' · '+esc(w):''}. Are valoare de consultație.</p><div class="src">nr. ${esc(c.id)} · ${contLink(c.id)}</div>`);
      say('Răspuns validat de consultant.');}}
    else if(c.status==='taken') add('human','Consultant · a preluat cazul','Am preluat cazul. Vă scriu în cont cu pașii următori.');
    else if(c.status==='rejected') add('sys','',`Consultantul corectează răspunsul · nr. ${esc(c.id)}`);
  });if(changed)persist();});
}
/* hero question box + examples start the conversation */
const ha=$('#heroAsk'), hq=$('#heroQ');
if(ha&&hq){
  const go=t=>{if(!t.trim())return;const ag=$('#agent');if(ag)ag.scrollIntoView({behavior:reduced()?'auto':'smooth'});
    setTimeout(()=>{if(send(t)===false&&q)q.value=t;if(q)q.focus({preventScroll:true});},reduced()?0:500);hq.value='';};
  ha.addEventListener('submit',e=>{e.preventDefault();go(hq.value);});
  hq.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();go(hq.value);}});
  document.querySelectorAll('.ex a[data-q]').forEach(a=>a.onclick=e=>{e.preventDefault();go(a.dataset.q);});
}

/* ---------------- service request ---------------- */
const df=$('#docForm'), rc=$('#receipt');
function prefillDoc(topic,txt){
  const s=$('#dtype'), d=$('#ddesc'); if(!s||!d) return;
  s.value=SERVICE[topic]||'Consultație fiscală';
  if(!d.value) d.value=txt;
}
if(df&&rc){
  ['dcountry','dclient'].forEach(k=>{const f=$('#'+k);if(f)f.addEventListener('change',()=>{f.dataset.touched=1;});});
  df.addEventListener('input',e=>{if(e.target.setCustomValidity)e.target.setCustomValidity('');});
  const steps=(i,l)=>l.map((s,k)=>`<li class="${k<i?'done':k===i?'now':''}">${esc(s)}</li>`).join('');
  const TR=(Store&&Store.TRACK.document)||['Primită','Proiect generat de AI','Verificare','Validat','Gata în cont'];
  const done=id=>{
    $('#rno').textContent=id;
    const tr=rc.querySelector('.track'); if(tr) tr.innerHTML=steps(REMOTE?1:2,TR);
    let more=rc.querySelector('.rc-more');
    if(!more){more=document.createElement('p');more.className='rc-more';rc.appendChild(more);}
    more.innerHTML=`<a class="btn btn-ink btn-sm" href="cont.html#${encodeURIComponent(id)}">Urmăriți în cont</a> <button type="button" class="btn btn-line-ink btn-sm" data-a="again">Altă solicitare</button>`;
    more.querySelector('[data-a=again]').onclick=()=>{df.reset();df.style.display='';rc.classList.remove('show');paintCtx();$('#dtype').focus();};
    df.style.display='none'; rc.classList.add('show'); rc.setAttribute('tabindex','-1'); rc.focus();
  };
  df.addEventListener('submit',e=>{e.preventDefault();
    ['dmail','ddesc'].forEach(k=>{const f=$('#'+k);f.setCustomValidity(f.value.trim()?'':'Completați câmpul.');});
    if(!df.checkValidity()){df.reportValidity();return;}
    const type=$('#dtype').value, contact=$('#dmail').value.trim(), desc=$('#ddesc').value.trim();
    const country=($('#dcountry')||{}).value||'', client=($('#dclient')||{}).value||'';
    const domain=/TVA/.test(type)?'TVA':/e-Factura/.test(type)?'e-Factura':/juridic/i.test(type)?'Juridic':/Contabilitate|Salarii/.test(type)?'Salarii':'Declarații';
    if(REMOTE){
      const btn=df.querySelector('button[type=submit]'); btn.disabled=true;
      Store.call('/api/cases',{title:type,question:desc,contact,country,client,domain})
        .then(r=>{done(r.case.id);Store.refresh().catch(()=>{});})
        .catch(err=>{const f=$('#ddesc');f.setCustomValidity(err.message||'Nu s-a trimis. Încercați din nou.');df.reportValidity();})
        .finally(()=>{btn.disabled=false;});
      return;
    }
    let id;
    if(Store){
      const c=Store.create({kind:'document',domain,title:type,question:desc,contact,paid:false,status:'nou',note:'Solicitare primită'});
      Store.update(c.id,{status:'ai',ai:`Proiect generat de AI: ${type}.\nDate primite: ${desc}\nDe completat de consultant: [acte necesare, termene].`},'Proiect generat de AI');
      Store.setStatus(c.id,'review','Verificare în curs'); id=c.id;
    } else id=fallbackNo();
    done(id);});
}
})();
/* ?from=<id> hides everything before that element (for review screenshots) */
(function(){const id=new URLSearchParams(location.search).get('from');const t=id&&document.getElementById(id);if(!t)return;
  let n=t;while(n&&n!==document.body){let p=n.previousElementSibling;while(p){if(!p.matches('header,.drawer,svg[width="0"]'))p.style.display='none';p=p.previousElementSibling;}n=n.parentElement;}})();
