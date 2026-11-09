/* LegalConsult.md: the building, the corridor, the flare, the cloud pages, the assistant, the request form. */
(function(){
/* the choices still open: change them here */
const LOOK=window.LC_LOOK={
  line:'#B1B0B9',                       /* his ruling 2026-11-06: black and gray, no orange. His grey bar on the black ground */
  lineOver:'#0C0805',                   /* black where a line crosses glass or marble */
  marble:{src:'img/marble_ground.webp',opacity:.2},   /* opacity 0 = no marble */
  glass:{on:true,blend:'screen',opacity:.75,x:576,w:288,h:900,stacked:{x:460,w:520,h:900}}   /* his PSD, the lamp's full height. Wider when stacked: bricks stay bricks */
};
const NS='http://www.w3.org/2000/svg';
const el=(t,a,p)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);p&&p.appendChild(e);return e;};
const $=s=>document.querySelector(s);
const phone=()=>matchMedia('(max-width:760px)').matches;
const stacked=()=>matchMedia('(max-width:1080px)').matches;
const still=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const seeded=s=>()=>(s=(s*16807)%2147483647)/2147483647;

/* ---------------- header + drawer ---------------- */
const top=$('#top'), drawer=$('#drawer'), burger=$('.burger');
if(top){ const on=()=>top.classList.toggle('solid',scrollY>40); on(); addEventListener('scroll',on,{passive:true}); }
if(burger&&drawer){
  let open=false;
  const focusables=()=>[...drawer.querySelectorAll('a[href],button:not([disabled])')];
  const set=(o,restore)=>{open=o;drawer.classList.toggle('open',o);burger.setAttribute('aria-expanded',o);drawer.setAttribute('aria-hidden',!o);
    drawer.inert=!o;document.documentElement.style.overflow=o?'hidden':'';document.body.style.overflow=o?'hidden':'';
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
  matchMedia('(max-width:1080px)').addEventListener('change',m=>{if(!m.matches&&open)set(false);});
}

/* ---------------- the lava spine ---------------- */
function defs(svg){
  const d=el('defs',{},svg);
  d.innerHTML=`<filter id="goo-${svg.id}" x="-50%" y="-10%" width="200%" height="120%">
    <feGaussianBlur in="SourceGraphic" stdDeviation="7" result="b"/>
    <feColorMatrix in="b" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9" result="g"/>
    <feComposite in="SourceGraphic" in2="g" operator="atop"/></filter>`;
  return d;
}
/* his blueprint draws the tube at x 684-729 (axis 706.5); SHIFT moves it onto the page centre, where spine, flare and clouds mirror */
const AXIS=706.5, SHIFT=720-AXIS;
function spine(svg,y0,y1,blobs,rnd,lo=y0,hi=y1){
  const g=el('g',{transform:`translate(${SHIFT} 0)`},svg);
  el('rect',{x:684,y:y0,width:45,height:y1-y0,fill:'#0C0805'},g);
  const liq=el('g',{filter:`url(#goo-${svg.id})`},g);
  el('rect',{x:AXIS-9,y:y0,width:18,height:y1-y0,fill:'#C65C29'},liq);
  for(let i=0;i<blobs;i++){
    const r=5+rnd()*6, a=lo+rnd()*(hi-lo), b=lo+rnd()*(hi-lo);
    const c=el('circle',{cx:AXIS,cy:a,r,fill:rnd()<.5?'#F15A24':'#F7931E'},liq);
    if(!still()){
      el('animate',{attributeName:'cy',values:`${a};${b};${a}`,dur:(9+rnd()*14)+'s',repeatCount:'indefinite',calcMode:'spline',keySplines:'.45 0 .55 1;.45 0 .55 1'},c);
      el('animate',{attributeName:'r',values:`${r};${r*1.3};${r}`,dur:(5+rnd()*6)+'s',repeatCount:'indefinite'},c);
    }
  }
  [[22.5,2.4,1],[15,1.2,.5]].forEach(([d,w,o])=>[AXIS-d,AXIS+d].forEach(cx=>el('rect',{x:cx-w/2,y:y0,width:w,height:y1-y0,fill:LOOK.line,opacity:o},g)));
}

/* ---------------- the building (hero) ---------------- */
const B=$('#building'), O=$('#over'), shaft=$('#shaft'), ground=$('.ground');
const pane=window.LC_PANE=()=>stacked()?LOOK.glass.stacked:LOOK.glass;
if(B){
  const d=defs(B), stairs=(window.LC_STAIRS||[]).filter(([x,y,w])=>!(w<3&&x>=680&&x<=730));
  const lines=(fill,p)=>{const g=el('g',{fill,transform:`translate(${SHIFT} 0)`},p);stairs.forEach(([x,y,w,h])=>el('rect',{x,y,width:w,height:h},g));return g;};
  /* the lines dissolve before the hero ends: no edge against the next section */
  d.insertAdjacentHTML('beforeend',`<linearGradient id="lg" gradientUnits="userSpaceOnUse" x1="0" y1="770" x2="0" y2="900"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient>
    <mask id="lfade" maskUnits="userSpaceOnUse" x="-400" y="-200" width="2240" height="1300"><rect x="-400" y="-200" width="2240" height="1300" fill="url(#lg)"/></mask>
    <filter id="vein" color-interpolation-filters="sRGB"><feComponentTransfer><feFuncR type="linear" slope="5" intercept="-.5"/><feFuncG type="linear" slope="5" intercept="-.5"/><feFuncB type="linear" slope="5" intercept="-.5"/></feComponentTransfer></filter>
    <mask id="mline" maskUnits="userSpaceOnUse" x="-2000" y="-2000" width="6000" height="6000"><image id="mimg" href="${LOOK.marble.src}" filter="url(#vein)" preserveAspectRatio="xMidYMid slice"/></mask>`);
  const wrap=el('g',{mask:'url(#lfade)'},B);
  lines(LOOK.line,wrap);
  if(LOOK.marble.opacity) el('g',{mask:'url(#mline)'},wrap).appendChild(lines(LOOK.lineOver));
  spine(B,-200,1100,18,seeded(11),-40,870);
  /* over the glass: his lines in black, clipped to the pane */
  el('defs',{},O).innerHTML='<clipPath id="pclipL"><rect id="prectL" y="-200" height="1300"/></clipPath><clipPath id="pclipR"><rect id="prectR" y="-200" height="1300"/></clipPath>';
  const of=el('g',{mask:'url(#lfade)'},O);
  /* gray over the dark half of his glass, black over the orange half */
  [['L',LOOK.line],['R',LOOK.lineOver]].forEach(([k,c])=>{const og=el('g',{'clip-path':`url(#pclip${k})`},of);
    lines(c,og);[697.5,742.5].forEach(x=>el('rect',{x:x-1.2,y:-200,width:2.4,height:1300,fill:c},og));});
  const fit=()=>{
    const s=stacked(), vb=s?'250 0 940 900':'0 0 1440 900', ar=s?'xMidYMid meet':'xMidYMax slice';
    [B,O].forEach(v=>{v.setAttribute('viewBox',vb);v.setAttribute('preserveAspectRatio',ar);});
    const P=pane(), rl=$('#prectL'), rr=$('#prectR'); rl.setAttribute('x',P.x); rl.setAttribute('width',720-P.x); rr.setAttribute('x',720); rr.setAttribute('width',P.x+P.w-720);
    const m=B.getScreenCTM(); if(!m) return;
    if(shaft) shaft.style.setProperty('--k',m.a);
    if(ground){const g=ground.getBoundingClientRect(), i=$('#mimg');
      i.setAttribute('x',(g.left-m.e)/m.a);i.setAttribute('y',(g.top-m.f)/m.d);i.setAttribute('width',g.width/m.a);i.setAttribute('height',g.height/m.a);}
    tube();
  };
  addEventListener('resize',fit); addEventListener('load',fit); setTimeout(fit);
  fit();
}
if(ground){ground.style.backgroundImage=`url(${LOOK.marble.src})`;ground.style.opacity=LOOK.marble.opacity;}

/* ---------------- one lamp: the tube runs on, same scale, through every section down to the flare ---------------- */
function tube(){
  const T=$('#runTube'), R=$('#run'); if(!T||!R||!B) return;
  const m=B.getScreenCTM(); if(!m) return;
  const k=m.a, W=R.clientWidth, H=R.offsetHeight, key=[W,H,k.toFixed(3)].join();
  if(T.dataset.key===key) return; T.dataset.key=key;
  T.innerHTML=''; T.id='runTube';
  T.setAttribute('viewBox',`${720-W/2/k} 0 ${W/k} ${H/k}`);
  defs(T); spine(T,-40,H/k+40,Math.round(H/k/90),seeded(5),18,H/k-18);
}
if($('#run')) new ResizeObserver(()=>tube()).observe($('#run'));

/* ---------------- the flare: the spine floods into the platform ---------------- */
const F=$('#flare');
if(F){
  defs(F);
  el('path',{d:'M697.5 -200 V340 C697.5 470 560 520 380 560 C220 596 60 640 -400 700 V1100 H1840 V700 C1380 640 1220 596 1060 560 C880 520 742.5 470 742.5 340 V-200 Z',fill:'#C65C29'},F);
  spine(F,-200,330,8,seeded(3),130,300);
  el('rect',{x:711,y:296,width:18,height:70,fill:'#C65C29'},F);   /* the liquid runs out of the tube into the flood */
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
  const body=el('path',{fill:'#fff'},svg);
  const ridge=el('path',{fill:'none',stroke:'#F7931E','stroke-width':1.4,opacity:.45},svg);
  const draw=()=>{const w=c.offsetWidth,h=c.offsetHeight,m=phone(),i=m?10:22,amp=m?14:40,s=+c.dataset.seed||7;
    body.setAttribute('d',paintEdge(w,h,i,amp,s));
    ridge.setAttribute('d',paintEdge(w,h,i,amp*.8,s+.35,m?9:16));};
  draw(); new ResizeObserver(draw).observe(c);
});

/* ---------------- shared ---------------- */
const Store=window.LCStore||null, REMOTE=!!(Store&&Store.remote);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const short=t=>{t=t.replace(/\s+/g,' ').trim();return t.length>60?t.slice(0,57)+'…':t;};
const contLink=id=>`<a href="cont.html#${encodeURIComponent(id)}">Urmăriți în cont</a>`;
if(Store) Store.me().then(r=>{document.querySelectorAll('[data-acct]').forEach(a=>{a.textContent=r.state==='out'?'Intră în cont':'Contul meu';});}).catch(()=>{});

/* client type: one choice shared by the assistant and the request form. Moldova is the only country. */
const pairs=[['cclient','dclient','client']];
const ctx={client:''};
try{Object.assign(ctx,JSON.parse(localStorage.getItem('lc.ctx')||'{}'));}catch(e){}
pairs.forEach(([a,b,k])=>{[a,b].forEach(id=>{const s=document.getElementById(id);if(!s)return;s.value=ctx[k]||'';
  s.addEventListener('change',()=>{ctx[k]=s.value;[a,b].forEach(o=>{const t=document.getElementById(o);if(t)t.value=s.value;});
    try{localStorage.setItem('lc.ctx',JSON.stringify(ctx));}catch(e){}});});});

/* ---------------- the assistant ----------------
   remote: answers from the server. static copy: no assistant is connected, the question is only recorded. */
const msgs=$('#msgs'), form=$('#composer'), q=$('#q');
let send=()=>true;
if(msgs&&form&&q){
  const KEY='lc.chat.v3', AI='Generat de AI · nevalidat', OK='Validat de consultant';
  let first='', caseId=null, busy=0, ctl=null, log=[];
  const mine=new Set(), seen={}, conv=[];
  const btn=form.querySelector('button[type=submit]'), live=$('#chatLive');
  const say=t=>{live.textContent='';setTimeout(()=>{live.textContent=t;},60);};
  const persist=()=>{try{sessionStorage.setItem(KEY,JSON.stringify({log:log.slice(-60),first,caseId,conv:conv.slice(-20),mine:[...mine],seen}));}catch(e){}};
  const node=(cls,meta,html)=>{const m=document.createElement('div');m.className='msg '+cls;m.innerHTML=(meta?`<span class="meta">${esc(meta)}</span>`:'')+html;msgs.appendChild(m);msgs.scrollTop=msgs.scrollHeight;return m;};
  const add=(cls,meta,html,o)=>{o=o||{};const m=node(cls,meta,html);if(!o.temp){const e={c:cls,m:meta,h:html};if(o.acts)e.a=o.acts;log.push(e);m._e=e;persist();}return m;};
  const track=c=>{if(!c)return;caseId=c.id;mine.add(c.id);seen[c.id]=c.status;};
  /* the one action under an AI answer: ask the consultant to validate it */
  const ACT='<div class="row"><button type="button" class="btn sm" data-a="val">Cere validarea consultantului</button></div>';
  const wire=(m,id)=>{const b=m.querySelector('[data-a=val]'),e=m._e||{};if(!b)return;if(e.d)b.disabled=true;
    b.onclick=()=>{b.disabled=true;e.d=1;Store.setStatus(id,'review','Validare cerută');seen[id]='review';caseId=null;first='';conv.length=0;
      add('sys','',`La consultant · nr. ${esc(id)}. ${contLink(id)}`);};};
  const greet=()=>add('ai','Asistent AI','Scrieți întrebarea. Dacă răspunsul depinde de țară sau de beneficiar, alegeți-le mai jos.');

  let saved=null;try{saved=JSON.parse(sessionStorage.getItem(KEY)||'null');}catch(e){}
  if(saved&&Array.isArray(saved.log)&&saved.log.length){
    log=saved.log;first=saved.first||'';caseId=saved.caseId||null;(saved.conv||[]).forEach(x=>conv.push(x));(saved.mine||[]).forEach(x=>mine.add(x));Object.assign(seen,saved.seen||{});
    log.forEach(e=>{const m=node(e.c,e.m,e.h);m._e=e;if(e.a)wire(m,e.a);});
  } else greet();
  $('#chatNew').addEventListener('click',()=>{if(ctl)ctl.abort();try{sessionStorage.removeItem(KEY);}catch(e){}
    msgs.innerHTML='';log=[];first='';caseId=null;conv.length=0;greet();q.focus();});
  const setBusy=on=>{btn.textContent=on?'Oprește':'Trimite';};

  if(REMOTE){
    const srcHTML=l=>`Surse<ul>${l.map(s=>`<li>${esc(s.ref||s.title||s.id)}${s.url?` · <a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">textul oficial</a>`:''}${s.verified?'':' <span class="unv">neverificată</span>'}</li>`).join('')}</ul>`;
    const reply=r=>{
      const R=r.reply||{}, c=r.case;
      if(R.kind==='clarify'){add('ai','Asistent AI · clarificare',esc(R.question));return R.question;}
      if(R.kind==='held'){add('sys','',esc(R.short));return R.short;}
      if(R.kind==='answer'&&R.visible){
        const steps=R.steps||[];
        const m=add('ai',AI+(r.mode==='kb'?' · din bază':''),`${esc(R.short)}${steps.length?`<ol>${steps.map(s=>`<li>${esc(s)}</li>`).join('')}</ol>`:''}${R.note?`<p>${esc(R.note)}</p>`:''}`+
          `<div class="src">${(R.sources||[]).length?srcHTML(R.sources):'Fără sursă în bază.'}<p>nr. ${esc(c.id)}</p></div>`+ACT,{acts:c.id});
        wire(m,c.id);return [R.short,...steps].join('\n');
      }
      if(c&&c.status==='review'){add('sys','',`Răspunsul trece la consultant · nr. ${esc(c.id)}. ${contLink(c.id)}`);return 'Răspunsul trece la consultant.';}
      const why=R.kind==='refer'&&R.short?R.short:'Consultantul preia cazul.';
      add('sys','',`${esc(why)}${c?` · nr. ${esc(c.id)}. ${contLink(c.id)}`:''}`);
      caseId=null;first='';conv.length=0;return why;
    };
    const rid=()=>{const a=new Uint8Array(12);crypto.getRandomValues(a);return 'r'+Array.from(a,b=>(b%36).toString(36)).join('')+Date.now().toString(36);};
    const fail=(e,text,id)=>{
      if(e.aborted){if(!q.value)q.value=text;say('Oprit.');q.focus();return;}
      const msg=e.status===429?e.message:e.timeout?'Răspunsul durează prea mult. Încercați din nou.':e.offline?'Nu există legătură cu serverul.':'Asistentul nu a răspuns.';
      const m=add('sys err','',esc(msg)+(e.status===429?'':' <button type="button" class="linkbtn" data-retry>Încearcă din nou</button>'),{temp:true});
      m.setAttribute('role','alert');const b=m.querySelector('[data-retry]');if(b)b.onclick=()=>{m.remove();ask(text,id);};
    };
    /* one requestId per question: a retry reuses it, so the server never opens a second case */
    const ask=async(text,id=rid())=>{
      if(busy)return;
      conv.push({role:'user',text});busy++;ctl=new AbortController();setBusy(true);
      const w=add('ai','Asistent AI','Se analizează întrebarea.',{temp:true});msgs.setAttribute('aria-busy','true');
      try{
        const r=await Store.call('/api/ask',{messages:conv.slice(-20),country:'MD',client:ctx.client,caseId,requestId:id},{signal:ctl.signal,timeout:90000});
        w.remove();track(r.case);conv.push({role:'assistant',text:reply(r)});persist();say('Răspuns primit.');Store.refresh().catch(()=>{});
      }catch(e){w.remove();conv.pop();persist();fail(e,text,id);}
      finally{msgs.removeAttribute('aria-busy');busy--;ctl=null;setBusy(false);}
    };
    send=text=>{text=(text||'').trim();if(!text)return true;if(busy)return false;
      add('user','Dvs.',esc(text));q.value='';if(!first)first=text;ask(text);return true;};
  } else {
    send=text=>{text=(text||'').trim();if(!text)return true;
      add('user','Dvs.',esc(text));q.value='';
      const c=Store?Store.create({kind:'question',domain:'Altele',title:short(text),question:text,status:'nou',note:'Întrebare primită'}):null;
      if(c){mine.add(c.id);seen[c.id]=c.status;}
      add('sys','',`Asistentul nu este conectat în această versiune.${c?` Întrebarea e înregistrată · nr. ${esc(c.id)}. ${contLink(c.id)}`:''}`);
      return true;};
  }
  form.addEventListener('submit',e=>{e.preventDefault();if(ctl){ctl.abort();return;}send(q.value);});
  q.addEventListener('keydown',e=>{if(e.key==='Escape'&&ctl){e.preventDefault();ctl.abort();return;}
    if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();if(!ctl)send(q.value);}});
  /* the consultant works in admin.html: the answer lands in this chat */
  if(Store) Store.on(()=>{let ch=false;mine.forEach(id=>{const c=Store.get(id);if(!c||c.status===seen[id])return;const was=seen[id];seen[id]=c.status;ch=true;
    if((c.status==='validated'||c.status==='delivered')&&(was!=='validated'||c.status!=='delivered')){
      add('human',OK+(c.corrected?' · corectat':''),Store.text(c.answer||c.ai)+`<div class="src">nr. ${esc(c.id)} · ${contLink(c.id)}</div>`);say('Răspuns validat de consultant.');}
    else if(c.status==='taken') add('human','Consultant','Cazul este preluat de consultant.');
    else if(c.status==='rejected') add('sys','',`Consultantul corectează răspunsul · nr. ${esc(c.id)}`);
  });if(ch)persist();});
}

/* the board's question box hands over to the assistant */
const ha=$('#heroAsk'), hq=$('#heroQ');
if(ha&&hq){
  const go=()=>{const t=hq.value;if(!t.trim())return;$('#agent').scrollIntoView({behavior:still()?'auto':'smooth'});
    setTimeout(()=>{if(send(t)===false&&q)q.value=t;q.focus({preventScroll:true});},still()?0:500);hq.value='';};
  ha.addEventListener('submit',e=>{e.preventDefault();go();});
  hq.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();go();}});
}

/* ---------------- request: document, consultation, declaration, e-Factura ---------------- */
const df=$('#docForm'), rc=$('#receipt');
if(df&&rc){
  const type=$('#dtype'), err=$('#dErr');
  document.addEventListener('click',e=>{const a=e.target.closest('[data-type]');if(a)type.value=a.dataset.type;});
  const fail=t=>{err.textContent=t;err.hidden=false;};
  const done=id=>{$('#rno').textContent=id;$('#rlink').href='cont.html#'+encodeURIComponent(id);df.hidden=true;rc.hidden=false;rc.focus();};
  $('#again').addEventListener('click',()=>{df.reset();pairs.forEach(([,b,k])=>{$('#'+b).value=ctx[k]||'';});df.hidden=false;rc.hidden=true;type.focus();});
  df.addEventListener('submit',e=>{e.preventDefault();err.hidden=true;
    const question=$('#ddesc').value.trim(), contact=$('#dmail').value.trim();
    if(!question){fail('Completați descrierea.');$('#ddesc').focus();return;}
    if(!contact){fail('Completați telefonul sau e-mailul.');$('#dmail').focus();return;}
    const kind=type.value, title=type.options[type.selectedIndex].text, country='MD', client=$('#dclient').value;
    if(REMOTE){const b=df.querySelector('button[type=submit]');b.disabled=true;
      Store.call('/api/cases',{type:kind,title,question,contact,country,client})
        .then(r=>{done(r.case.id);Store.refresh().catch(()=>{});})
        .catch(x=>fail(x.message||'Nu s-a trimis. Încercați din nou.'))
        .finally(()=>{b.disabled=false;});
      return;}
    const c=Store.create({kind,domain:'Altele',title,question,contact,paid:false,status:'nou',note:'Solicitare primită'});
    done(c.id);});
}
})();
