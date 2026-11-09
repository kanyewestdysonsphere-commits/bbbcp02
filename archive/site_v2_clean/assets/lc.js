/* LegalConsult.md — prototype behaviour. No backend: the assistant is scripted. */
(function(){
const $=s=>document.querySelector(s);

/* menu */
const drawer=$('#drawer'), burger=$('.burger');
if(burger){
  const set=o=>{drawer.classList.toggle('open',o);burger.setAttribute('aria-expanded',o);document.body.style.overflow=o?'hidden':'';};
  burger.onclick=()=>set(true); drawer.querySelector('.x').onclick=()=>set(false);
  drawer.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>set(false)));
}

/* assistant */
const msgs=$('#msgs'), quick=$('#quick'), form=$('#composer'), q=$('#q');
let send=()=>{};
if(msgs){
  let stage=0, topic='general';
  const AI='<svg class="ico" style="width:14px;height:14px"><use href="#i-ask"/></svg>Răspuns AI · informativ';
  const OK='<svg class="ico" style="width:14px;height:14px"><use href="#i-check"/></svg>Validat de consultant';
  const add=(cls,who,html)=>{const m=document.createElement('div');m.className='msg '+cls;m.innerHTML=(who?`<span class="who">${who}</span>`:'')+html;msgs.appendChild(m);msgs.scrollTop=msgs.scrollHeight;return m;};
  const chips=l=>{quick.innerHTML='';l.forEach(t=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.onclick=()=>send(t);quick.appendChild(b);});};
  const typing=(fn,ms=700)=>{const t=add('ai','Asistent','· · ·');setTimeout(()=>{t.remove();fn();},ms);};
  const no=()=>'LC-'+new Date().toISOString().slice(2,7).replace('-','')+'-'+(1000+Math.floor(Math.random()*9000));

  add('ai','Asistent','Bună ziua. Descrieți situația și vă întreb ce lipsește. Răspunsurile mele sunt informative; consultantul le poate verifica.');
  chips(['Contract de chirie','Cumpăr o casă','Salariu neplătit','Am primit o citație']);

  send=text=>{
    text=(text||'').trim(); if(!text) return;
    add('user','',text.replace(/</g,'&lt;')); quick.innerHTML=''; q.value='';
    if(/instan|citați|citati|penal|arest|poliți|polit|executor/i.test(text)){
      typing(()=>{add('sys','',`Caz complex — transmis direct consultantului · nr. ${no()}`);
        setTimeout(()=>add('human','<svg class="ico" style="width:14px;height:14px"><use href="#i-person"/></svg>Consultant','Am preluat cazul. Vă scriu în cont cu pașii următori și termenele importante.'),1500);});
      stage=9; return;
    }
    if(stage===0){
      topic=/chiri|închir|inchir|locaț/i.test(text)?'rent':/cumpăr|cumpar|casă|casa|teren|vânz/i.test(text)?'buy':'general';
      typing(()=>{
        if(topic==='rent'){add('ai','Asistent','Sunteți proprietarul sau chiriașul? Pe ce perioadă?');chips(['Proprietar, 1 an','Chiriaș, perioadă nedeterminată']);}
        else if(topic==='buy'){add('ai','Asistent','Cumpărați direct de la proprietar sau prin agenție? Casa este înregistrată în Registrul bunurilor imobile?');chips(['Direct, e înregistrată','Prin agenție, nu știu']);}
        else{add('ai','Asistent','Cine sunt părțile, când s-a întâmplat și ce acte aveți?');chips(['Am contract scris','Nu am acte']);}
      }); stage=1; return;
    }
    if(stage===1){
      typing(()=>{
        const body={
          rent:'<h4>Pe scurt</h4>Faceți contract scris. Să reiasă clar cine închiriază, ce, pe cât și pe cât timp.<h4>Ce trebuie să conțină</h4><ol><li>Părțile și actul de proprietate</li><li>Adresa, starea și inventarul</li><li>Chiria, termenul de plată</li><li>Durata și condițiile de reziliere</li><li>Garanția și cine plătește utilitățile</li></ol>',
          buy:'<h4>Pe scurt</h4>Înainte de avans, verificați proprietarul real și dacă imobilul e liber de sarcini.<h4>Ce verificați</h4><ol><li>Extrasul din Registrul bunurilor imobile</li><li>Ipoteci, interdicții, sechestre</li><li>Acordul soțului sau al coproprietarilor</li><li>Datorii la utilități</li><li>Forma autentică a contractului</li></ol>',
          general:'<h4>Pe scurt</h4>Răspunsul depinde de acte și de termene.<h4>Ce contează acum</h4><ol><li>Termenele: unele drepturi se pierd dacă așteptați</li><li>Dovezile scrise: păstrați-le</li><li>O încercare de înțelegere, făcută în scris</li></ol>'}[topic];
        const m=add('ai',AI,body+'<div class="src"><b>Temei legal:</b> [act normativ, art. —] · [act normativ, art. —]</div><div class="acts"><button class="btn btn-primary btn-sm" data-a="val">Cere verificarea consultantului</button><button class="btn btn-ghost btn-sm" data-a="doc">Vreau documentul</button></div>');
        m.querySelector('[data-a=val]').onclick=e=>{e.target.disabled=true;add('sys','',`Trimis consultantului · nr. ${no()}`);setTimeout(()=>add('human',OK,'Am verificat. Răspunsul e corect pentru situația descrisă. Adaug: [observația consultantului].'),2000);};
        m.querySelector('[data-a=doc]').onclick=e=>{e.target.disabled=true;typing(()=>add('ai',AI,'Pot pregăti proiectul. Completați câteva detalii și îl primiți verificat în cont. <a class="link" href="#document">Completează →</a>'));};
      }); stage=2; return;
    }
    typing(()=>add('ai',AI,'Am notat. Puteți cere verificarea consultantului pentru toată conversația.'));
  };
  form.addEventListener('submit',e=>{e.preventDefault();send(q.value);});
  q.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();send(q.value);}});
}

/* hero: the question box starts the conversation */
const ha=$('#heroAsk');
if(ha){
  const go=t=>{if(!t.trim())return;$('#intreaba').scrollIntoView({behavior:'smooth'});setTimeout(()=>send(t),450);$('#heroQ').value='';};
  ha.addEventListener('submit',e=>{e.preventDefault();go($('#heroQ').value);});
  $('#heroQ').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();go($('#heroQ').value);}});
  document.querySelectorAll('#heroEx button').forEach(b=>b.onclick=()=>go(b.textContent));
}

/* document request */
const df=$('#docForm');
if(df) df.addEventListener('submit',e=>{e.preventDefault();
  $('#rno').textContent='LC-'+new Date().toISOString().slice(2,7).replace('-','')+'-'+(1000+Math.floor(Math.random()*9000));
  df.style.display='none';$('#done').classList.add('show');});

/* ?from=<id> hides everything before that element (review screenshots only) */
const id=new URLSearchParams(location.search).get('from'), t=id&&document.getElementById(id);
if(t){let n=t;while(n&&n!==document.body){let p=n.previousElementSibling;while(p){if(!p.matches('header,.drawer,svg,script'))p.style.display='none';p=p.previousElementSibling;}n=n.parentElement;}}
})();
