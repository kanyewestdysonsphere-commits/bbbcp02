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
  /* tondi stand on the landings, like sculpture in a stair hall */
  const tondo=(id,src,cx,cy,r)=>{
    const g=el('g',{},B), cp=el('clipPath',{id},g); el('circle',{cx,cy,r},cp);
    el('circle',{cx,cy,r:r+6,fill:'#0c0a08',stroke:'#efe6da','stroke-width':2.2},g);
    el('circle',{cx,cy,r:r+12,fill:'none',stroke:'#b58a3c','stroke-width':1},g);
    el('image',{href:src,x:cx-r,y:cy-r,width:r*2,height:r*2,'clip-path':`url(#${id})`,preserveAspectRatio:'xMidYMid slice'},g);
    const base=cy+r+14; [[r*.55,10],[r*.8,10],[r*1.05,10]].forEach(([hw,h],i)=>el('rect',{x:cx-hw,y:base+i*11,width:hw*2,height:h-1,fill:'none',stroke:'#efe6da','stroke-width':1.6},g));
  };
  tondo('tBull','img/statue_bull.jpg',336,518,38);
  tondo('tPilos','img/statue_pilos.jpg',900,651,40);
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

/* ---------------- the agent (scripted demo) ---------------- */
const msgs=$('#msgs'), quick=$('#quick'), form=$('#composer'), q=$('#q');
if(msgs){
  let stage=0, topic='general';
  const scroll=()=>msgs.scrollTop=msgs.scrollHeight;
  const add=(cls,meta,html)=>{const m=document.createElement('div');m.className='msg '+cls;m.innerHTML=(meta?`<span class="meta">${meta}</span>`:'')+html;msgs.appendChild(m);scroll();return m;};
  const chips=list=>{quick.innerHTML='';list.forEach(t=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.onclick=()=>send(t);quick.appendChild(b);});};
  const typing=(fn,ms=750)=>{const t=add('ai','Agent AI','<span aria-label="scrie">· · ·</span>');setTimeout(()=>{t.remove();fn();},ms);};
  const no=()=>'LC-'+new Date().toISOString().slice(2,7).replace('-','')+'-'+String(Math.floor(1000+Math.random()*9000));
  const AI='Generat de AI · nevalidat';

  add('ai','Agent AI','Bună. Sunt agentul AI al biroului. Descrie situația ta și te întreb ce lipsește.<br>Răspunsurile mele sunt informative. Consultantul le poate valida.');
  chips(['Închiriez un apartament. Ce trebuie să conțină contractul?','Vreau să cumpăr o casă. Ce verific?','Angajatorul nu-mi plătește salariul.','Am primit o citație în instanță.']);

  function send(text){
    text=text.trim(); if(!text) return;
    add('user','Tu',text.replace(/</g,'&lt;')); quick.innerHTML=''; q.value='';
    if(/instan|citați|citati|penal|arest|poliți|polit|urgent|executor/i.test(text)){
      typing(()=>{
        add('sys','',`Solicitare complexă. Am transmis-o direct consultantului.<br>Nr. ${no()} · statut: la consultant`);
        setTimeout(()=>add('human','Consultant · a preluat cazul','Am preluat solicitarea. Te contactez în cont cu pașii următori și termenele care contează.<br><i>[Nume consultant]</i>'),1600);
      }); stage=9; return;
    }
    if(stage===0){
      topic=/chiri|închir|inchir|locaț|locat/i.test(text)?'rent':/cumpăr|cumpar|casă|casa|teren|vânz|vanz/i.test(text)?'buy':'general';
      typing(()=>{
        if(topic==='rent'){ add('ai','Agent AI · clarificare','Ca să răspund corect: ești proprietarul sau chiriașul? Pe ce durată?'); chips(['Proprietar, pe 1 an','Chiriaș, termen nedeterminat']); }
        else if(topic==='buy'){ add('ai','Agent AI · clarificare','Cumperi direct de la proprietar sau printr-o agenție? Imobilul e înregistrat în Registrul bunurilor imobile?'); chips(['Direct, e înregistrat','Prin agenție, nu știu']); }
        else { add('ai','Agent AI · clarificare','Ca să răspund corect: cine sunt părțile, când s-a întâmplat și ce acte ai?'); chips(['Am contract scris','Nu am acte']); }
      }); stage=1; return;
    }
    if(stage===1){
      typing(()=>{
        const body={
          rent:`<h4>Pe scurt</h4>Contractul trebuie să arate clar cine închiriază, ce, pe cât și pe cât timp.
            <h4>Ce să conțină</h4><ol><li>Părțile și dreptul de proprietate al locatorului</li><li>Imobilul: adresa, starea, inventarul</li><li>Chiria, termenul și modul de plată</li><li>Durata și condițiile de reziliere</li><li>Garanția și cine plătește utilitățile</li></ol>`,
          buy:`<h4>Pe scurt</h4>Înainte de avans, verifică cine e proprietarul real și dacă imobilul e liber de sarcini.
            <h4>Ce să verifici</h4><ol><li>Extrasul din Registrul bunurilor imobile</li><li>Interdicții, ipoteci, sechestre</li><li>Acordul soțului / coproprietarilor</li><li>Datorii la utilități</li><li>Forma autentică a contractului</li></ol>`,
          general:`<h4>Pe scurt</h4>Răspunsul depinde de acte și de termene.
            <h4>Ce contează acum</h4><ol><li>Termenele: unele drepturi se pierd dacă aștepți</li><li>Dovezile scrise: păstrează tot</li><li>O încercare de rezolvare amiabilă, documentată</li></ol>`}[topic];
        const m=add('ai',AI,body+`<div class="src">Surse normative: [act normativ — art. —] · [act normativ — art. —]<br>Baza de cunoștințe: versiunea [—]</div>
          <div class="acts"><button class="btn btn-green btn-sm" data-a="val">Cere validarea consultantului</button><button class="btn btn-line btn-sm" data-a="doc">Generează proiect de document</button></div>`);
        m.querySelector('[data-a=val]').onclick=e=>{e.target.disabled=true;validate();};
        m.querySelector('[data-a=doc]').onclick=e=>{e.target.disabled=true;draft();};
      }); stage=2; return;
    }
    typing(()=>add('ai',AI,'Am notat. Poți cere validarea consultantului pentru tot schimbul de mesaje.'));
  }
  function validate(){
    add('sys','',`Trimis consultantului · nr. ${no()} · statut: în verificare`);
    setTimeout(()=>add('human','Validat de consultant · [Nume consultant]','Am verificat răspunsul. Este corect pentru situația descrisă. Adaug: <i>[observația consultantului]</i>.'),2200);
  }
  function draft(){
    typing(()=>add('ai',AI,`Am pregătit structura proiectului: părți · obiect · preț și plată · durată · răspundere · reziliere · semnături.<br>Proiectul complet ajunge în contul tău după verificarea consultantului. <a href="#documente">Completează detaliile →</a>`),900);
  }
  form.addEventListener('submit',e=>{e.preventDefault();send(q.value);});
  q.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();send(q.value);}});
}

/* ---------------- document request ---------------- */
const df=$('#docForm');
if(df){
  const files=$('#files'), drop=df.querySelector('.drop');
  files.addEventListener('change',()=>{drop.firstChild.textContent=files.files.length?`${files.files.length} fișier(e) atașat(e)`:'Trage fișierele aici sau apasă pentru a alege';});
  df.addEventListener('submit',e=>{e.preventDefault();
    $('#rno').textContent='LC-'+new Date().toISOString().slice(2,7).replace('-','')+'-'+Math.floor(1000+Math.random()*9000);
    df.style.display='none'; $('#receipt').classList.add('show');});
}
})();
/* ?from=<id> hides everything before that element (for review screenshots) */
(function(){const id=new URLSearchParams(location.search).get('from');const t=id&&document.getElementById(id);if(!t)return;
  let n=t;while(n&&n!==document.body){let p=n.previousElementSibling;while(p){if(!p.matches('header,.drawer,svg[width="0"]'))p.style.display='none';p=p.previousElementSibling;}n=n.parentElement;}})();
