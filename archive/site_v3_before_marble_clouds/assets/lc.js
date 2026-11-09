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
if(burger){
  const set=o=>{drawer.classList.toggle('open',o);burger.setAttribute('aria-expanded',o);drawer.setAttribute('aria-hidden',!o);document.body.style.overflow=o?'hidden':'';};
  burger.onclick=()=>set(true); drawer.querySelector('.close').onclick=()=>set(false);
  drawer.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>set(false)));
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
  /* marble follows the structure: the tower mass is cut from black marble */
  el('image',{href:'img/marble_black_slab.png',x:290,y:120,width:400,height:790,preserveAspectRatio:'xMidYMid slice','clip-path':'url(#tower)',opacity:.5},B);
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

/* ---------------- cloud pages: the border is the cloud ---------------- */
function cloudPath(x0,y0,x1,y1,min,max,rnd){
  const W=x1-x0,H=y1-y0,P=2*(W+H);
  const at=t=>{t%=P;if(t<W)return[x0+t,y0];t-=W;if(t<H)return[x1,y0+t];t-=H;if(t<W)return[x1-t,y1];t-=W;return[x0,y1-t];};
  const pts=[];let t=0;while(t<P-min*.6){pts.push(at(t));t+=min+rnd()*(max-min);}
  let d=`M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  pts.slice(1).concat([pts[0]]).forEach((q,k)=>{const p=pts[k],c=Math.hypot(q[0]-p[0],q[1]-p[1]),r=(c*(.52+rnd()*.12)).toFixed(1);
    d+=` A${r} ${r} 0 0 1 ${q[0].toFixed(1)} ${q[1].toFixed(1)}`;});
  return d+' Z';
}
document.querySelectorAll('.cloud').forEach(c=>{
  const svg=el('svg',{class:'cloud-bg','aria-hidden':'true'}); c.prepend(svg);
  const path=el('path',{fill:'#fbf7f2'},svg);
  const draw=()=>{const w=c.offsetWidth,h=c.offsetHeight,m=mobile(),i=m?14:26;
    path.setAttribute('d',cloudPath(i,i,w-i,h-i,m?56:110,m?96:190,seeded(+c.dataset.seed||7)));};
  draw(); new ResizeObserver(draw).observe(c);
});

/* ---------------- the assistant (scripted demo) ---------------- */
const msgs=$('#msgs'), quick=$('#quick'), form=$('#composer'), q=$('#q');
let send=()=>{};
if(msgs){
  let stage=0, topic='general';
  const AI='Generat de AI · nevalidat', OK='Validat de consultant · [Nume]';
  const add=(cls,meta,html)=>{const m=document.createElement('div');m.className='msg '+cls;m.innerHTML=(meta?`<span class="meta">${meta}</span>`:'')+html;msgs.appendChild(m);msgs.scrollTop=msgs.scrollHeight;return m;};
  const chips=l=>{quick.innerHTML='';l.forEach(t=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.onclick=()=>send(t);quick.appendChild(b);});};
  const typing=(fn,ms=700)=>{const t=add('ai','Asistent','· · ·');setTimeout(()=>{t.remove();fn();},ms);};
  const no=()=>'LC-'+new Date().toISOString().slice(2,7).replace('-','')+'-'+(1000+Math.floor(Math.random()*9000));
  add('ai','Asistent','Bună ziua. Descrieți situația și vă întreb ce lipsește.');
  chips(['Contract de chirie','Cumpăr o casă','Salariu neplătit','Am primit o citație']);
  send=text=>{
    text=(text||'').trim(); if(!text) return;
    add('user','Dvs.',text.replace(/</g,'&lt;')); quick.innerHTML=''; q.value='';
    if(/instan|citați|citati|penal|arest|poliți|polit|executor/i.test(text)){
      typing(()=>{add('sys','',`Caz complex. Transmis consultantului · nr. ${no()}`);
        setTimeout(()=>add('human','Consultant · a preluat cazul','Am preluat cazul. Vă scriu în cont cu pașii următori.'),1500);}); stage=9; return;}
    if(stage===0){
      topic=/chiri|închir|inchir|locaț/i.test(text)?'rent':/cumpăr|cumpar|casă|casa|teren|vânz/i.test(text)?'buy':'general';
      typing(()=>{
        if(topic==='rent'){add('ai','Asistent · clarificare','Sunteți proprietarul sau chiriașul? Pe ce perioadă?');chips(['Proprietar, 1 an','Chiriaș, nedeterminat']);}
        else if(topic==='buy'){add('ai','Asistent · clarificare','Cumpărați direct sau prin agenție? Casa e înregistrată în Registrul bunurilor imobile?');chips(['Direct, e înregistrată','Prin agenție, nu știu']);}
        else{add('ai','Asistent · clarificare','Cine sunt părțile, când s-a întâmplat și ce acte aveți?');chips(['Am contract scris','Nu am acte']);}
      }); stage=1; return;}
    if(stage===1){
      typing(()=>{
        const body={
          rent:'<h4>Pe scurt</h4>Contract scris: cine închiriază, ce, pe cât, pe cât timp.<ol><li>Părțile și actul de proprietate</li><li>Adresa, starea, inventarul</li><li>Chiria și termenul de plată</li><li>Durata și rezilierea</li><li>Garanția și utilitățile</li></ol>',
          buy:'<h4>Pe scurt</h4>Înainte de avans, verificați proprietarul și sarcinile.<ol><li>Extrasul din Registrul bunurilor imobile</li><li>Ipoteci, interdicții, sechestre</li><li>Acordul soțului / coproprietarilor</li><li>Datorii la utilități</li><li>Forma autentică a contractului</li></ol>',
          general:'<h4>Pe scurt</h4>Depinde de acte și de termene.<ol><li>Termenele: unele drepturi se pierd</li><li>Păstrați dovezile scrise</li><li>Încercați o înțelegere, în scris</li></ol>'}[topic];
        const m=add('ai',AI,body+'<div class="src">Temei legal: [act normativ, art. —]</div><div class="acts"><button class="btn btn-green btn-sm" data-a="val">Cere verificarea</button><button class="btn btn-line-ink btn-sm" data-a="doc">Vreau documentul</button></div>');
        m.querySelector('[data-a=val]').onclick=e=>{e.target.disabled=true;add('sys','',`Trimis consultantului · nr. ${no()}`);setTimeout(()=>add('human',OK,'Am verificat. Corect pentru situația descrisă. Adaug: [observația consultantului].'),2000);};
        m.querySelector('[data-a=doc]').onclick=e=>{e.target.disabled=true;typing(()=>add('ai',AI,'Completați detaliile și primiți proiectul verificat în cont. <a href="#documente">Completează →</a>'));};
      }); stage=2; return;}
    typing(()=>add('ai',AI,'Am notat. Puteți cere verificarea consultantului.'));
  };
  form.addEventListener('submit',e=>{e.preventDefault();send(q.value);});
  q.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();send(q.value);}});
}
/* hero question box + examples start the conversation */
const ha=$('#heroAsk');
if(ha){
  const go=t=>{if(!t.trim())return;$('#agent').scrollIntoView({behavior:'smooth'});setTimeout(()=>send(t),500);$('#heroQ').value='';};
  ha.addEventListener('submit',e=>{e.preventDefault();go($('#heroQ').value);});
  $('#heroQ').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();go($('#heroQ').value);}});
  document.querySelectorAll('.ex a[data-q]').forEach(a=>a.onclick=e=>{e.preventDefault();go(a.dataset.q);});
}

/* ---------------- document request ---------------- */
const df=$('#docForm');
if(df){
  df.addEventListener('submit',e=>{e.preventDefault();
    $('#rno').textContent='LC-'+new Date().toISOString().slice(2,7).replace('-','')+'-'+Math.floor(1000+Math.random()*9000);
    df.style.display='none'; $('#receipt').classList.add('show');});
}
})();
/* ?from=<id> hides everything before that element (for review screenshots) */
(function(){const id=new URLSearchParams(location.search).get('from');const t=id&&document.getElementById(id);if(!t)return;
  let n=t;while(n&&n!==document.body){let p=n.previousElementSibling;while(p){if(!p.matches('header,.drawer,svg[width="0"]'))p.style.display='none';p=p.previousElementSibling;}n=n.parentElement;}})();
