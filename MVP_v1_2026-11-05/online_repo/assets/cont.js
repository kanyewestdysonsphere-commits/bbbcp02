/* LegalConsult.md — client account (cont.html). Reads cases from LCStore. */
(function(){
const S=window.LCStore; if(!S) return;
const $=s=>document.querySelector(s), esc=S.esc;
let sel=null;

const isHist=c=>c.kind==='question'&&['ai','validated','delivered'].includes(c.status);
const isActive=c=>c.status!=='delivered'&&!isHist(c);
const finished=c=>c.status==='validated'||c.status==='delivered';
const sub=c=>({nou:'Solicitare primită',ai:c.kind==='document'?'Proiect AI gata':'Răspuns AI primit',review:c.kind==='document'?'Proiect AI gata · așteaptă verificarea':'Așteaptă verificarea',
  sens:'Caz sensibil · la consultant',taken:'Consultantul a preluat cazul',rejected:'Consultantul corectează răspunsul',validated:'Verificat de consultant',delivered:'Livrat în cont'}[c.status]||'');
const open=id=>`<a class="mono" href="#traseu" data-open="${esc(id)}">${esc(id)}</a>`;

function timeline(c){
  const steps=S.TRACK[c.kind]||S.TRACK.question, cur=(S.STATUS[c.status]||S.STATUS.nou).step, all=c.status==='delivered';
  const when=k=>{const h=c.history.filter(x=>(S.STATUS[x.status]||{}).step===k).pop();return h?`<small>${esc(S.date(h.at))}${h.note?' · '+esc(h.note):''}</small>`:'';};
  return `<ol class="timeline">${steps.map((s,k)=>`<li class="${k<cur||all?'done':k===cur?'now':''}">${esc(s)}${k<=cur?when(k):''}</li>`).join('')}</ol>`;
}
function answer(c){
  const a=c.answer||c.ai;
  if(finished(c)) return `<div class="case-a hum"><span class="case-meta">Validat de consultant${c.corrected?' · corectat':''}</span>${S.text(a)}</div>`+
    (c.kind==='document'?`<button type="button" class="btn btn-ink btn-sm" data-dl="${esc(c.id)}">Descarcă</button>`:'');
  if(c.status==='rejected') return `<p class="case-note">Răspunsul AI a fost retras. Consultantul pregătește alt răspuns.</p>`;
  if(c.status==='sens'||c.status==='taken') return `<p class="case-note">${c.status==='taken'?'Consultantul a preluat cazul. Vă scrie aici.':'Caz sensibil. Agentul nu răspunde. Consultantul preia cazul.'}</p>`;
  if(!c.ai) return `<p class="case-note">Se pregătește.</p>`;
  return `<div class="case-a ai"><span class="case-meta">Generat de AI · nevalidat</span>${S.text(c.ai)}</div>`+
    (c.status==='ai'?`<button type="button" class="btn btn-green btn-sm" data-val="${esc(c.id)}">Cere verificarea</button>`:`<p class="case-note">Consultantul verifică.</p>`);
}
function detail(){
  const c=sel&&S.get(sel);
  if(!c){$('#trHead').textContent='Traseu';$('#trBody').innerHTML='<p class="muted" style="margin:0">Alegeți o solicitare.</p>';return;}
  $('#trHead').innerHTML=`${esc(c.id)} · traseu <span class="r">${S.badge(c.status,'client')}</span>`;
  $('#trBody').innerHTML=`<p class="case-title">${esc(c.title)}</p>${timeline(c)}<div class="case-q"><span class="case-meta">Dvs.</span>${S.text(c.question)}</div>${answer(c)}`;
}
function render(){
  const all=S.all(), act=all.filter(isActive), hist=all.filter(isHist), docs=all.filter(c=>c.kind==='document'), due=all.filter(c=>!c.paid);
  if(!sel||!S.get(sel)) sel=(act[0]||all[0]||{}).id||null;
  $('#ctAct').textContent=act.length;
  const k={work:act.length,done:all.filter(finished).length,due:due.length,docs:docs.length};
  document.querySelectorAll('#kpis [data-k]').forEach(b=>b.textContent=k[b.dataset.k]);
  $('#actRows').innerHTML=act.length?act.map(c=>`<tr${c.id===sel?' class="is-sel"':''}><td>${open(c.id)}</td><td>${esc(c.kind==='document'?c.title:'Întrebare: '+c.title)}<br><span class="muted">${esc(sub(c))}</span></td><td>${S.badge(c.status,'client')}</td></tr>`).join('')
    :'<tr><td colspan="3" class="muted">Nicio solicitare activă. <a href="index.html#agent">Puneți o întrebare</a>.</td></tr>';
  $('#histRows').innerHTML=hist.length?hist.map(c=>`<tr${c.id===sel?' class="is-sel"':''}><td class="mono">${esc(S.date(c.created))}</td><td>${esc(c.title)}<br><span class="muted mono">${esc(c.id)}</span></td><td>${S.badge(c.status,'client')}</td><td>${c.status==='ai'?`<button type="button" class="linkbtn mono" data-val="${esc(c.id)}">Cere validare</button>`:`<a class="mono" href="#traseu" data-open="${esc(c.id)}">Deschide</a>`}</td></tr>`).join('')
    :'<tr><td colspan="4" class="muted">Încă nu aveți consultații.</td></tr>';
  $('#docRows').innerHTML=docs.length?docs.map(c=>`<tr><td><a href="#traseu" data-open="${esc(c.id)}">${esc(c.title)}</a><br><span class="muted mono">${esc(c.id)}</span></td><td>${S.badge(c.status,'client')}${finished(c)?` <button type="button" class="linkbtn mono" data-dl="${esc(c.id)}">Descarcă</button>`:''}</td></tr>`).join('')
    :'<tr><td class="muted">Niciun document. <a href="index.html#documente">Solicitați unul</a>.</td></tr>';
  $('#payBody').innerHTML=due.length?due.map(c=>`<div class="pay-row"><p style="margin:0 0 6px">${esc(c.kind==='document'?'Document':'Consultație')} · ${esc(c.id)}</p>
      <p class="mono muted" style="margin:0 0 12px">Suma: — MDL · ${finished(c)?'confirmată de consultant':'se confirmă după validare'}</p>
      ${finished(c)?'<button class="btn btn-orange" type="button" data-pay>Achită online</button>':'<button class="btn btn-orange" type="button" disabled>Achită după validare</button>'}</div>`).join('')
    :'<p class="muted" style="margin:0">Nimic de achitat.</p>';
  detail();
}

function download(id){
  const c=S.get(id); if(!c) return;
  const txt=`LegalConsult.md · ${c.id}\n${c.title}\n${S.STATUS[c.status].client}\n\nSolicitare:\n${c.question}\n\nDocument:\n${c.answer||c.ai}\n\nPrototip. Conținut provizoriu.\n`;
  const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([txt],{type:'text/plain;charset=utf-8'}));
  a.download=c.id+'.txt'; document.body.appendChild(a); a.click(); setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},0);
}
const panel=()=>{const p=$('#traseu');p.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth',block:'start'});p.focus({preventScroll:true});};

document.addEventListener('click',e=>{
  const o=e.target.closest('[data-open]'); if(o){e.preventDefault();sel=o.dataset.open;render();panel();return;}
  const v=e.target.closest('[data-val]'); if(v){sel=v.dataset.val;S.setStatus(sel,'review','Verificare cerută');panel();return;}
  const d=e.target.closest('[data-dl]'); if(d){download(d.dataset.dl);return;}
  const p=e.target.closest('[data-pay]'); if(p){p.textContent='Plata online · integrare în etapa următoare';p.disabled=true;return;}
  const n=e.target.closest('.rail nav a, .tabs-m a'); if(n&&n.hash){document.querySelectorAll(`.rail nav a, .tabs-m a`).forEach(a=>a.classList.toggle('on',a.hash===n.hash));}
});

const h=decodeURIComponent(location.hash.slice(1));
if(/^LC-\d{4}-\d{4}$/.test(h)&&S.get(h)){sel=h;render();requestAnimationFrame(panel);} else render();
S.on(render);
})();
