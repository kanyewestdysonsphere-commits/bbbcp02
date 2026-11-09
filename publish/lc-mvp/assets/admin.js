/* LegalConsult.md — consultant cabinet (admin.html). Reads and writes cases in LCStore. */
(function(){
const S=window.LCStore; if(!S) return;
const $=s=>document.querySelector(s), esc=S.esc;
const drafts={};           /* unsaved textarea text, survives re-renders */
let note='', dlgId=null;
const dlg=$('#caseDlg');

/* ---------- one case card: used in the queue and in the dialog ---------- */
function card(c,ctx){
  const open=S.OPEN.includes(c.status)||c.status==='ai', fid=`ans-${c.id}-${ctx}`;
  const text=drafts[c.id]!=null?drafts[c.id]:(c.status==='rejected'?c.answer:(c.answer||c.ai));
  const head=`<span class="mono muted">${esc(c.id)} · ${esc(c.domain)}${c.kind==='document'?' · document':''}</span> ${S.badge(c.status,'admin')}<br><b>${esc(c.title)}</b><br>„${S.text(c.question)}”`+
    (c.contact?`<br><span class="mono muted">Contact: ${esc(c.contact)}</span>`:'');
  const body=open
    ? `<label class="mono muted" for="${fid}">${c.ai&&c.status!=='rejected'?'Răspunsul AI · corectați direct':'Răspunsul dvs.'}</label>
       <textarea class="ans" id="${fid}" data-id="${esc(c.id)}" rows="6" placeholder="Scrieți răspunsul dvs.">${esc(text)}</textarea>
       ${c.ai?'':`<p class="mono muted" style="margin:6px 0 0">Agentul nu a răspuns. Cazul așteaptă preluarea dvs.</p>`}`
    : `${S.text(c.answer||c.ai)||'<span class="muted">Fără răspuns.</span>'}`;
  const b=(act,label,cls)=>`<button type="button" class="btn ${cls} btn-sm" data-act="${act}" data-id="${esc(c.id)}">${label}</button>`;
  let acts='';
  if(open){
    acts+=b('ok','Aprobă','btn-green');
    if(c.ai&&c.status!=='rejected') acts+=b('no','Respinge','btn-line-ink');
    if(c.status!=='taken') acts+=b('take','Preiau cazul',c.status==='sens'?'btn-ink':'btn-line-ink');
  }
  if(c.status==='validated') acts+=b('deliver','Livrează în cont','btn-ink');
  const sid=`st-${c.id}-${ctx}`;
  const select=`<span class="st-pick"><label class="mono muted" for="${sid}">Statut</label> <select id="${sid}" data-status="${esc(c.id)}">${S.ORDER.map(k=>`<option value="${k}"${k===c.status?' selected':''}>${esc(S.STATUS[k].admin)}</option>`).join('')}</select></span>`;
  const hint={sens:'Beneficiarul vede: „la consultant”.',review:'Aprobarea apare imediat în contul beneficiarului.',taken:'Agentul e oprit pe acest caz.',rejected:'Răspunsul AI a fost retras. Scrieți răspunsul dvs.',nou:'Solicitare nouă.',ai:'Beneficiarul nu a cerut încă verificarea.',validated:'Beneficiarul vede: „validat de consultant”.',delivered:'Livrat în cont.'}[c.status]||'';
  return `<article class="review" data-case="${esc(c.id)}"><div class="q">${head}</div>
    <div class="a">${body}<div class="src">Surse: [act normativ — art. —] · Baza: versiunea [—]</div></div>
    <footer>${acts}${select}<span class="note">${esc(hint)}</span></footer></article>`;
}
function history(c){
  return `<ol class="timeline case-hist">${c.history.slice().reverse().map(h=>`<li class="done">${esc(S.STATUS[h.status]?S.STATUS[h.status].admin:h.status)}<small>${esc(S.date(h.at))}${h.note?' · '+esc(h.note):''}</small></li>`).join('')}</ol>`;
}

function render(){
  const all=S.all(), q=all.filter(c=>S.OPEN.includes(c.status)).sort((a,b)=>(b.status==='sens')-(a.status==='sens')||a.created-b.created);
  const today=new Date().toDateString();
  const k={rev:q.length,sens:all.filter(c=>c.status==='sens').length,today:all.filter(c=>new Date(c.created).toDateString()===today).length};
  document.querySelectorAll('#kpis [data-k]').forEach(b=>b.textContent=k[b.dataset.k]);
  $('#ctRev').textContent=q.length;
  const warn=S.persistent?'':'<p class="q-note" role="note">Stocarea locală e blocată. Datele nu se păstrează la reîncărcare.</p>';
  $('#queue').innerHTML=warn+`<div class="q-note" id="qNote" role="status">${note}</div>`+(q.length?q.map(c=>card(c,'q')).join(''):'<p class="muted" style="margin:0">Nimic de revizuit. Toate cazurile sunt la zi.</p>');
  $('#allRows').innerHTML=all.map(c=>`<tr><td class="mono">${esc(c.id)}</td><td>${esc(c.contact||'[—]')}</td><td>${esc(c.title)}</td><td>${S.badge(c.status,'admin')}</td><td><button type="button" class="linkbtn mono" data-openc="${esc(c.id)}">Deschide</button></td></tr>`).join('');
  $('#payRows').innerHTML=all.filter(c=>c.kind==='document'||!c.paid).map(c=>`<tr><td>${esc(c.contact&&c.contact!=='[—]'?c.contact:'[Beneficiar]')} · ${esc(c.id)}</td><td class="mono">— MDL</td><td>${c.paid?'<span class="st ok">Achitat</span>':'<span class="st wait">În așteptare</span>'}</td></tr>`).join('');
  $('#ruleRows').innerHTML=S.rules().map(r=>`<tr><td><span class="muted">Din corectură:</span> ${esc(r.text)}</td><td><span class="st new">Nou</span></td></tr>`).join('');
  if(dlgId) dlgRender();
}
function dlgRender(){
  const c=S.get(dlgId); if(!c){closeDlg();return;}
  $('#dlgTitle').textContent=c.id+' · '+c.title;
  $('#dlgBody').innerHTML=card(c,'d')+`<div class="dlg-hist"><b class="mono">Istoric</b>${history(c)}</div>`;
  if(dlg.open&&!dlg.contains(document.activeElement)) dlg.querySelector('[data-close]').focus();
}
function openDlg(id){
  dlgId=id; dlgRender();
  if(dlg.showModal){ if(!dlg.open) dlg.showModal(); } else dlg.setAttribute('open','');
  const t=dlg.querySelector('textarea,button[data-act]'); if(t) t.focus();
}
let opener=null;
function closeDlg(){ dlgId=null; if(dlg.open){ if(dlg.close) dlg.close(); else dlg.removeAttribute('open'); } }
dlg.addEventListener('close',()=>{dlgId=null;if(opener&&document.contains(opener))opener.focus();});
dlg.addEventListener('click',e=>{if(e.target===dlg||e.target.closest('[data-close]'))closeDlg();});

const say=html=>{note=html;const n=$('#qNote');if(n)n.innerHTML=html;};
function act(a,id){
  const c=S.get(id); if(!c) return;
  const ta=document.querySelector(`textarea.ans[data-id="${CSS.escape(id)}"]`);
  const txt=(ta?ta.value:(drafts[id]!=null?drafts[id]:c.answer||c.ai)).trim();
  if(a==='ok'){
    if(!txt){say(`<span class="st sens">Atenție</span> ${esc(id)}: scrieți răspunsul înainte de aprobare.`);if(ta)ta.focus();return;}
    const corrected=!!c.ai&&txt!==c.ai.trim();
    delete drafts[id];
    S.update(id,{status:'validated',answer:txt,corrected},corrected?'Corectat și validat':'Validat fără modificări');
    say(`<span class="st hum">Validat</span> ${esc(id)} · Beneficiarul vede: „validat de consultant”.`+
      (corrected?` <button type="button" class="btn btn-line-ink btn-sm" data-rule="${esc(id)}">Salvează ca instrucțiune</button>`:''));
  } else if(a==='no'){
    drafts[id]=''; S.update(id,{status:'rejected',answer:''},'Răspunsul AI retras');
    say(`<span class="st sens">Respins</span> ${esc(id)} · Răspunsul a fost retras. Scrieți răspunsul dvs.`);
    const t=document.querySelector(`textarea.ans[data-id="${CSS.escape(id)}"]`); if(t) t.focus();
  } else if(a==='take'){
    S.setStatus(id,'taken','Preluat de consultant');
    say(`<span class="st hum">Preluat</span> ${esc(id)} · Conversația e acum a dvs. Agentul e oprit pe acest caz.`);
  } else if(a==='deliver'){
    S.setStatus(id,'delivered','Livrat în cont'); say(`<span class="st ok">Livrat</span> ${esc(id)} · Apare în contul beneficiarului.`);
  }
}

document.addEventListener('input',e=>{const t=e.target.closest('textarea.ans');if(t)drafts[t.dataset.id]=t.value;});
document.addEventListener('change',e=>{
  const s=e.target.closest('select[data-status]');
  if(s){const id=s.dataset.status;S.setStatus(id,s.value,'Statut schimbat de consultant');say(`${S.badge(s.value,'admin')} ${esc(id)} · statut schimbat.`);}
});
document.addEventListener('click',e=>{
  const b=e.target.closest('button[data-act]'); if(b){act(b.dataset.act,b.dataset.id);return;}
  const o=e.target.closest('[data-openc]'); if(o){opener=o;openDlg(o.dataset.openc);return;}
  const r=e.target.closest('[data-rule]'); if(r){const c=S.get(r.dataset.rule);if(c){S.addRule(`${c.domain}: ${c.answer.split('\n')[0].slice(0,90)}`);say(`<span class="st new">Nou</span> Instrucțiune salvată în Reguli agent.`);}return;}
  const n=e.target.closest('.rail nav a, .tabs-m a'); if(n&&n.hash){document.querySelectorAll('.rail nav a, .tabs-m a').forEach(a=>a.classList.toggle('on',a.hash===n.hash));}
});
$('#resetDemo').addEventListener('click',()=>{
  if(!confirm('Resetează demo? Cazurile noi se șterg, revin cele de exemplu.')) return;
  Object.keys(drafts).forEach(k=>delete drafts[k]); closeDlg(); note=''; S.reset(); buildAuto();
  say('<span class="st new">Demo</span> Datele au fost resetate.');
});

/* ---------- autonomy levels per domain (saved) ---------- */
const D=[['Imobiliare',1],['Contracte',1],['Drept civil',1],['Muncă',0],['Familie',2],['Penal / instanță',2]];
const L=['Automat','Cu aprobare','Preia consultantul'];
function buildAuto(){
  const tb=$('#auto'), saved=S.auto(); tb.innerHTML='';
  D.forEach(([n,v])=>{ if(saved[n]!=null) v=saved[n];
    const tr=document.createElement('tr');
    tr.innerHTML=`<td>${esc(n)}</td><td><div class="seg" role="group" aria-label="${esc(n)}">${L.map((l,i)=>`<button type="button" aria-pressed="${i===v}" class="${i===v?'on':''}">${esc(l)}</button>`).join('')}</div></td>`;
    tr.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{tr.querySelectorAll('button').forEach(x=>{x.classList.remove('on');x.setAttribute('aria-pressed','false');});
      b.classList.add('on');b.setAttribute('aria-pressed','true');S.setAuto(n,i);});
    tb.appendChild(tr);});
}
buildAuto();

/* ---------- knowledge base upload: listed locally, never sent anywhere ---------- */
const up=$('#kbup');
if(up) up.addEventListener('change',()=>{
  const rows=[...up.files].map(f=>`<tr><td>${esc(f.name)}</td><td>Încărcat</td><td class="mono">${esc(S.date(Date.now()))}</td><td><span class="st wait">De verificat</span></td></tr>`).join('');
  $('#kbRows').insertAdjacentHTML('beforeend',rows); up.value='';
});

render();
S.on(render);
})();
