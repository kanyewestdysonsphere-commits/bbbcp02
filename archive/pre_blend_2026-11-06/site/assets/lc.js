/* LegalConsult.md: the board (Untitled-5), the join (spine sheet), the cloud pages, the assistant, the request form. */
(function(){
const NS='http://www.w3.org/2000/svg';
const el=(t,a,p)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);p&&p.appendChild(e);return e;};
const $=s=>document.querySelector(s);
const phone=()=>matchMedia('(max-width:820px)').matches;
const still=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const seeded=s=>()=>(s=(s*16807)%2147483647)/2147483647;

/* ---------------- the lava: every blob rides the axis, so tube and animation stay symmetric ---------------- */
const AXIS=706.5;
function lava(svg,y0,y1,blobs,rnd){
  const id='goo-'+svg.id, d=el('defs',{},svg);
  d.innerHTML=`<filter id="${id}" filterUnits="userSpaceOnUse" x="660" y="${y0-40}" width="93" height="${y1-y0+80}">
    <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="b"/>
    <feColorMatrix in="b" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9" result="g"/>
    <feComposite in="SourceGraphic" in2="g" operator="atop"/></filter>`;
  const g=el('g',{filter:`url(#${id})`},svg);
  el('rect',{x:AXIS-9,y:y0,width:18,height:y1-y0,fill:'#C65C29'},g);
  for(let i=0;i<blobs;i++){
    const r=6+rnd()*4, a=y0+rnd()*(y1-y0), b=y0+rnd()*(y1-y0);
    const c=el('circle',{cx:AXIS,cy:a,r,fill:rnd()<.5?'#F15A24':'#F7931E'},g);
    if(!still()){
      el('animate',{attributeName:'cy',values:`${a};${b};${a}`,dur:(9+rnd()*14)+'s',repeatCount:'indefinite',calcMode:'spline',keySplines:'.45 0 .55 1;.45 0 .55 1'},c);
      el('animate',{attributeName:'r',values:`${r};${r*1.25};${r}`,dur:(5+rnd()*6)+'s',repeatCount:'indefinite'},c);
    }
  }
}

/* ---------------- page 1: his board, in his layer order ---------------- */
const B=$('#building');
if(B){
  const img=(href,x,y,w,h,flip)=>{const i=el('image',{href,x,y,width:w,height:h},B);if(flip)i.setAttribute('transform','matrix(-1 0 0 1 1440 0)');return i;};
  img('img/board/marble_black_strip.png',0,0,189,683,true);
  img('img/board/marble_black_slab.png',1152,315,277,432);
  lava(B,90,902,16,seeded(11));
  /* the two grey walls are his corridor; every other line is black in his file */
  (window.LC_STAIRS||[]).forEach(([x,y,w,h])=>el('rect',{x,y,width:w,height:h,class:(x===684||x===726.6)?'wl':'ln'},B));
  img('img/board/tondo.svg',1040,195,112,114);
  const t=(x,y,s,txt,p)=>{const e=el('text',{x,y,class:'lab','font-size':s},p||B);e.textContent=txt;return e;};
  t(695.6,73.5,23,'coridor');
  t(954,29,20,'receptie',el('a',{href:'#agent'},B));
  const fit=()=>B.setAttribute('viewBox',phone()?'270 0 900 900':'0 0 1440 900');
  fit(); addEventListener('resize',fit);
}

/* ---------------- join: the spine splits at two points, the root flares both ways ---------------- */
const J=$('#join');
if(J){
  /* his lines that run past the bottom of the board */
  [[717.8,45],[647.9,420],[654.5,420],[1134,420],[1140.6,420]].forEach(([x,h])=>el('rect',{x,y:0,width:2.4,height:h,class:'ln'},J));
  lava(J,-2,170,5,seeded(3));
  /* lobes mirrored on the spine axis; left half listed from the neck outward */
  const L=[[560,296],[430,322,72],[290,352,80],[160,338,74],[20,392,84],[-60,380,50]];
  const m=x=>2*AXIS-x, f=n=>n.toFixed(1);
  let d=`M${AXIS-9} 150 C${AXIS-9} 238 640 286 ${L[0][0]} ${L[0][1]}`;
  for(let i=1;i<L.length;i++) d+=` A${L[i][2]} ${L[i][2]} 0 0 0 ${f(L[i][0])} ${L[i][1]}`;
  d+=` V560 H${f(m(L[L.length-1][0]))} V${L[L.length-1][1]}`;
  for(let i=L.length-1;i>0;i--) d+=` A${L[i][2]} ${L[i][2]} 0 0 0 ${f(m(L[i-1][0]))} ${L[i-1][1]}`;
  d+=` C${f(m(640))} 286 ${AXIS+9} 238 ${AXIS+9} 150 Z`;
  el('path',{d,fill:'#C65C29'},J);
}

/* ---------------- page 2: white pages whose border is a cloud. Round lobes, mirrored ---------------- */
function cloudPath(w,h,lobe,i){
  const pal=(len)=>{ /* big-small-big lengths, palindromic, summing to len */
    let n=Math.max(3,Math.round(len/lobe)); if(n%2===0)n++;
    const a=[];for(let k=0;k<n;k++)a.push(k%2?.72:1);
    const s=a.reduce((x,y)=>x+y,0);return a.map(v=>v/s*len);};
  const c=lobe*.8, p=[[i+c,i]];
  const edge=(dx,dy,len)=>pal(len).forEach(s=>{const q=p[p.length-1];p.push([q[0]+dx*s,q[1]+dy*s]);});
  const hop=(x,y)=>p.push([x,y]);
  edge(1,0,w-2*i-2*c); hop(w-i,i+c);
  edge(0,1,h-2*i-2*c); hop(w-i-c,h-i);
  edge(-1,0,w-2*i-2*c); hop(i,h-i-c);
  edge(0,-1,h-2*i-2*c);
  let d=`M${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)}`;
  for(let k=1;k<=p.length;k++){const a=p[k-1],b=p[k%p.length],r=Math.hypot(b[0]-a[0],b[1]-a[1])*.56;
    d+=` A${r.toFixed(1)} ${r.toFixed(1)} 0 0 1 ${b[0].toFixed(1)} ${b[1].toFixed(1)}`;}
  return d+' Z';
}
document.querySelectorAll('.cloud').forEach(c=>{
  const svg=el('svg',{class:'cloud-bg','aria-hidden':'true'}); c.prepend(svg);
  const body=el('path',{},svg);
  const draw=()=>{const m=phone();body.setAttribute('d',cloudPath(c.offsetWidth,c.offsetHeight,m?56:118,m?18:48));};
  draw(); new ResizeObserver(draw).observe(c);
});

/* ---------------- shared ---------------- */
const Store=window.LCStore||null, REMOTE=!!(Store&&Store.remote);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const short=t=>{t=t.replace(/\s+/g,' ').trim();return t.length>60?t.slice(0,57)+'…':t;};
const contLink=id=>`<a href="cont.html#${encodeURIComponent(id)}">Urmăriți în cont</a>`;
if(Store) Store.me().then(r=>{document.querySelectorAll('[data-acct]').forEach(a=>{a.textContent=r.state==='out'?'Intră în cont':'Contul meu';});}).catch(()=>{});

/* country and client: one choice shared by the assistant and the request form */
const pairs=[['ccountry','dcountry','country'],['cclient','dclient','client']];
const ctx={country:'',client:''};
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
        const r=await Store.call('/api/ask',{messages:conv.slice(-20),country:ctx.country,client:ctx.client,caseId,requestId:id},{signal:ctl.signal,timeout:90000});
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
    const kind=type.value, title=type.options[type.selectedIndex].text, country=$('#dcountry').value, client=$('#dclient').value;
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
