/* LegalConsult.md — client account (cont.html). Reads cases from LCStore.
   States (remote): loading → list | empty | server unreachable (banner + retry). */
(function(){
const S=window.LCStore; if(!S) return;
const $=s=>document.querySelector(s), esc=S.esc;
let sel=null, KB=null;

const isHist=c=>c.kind==='question'&&['ai','validated','delivered'].includes(c.status);
const isActive=c=>c.status!=='delivered'&&!isHist(c);
const finished=c=>c.status==='validated'||c.status==='delivered';
const sub=c=>({nou:'Solicitare primită',ai:c.kind==='document'?'Proiect AI gata':'Răspuns AI primit',review:c.kind==='document'?'Proiect AI gata · așteaptă verificarea':'Așteaptă verificarea',
  sens:'Caz sensibil · la consultant',taken:'Consultantul a preluat cazul',rejected:'Consultantul corectează răspunsul',validated:'Verificat de consultant',delivered:'Livrat în cont'}[c.status]||'');
/* sources: ids on the server, readable titles from /api/kb */
const srcName=id=>KB&&KB[id]?esc(KB[id].ref)+(KB[id].verified?'':' <span class="unv">neverificată</span>'):esc(id);
const srcs=c=>(c.sources&&c.sources.length)?`<p class="case-note">Surse: ${c.sources.map(srcName).join('; ')}</p>`:'';
const open=id=>`<a class="mono" href="#traseu" data-open="${esc(id)}">${esc(id)}</a>`;
const validatedAt=c=>{const h=(c.history||[]).filter(x=>x.status==='validated').pop();return h?S.date(h.at):'';};

function timeline(c){
  const steps=S.TRACK[c.kind]||S.TRACK.question, cur=(S.STATUS[c.status]||S.STATUS.nou).step, all=c.status==='delivered';
  const when=k=>{const h=c.history.filter(x=>(S.STATUS[x.status]||{}).step===k).pop();return h?`<small>${esc(S.date(h.at))}${h.note?' · '+esc(h.note):''}</small>`:'';};
  return `<ol class="timeline">${steps.map((s,k)=>`<li class="${k<cur||all?'done':k===cur?'now':''}">${esc(s)}${k<=cur?when(k):''}</li>`).join('')}</ol>`;
}
function answer(c){
  const a=c.answer||c.ai;
  if(finished(c)){const w=validatedAt(c);
    return `<div class="case-a hum"><span class="case-meta">Validat de consultant${c.corrected?' · corectat':''}</span>${S.text(a)}`+
      `<span class="v-when">Verificat și asumat de consultant${w?' · '+esc(w):''}. Are valoare de consultație.</span></div>`+srcs(c)+
      `<div class="case-acts"><button type="button" class="btn btn-ink btn-sm" data-print="${esc(c.id)}">Tipărește sau salvează PDF</button>`+
      `<button type="button" class="btn btn-line-ink btn-sm" data-dl="${esc(c.id)}">Descarcă .txt</button></div>`+
      `<div class="case-next"><b>Ce urmează</b><div class="acts"><a class="btn btn-line-ink btn-sm" href="index.html#agent">Întrebare în continuare</a>`+
      (c.kind==='question'?`<a class="btn btn-line-ink btn-sm" href="index.html#documente">Vreau serviciul</a>`:'')+`</div></div>`;}
  if(c.status==='rejected') return `<p class="case-note">Răspunsul AI a fost retras. Consultantul pregătește alt răspuns.</p>`;
  if(c.status==='sens'||c.status==='taken') return `<p class="case-note">${c.status==='taken'?'Consultantul a preluat cazul. Vă scrie aici.':'Caz sensibil. Agentul nu răspunde. Consultantul preia cazul.'}</p>`;
  if(!c.ai) return `<p class="case-note">Se pregătește.</p>`;
  if(c.status==='review'&&S.remote) return `<p class="case-note">Răspunsul AI e la consultant. Îl vedeți aici după validare.</p>`;
  return `<div class="case-a ai"><span class="case-meta">Generat de AI · nevalidat</span>${S.text(c.ai)}</div>`+srcs(c)+
    (c.status==='ai'?`<button type="button" class="btn btn-green btn-sm" data-val="${esc(c.id)}">Cere verificarea</button>`:`<p class="case-note">Consultantul verifică.</p>`);
}
function detail(){
  const c=sel&&S.get(sel);
  if(!c){$('#trHead').textContent='Traseu';$('#trBody').innerHTML='<p class="muted" style="margin:0">Alegeți o solicitare.</p>';return;}
  $('#trHead').innerHTML=`${esc(c.id)} · traseu <span class="r">${S.badge(c.status,'client')}</span>`;
  $('#trBody').innerHTML=`<p class="print-head">LegalConsult.md · ${esc(c.id)} · tipărit ${esc(S.date(Date.now()))}</p>`+
    `<p class="case-title">${esc(c.title)}</p>${timeline(c)}<div class="case-q"><span class="case-meta">Dvs.</span>${S.text(c.question)}</div>${answer(c)}`+
    `<p class="print-foot">Consultanță e-fiscală online · Moldova și România. Prototip, conținut provizoriu.</p>`;
}
const loadingRow=n=>`<tr><td colspan="${n}"><div class="state load" role="status">Se încarcă solicitările…</div></td></tr>`;
const downRow=n=>`<tr><td colspan="${n}"><div class="state"><b>Serverul nu răspunde</b>Solicitările nu se pot încărca acum. Datele dvs. sunt păstrate.<br><button type="button" class="btn btn-ink btn-sm" data-retry>Reîncearcă</button></div></td></tr>`;
function banner(){
  const b=$('#netBanner'); if(!b) return;
  const e=S.remote&&S.error;
  b.hidden=!e||!S.loaded;    /* before the first load the panels carry the message */
  if(e&&S.loaded) b.innerHTML=`<b>Fără legătură cu serverul.</b> Datele de mai jos pot fi vechi. Reîncercăm automat. <button type="button" class="btn btn-line-ink btn-sm" data-retry>Reîncearcă acum</button>`;
}
function render(){
  banner();
  if(S.remote&&!S.loaded){
    const row=S.error?downRow:loadingRow;
    $('#actRows').innerHTML=row(3); $('#histRows').innerHTML=row(4); $('#docRows').innerHTML=row(1);
    $('#payBody').innerHTML='<p class="muted" style="margin:0">—</p>';
    document.querySelectorAll('#kpis [data-k]').forEach(b=>b.textContent='—');
    $('#trBody').innerHTML=S.error?'<p class="muted" style="margin:0">Serverul nu răspunde.</p>':'<div class="state load" role="status">Se încarcă…</div>';
    return;
  }
  const all=S.all(), act=all.filter(isActive), hist=all.filter(isHist), docs=all.filter(c=>c.kind==='document'), due=all.filter(c=>!c.paid);
  if(!sel||!S.get(sel)) sel=(act[0]||all[0]||{}).id||null;
  $('#ctAct').textContent=act.length;
  const k={work:act.length,done:all.filter(finished).length,due:due.length,docs:docs.length};
  document.querySelectorAll('#kpis [data-k]').forEach(b=>b.textContent=k[b.dataset.k]);
  $('#actRows').innerHTML=act.length?act.map(c=>`<tr${c.id===sel?' class="is-sel"':''}><td>${open(c.id)}</td><td>${esc(c.kind==='document'?c.title:'Întrebare: '+c.title)}<br><span class="muted">${esc(sub(c))}</span></td><td>${S.badge(c.status,'client')}</td></tr>`).join('')
    :all.length?'<tr><td colspan="3" class="empty">Nicio solicitare activă. <a href="index.html#agent">Puneți o întrebare</a>.</td></tr>'
    :'<tr><td colspan="3" class="empty"><b>Încă nu aveți solicitări</b>Puneți prima întrebare. Răspunsul și verificarea consultantului apar aici. <br><a class="btn btn-orange btn-sm" style="margin-top:12px" href="index.html#agent">Pune o întrebare</a></td></tr>';
  $('#histRows').innerHTML=hist.length?hist.map(c=>`<tr${c.id===sel?' class="is-sel"':''}><td class="mono">${esc(S.date(c.created))}</td><td>${esc(c.title)}<br><span class="muted mono">${esc(c.id)}</span></td><td>${S.badge(c.status,'client')}</td><td>${c.status==='ai'?`<button type="button" class="linkbtn mono" data-val="${esc(c.id)}">Cere validare</button>`:`<a class="mono" href="#traseu" data-open="${esc(c.id)}">Deschide</a>`}</td></tr>`).join('')
    :'<tr><td colspan="4" class="empty">Încă nu aveți consultații.</td></tr>';
  $('#docRows').innerHTML=docs.length?docs.map(c=>`<tr><td><a href="#traseu" data-open="${esc(c.id)}">${esc(c.title)}</a><br><span class="muted mono">${esc(c.id)}</span></td><td>${S.badge(c.status,'client')}${finished(c)?` <button type="button" class="linkbtn mono" data-dl="${esc(c.id)}">Descarcă</button>`:''}</td></tr>`).join('')
    :'<tr><td class="empty">Niciun document. <a href="index.html#documente">Solicitați unul</a>.</td></tr>';
  $('#payBody').innerHTML=due.length?due.map(c=>`<div class="pay-row"><p style="margin:0 0 6px">${esc(c.kind==='document'?'Document':'Consultație')} · ${esc(c.id)}</p>
      <p class="mono muted" style="margin:0 0 12px">Suma: — MDL · ${finished(c)?'confirmată de consultant':'se confirmă după validare'}</p>
      ${finished(c)?'<button class="btn btn-orange" type="button" data-pay>Achită online</button>':'<button class="btn btn-orange" type="button" disabled>Achită după validare</button>'}</div>`).join('')
    :'<p class="muted" style="margin:0">Nimic de achitat.</p>';
  detail();
}

function download(id){
  const c=S.get(id); if(!c) return;
  const w=validatedAt(c);
  const txt=`LegalConsult.md · ${c.id}\n${c.title}\n${S.STATUS[c.status].client}${w?' · '+w:''}\n\nSolicitare:\n${c.question}\n\nRăspuns:\n${c.answer||c.ai}\n\nPrototip. Conținut provizoriu.\n`;
  const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([txt],{type:'text/plain;charset=utf-8'}));
  a.download=c.id+'.txt'; document.body.appendChild(a); a.click(); setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},0);
}
const panel=()=>{const p=$('#traseu');p.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth',block:'start'});p.focus({preventScroll:true});};

document.addEventListener('click',e=>{
  const o=e.target.closest('[data-open]'); if(o){e.preventDefault();sel=o.dataset.open;render();panel();return;}
  const v=e.target.closest('[data-val]'); if(v){sel=v.dataset.val;S.setStatus(sel,'review','Verificare cerută');panel();return;}
  const d=e.target.closest('[data-dl]'); if(d){download(d.dataset.dl);return;}
  const pr=e.target.closest('[data-print]'); if(pr){sel=pr.dataset.print;render();window.print();return;}
  const r=e.target.closest('[data-retry]'); if(r){r.disabled=true;r.textContent='Se reîncearcă…';S.refresh().catch(()=>{render();});return;}
  const p=e.target.closest('[data-pay]'); if(p){p.textContent='Plata online · integrare în etapa următoare';p.disabled=true;return;}
  const n=e.target.closest('.rail nav a, .tabs-m a'); if(n&&n.hash){document.querySelectorAll(`.rail nav a, .tabs-m a`).forEach(a=>a.classList.toggle('on',a.hash===n.hash));}
});

if(S.remote) S.call('/api/kb').then(j=>{KB={};(j.entries||[]).forEach(x=>KB[x.id]=x);render();}).catch(()=>{});
const h=decodeURIComponent(location.hash.slice(1));
let pending=/^LC-\d{4}-\d{4}$/.test(h)?h:null;
const first=()=>{if(pending&&S.get(pending)){sel=pending;pending=null;render();requestAnimationFrame(panel);return true;}return false;};
if(!first()) render();
S.on(()=>{if(!first())render();});
/* data rights (remote): export as JSON, erase everything tied to this browser */
const rights=$('#rights');
if(rights&&S.remote){
  rights.hidden=false;
  const note=t=>{$('#meNote').textContent=t;};
  $('#meExport').addEventListener('click',()=>{S.call('/api/me/export').then(j=>{
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(j,null,2)],{type:'application/json'}));
    a.download='legalconsult-datele-mele.json';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},0);note('Export descărcat.');
  }).catch(()=>note('Exportul nu a reușit. Încercați din nou.'));});
  $('#meErase').addEventListener('click',()=>{
    if(!confirm('Ștergeți definitiv toate solicitările din acest browser? Acțiunea nu poate fi anulată.'))return;
    S.call('/api/me/erase',{confirm:true}).then(j=>{note(`Șterse: ${j.erased}.`);S.refresh().catch(()=>{});}).catch(()=>note('Ștergerea nu a reușit. Încercați din nou.'));});
}
})();
