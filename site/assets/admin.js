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
  const head=`<span class="mono muted">${esc(c.id)} · ${esc(c.domain)}${c.kind!=='question'?' · '+esc(c.kind):''}</span> ${S.badge(c.status,'admin')}<br><b>${esc(c.title)}</b><br>„${S.text(c.question)}”`+
    (c.contact?`<br><span class="mono muted">Contact: ${esc(c.contact)}</span>`:'')+
    ((c.parent||c.link)?`<br><span class="mono muted">Din cazul ${esc(c.parent||c.link)}</span>`:'');
  const body=open
    ? `<label class="mono muted" for="${fid}">${c.ai&&c.status!=='rejected'?'Răspunsul AI · corectați direct':'Răspunsul dvs.'}</label>
       <textarea class="ans" id="${fid}" data-id="${esc(c.id)}" rows="6" placeholder="Scrieți răspunsul dvs.">${esc(text)}</textarea>
       ${c.ai?'':`<p class="mono muted" style="margin:6px 0 0">Agentul nu a răspuns. Cazul așteaptă preluarea dvs.</p>`}`
    : `${S.text(c.answer||c.ai)||'<span class="muted">Fără răspuns.</span>'}`;
  const b=(act,label,cls)=>`<button type="button" class="btn sm" data-act="${act}" data-id="${esc(c.id)}">${label}</button>`;
  let acts='';
  if(open){
    acts+=b('ok','Aprobă','');
    if(c.ai&&c.status!=='rejected') acts+=b('no','Respinge','');
    if(c.status!=='taken') acts+=b('take','Preiau cazul',c.status==='sens'?'':'');
  }
  if(c.status==='validated') acts+=b('deliver','Livrează în cont','');
  const sid=`st-${c.id}-${ctx}`;
  const select=`<span class="st-pick"><label class="mono muted" for="${sid}">Statut</label> <select id="${sid}" data-status="${esc(c.id)}">${S.ORDER.map(k=>`<option value="${k}"${k===c.status?' selected':''}>${esc(S.STATUS[k].admin)}</option>`).join('')}</select></span>`;
  const hint={sens:'Beneficiarul vede: „la consultant”.',review:'Aprobarea apare imediat în contul beneficiarului.',taken:'Agentul e oprit pe acest caz.',rejected:'Răspunsul AI a fost retras. Scrieți răspunsul dvs.',nou:'Solicitare nouă.',ai:'Beneficiarul nu a cerut încă verificarea.',validated:'Beneficiarul vede: „validat de consultant”.',delivered:'Livrat în cont.'}[c.status]||'';
  return `<article class="review" data-case="${esc(c.id)}"><div class="q">${head}</div>
    <div class="a">${body}<div class="src">${srcLine(c)}</div></div>
    <footer>${acts}${select}<span class="note">${esc(hint)}</span></footer></article>`;
}
function history(c){
  return `<ol class="timeline case-hist">${c.history.slice().reverse().map(h=>`<li class="done">${esc(S.STATUS[h.status]?S.STATUS[h.status].admin:h.status)}<small>${esc(S.date(h.at))}${h.note?' · '+esc(h.note):''}</small></li>`).join('')}</ol>`;
}

let KB=null, built=false;
const srcLine=c=>{const l=(c.sources||[]).map(x=>{const e=x&&typeof x==='object'?x:(KB&&KB[x])||null,n=e?(e.ref||e.title||(e.source&&e.source.title)||e.id):x;
    return esc(n)+(e&&e.verified?'':' <span class="unv">neverificată</span>');});
  return l.length?'Surse: '+l.join('; '):'Fără sursă în bază · verificați manual';};
function login(msg){
  $('#queue').innerHTML=`<form class="login" id="loginF" novalidate>
    <label class="mono muted" for="akey" style="flex-basis:100%">Cheia de administrare</label>
    <span class="key"><input id="akey" type="password" autocomplete="current-password" spellcheck="false" autocapitalize="off" required aria-describedby="akeyHint${msg?' akeyErr':''}"${msg?' aria-invalid="true"':''}>
      <button type="button" class="eye" id="akeyEye" aria-controls="akey" aria-pressed="false">Arată</button></span>
    <button class="btn sm" type="submit">Intră</button>
    <p class="hint" id="akeyHint">Cheia apare în terminalul serverului la pornire și în server/data/admin_key.</p>
    ${msg?`<p class="err" id="akeyErr" role="alert">${esc(msg)}</p>`:''}</form>`;
  const f=$('#loginF'), inp=$('#akey'), eye=$('#akeyEye'), go=f.querySelector('button[type=submit]');
  eye.addEventListener('click',()=>{const show=inp.type==='password';inp.type=show?'text':'password';eye.textContent=show?'Ascunde':'Arată';eye.setAttribute('aria-pressed',show);inp.focus();});
  f.addEventListener('submit',e=>{e.preventDefault();const k=inp.value.trim();
    if(!k){login('Introduceți cheia.');return;}
    go.disabled=true; go.textContent='Se verifică…'; S.setAdminKey(k);
    S.call('/api/admin/check').then(j=>{if(!j.ok&&j.totp){totp(k);return;}if(!j.ok){const e=new Error('key');e.status=401;throw e;}return S.refresh();})
      .catch(err=>{S.setAdminKey(null);login(err.status===401?'Cheie greșită. Verificați și încercați din nou.':'Serverul nu răspunde. Încercați din nou.');});});
  inp.focus();
}
/* second factor (LC_ADMIN_TOTP set): the 6-digit code from the authenticator app → admin session cookie */
function totp(k,msg){
  $('#queue').innerHTML=`<form class="login" id="totpF" novalidate>
    <label class="mono muted" for="acode" style="flex-basis:100%">Codul din aplicația de autentificare</label>
    <span class="key"><input id="acode" inputmode="numeric" autocomplete="one-time-code" maxlength="6" required${msg?' aria-invalid="true" aria-describedby="akeyErr"':''}></span>
    <button class="btn sm" type="submit">Intră</button>
    ${msg?`<p class="err" id="akeyErr" role="alert">${esc(msg)}</p>`:''}</form>`;
  const f=$('#totpF'), inp=$('#acode'); inp.focus();
  f.addEventListener('submit',e=>{e.preventDefault();
    S.call('/api/admin/login',{key:k,code:inp.value.trim()}).then(()=>S.refresh()).catch(x=>totp(k,x.status===429?'Prea multe încercări. Așteptați 15 minute.':'Cod greșit. Încercați din nou.'));});
}
function logout(){
  if(S.remote) S.call('/api/admin/logout',{}).catch(()=>{});
  S.setAdminKey(null); KB=null; built=false; Object.keys(drafts).forEach(k=>delete drafts[k]); closeDlg(); note='';
  login(); const lo=$('#logout'); if(lo) lo.hidden=true;
  S.refresh().catch(()=>{});
}
const CATS={legislatie:'Legislație',jurisprudenta:'Jurisprudență',modele:'Modele de acte',opinii:'Opinii juridice',referinta:'Documente de referință',instructiuni:'Instrucțiuni'};
let editing=null;
function loadKB(){
  if(!S.remote||!S.isAdmin) return;
  S.call('/api/admin/kb').then(j=>{const L=j.entries||[];KB={};L.forEach(e=>KB[e.id]=e);
    const n=f=>L.filter(f).length;
    $('#kbStats').innerHTML=[[n(e=>e.verified),'Verificate'],[n(e=>e.stale),'De verificat']].map(([b,l])=>`<div><b>${esc(b)}</b><span>${esc(l)}</span></div>`).join('');
    $('#kbList').innerHTML=L.length?L.map(e=>`<tr><td><b>${esc(e.title)}</b><span class="kb-text">${esc(e.preview)}</span></td><td>${esc(CATS[e.category]||e.category||'—')}<br>${esc(e.domain)}</td>
      <td>${e.verified&&!e.stale?'<span class="st ok">Verificat</span>':`<button type="button" class="btn sm" data-kbv="${esc(e.id)}">Confirmă</button>`}${e.stale?`<br><span class="st wait">${esc(e.stale)}</span>`:''}${e.reviewed_at?`<br><span class="mono">${esc(e.reviewed_at)}</span>`:''}<br><button type="button" class="linkbtn" data-kbe="${esc(e.id)}">Modifică</button> · <button type="button" class="linkbtn" data-kbd="${esc(e.id)}">Șterge</button></td></tr>`).join('')
      :'<tr><td colspan="3" class="empty">Baza este goală.</td></tr>';
    render();}).catch(x=>{$('#kbNote').textContent=x.status===404?'Baza de cunoștințe nu răspunde pe acest server.':'Baza nu s-a încărcat.';});
}
function kbFill(e){
  editing=e?e.id:null;
  $('#kbTitle').value=e?e.title:'';$('#kbText').value=e?e.text:'';$('#kbCat').value=e&&e.category||'legislatie';
  $('#kbSrc').value=e&&e.source&&e.source.url||'';$('#kbSave').textContent=e?'Salvează modificarea':'Adaugă în bază';
}
function buildKB(){
  const f=$('#kbForm'); if(!f) return;
  $('#kbCat').innerHTML=Object.entries(CATS).map(([k,v])=>`<option value="${k}">${esc(v)}</option>`).join('');
  $('#kbFile').addEventListener('change',e=>{const x=e.target.files[0];if(!x)return;const r=new FileReader();
    r.onload=()=>{$('#kbText').value=r.result;if(!$('#kbTitle').value)$('#kbTitle').value=x.name.replace(/\.[^.]+$/,'');};r.readAsText(x);});
  f.addEventListener('submit',e=>{e.preventDefault();const note=$('#kbNote');
    if(!S.remote){note.textContent='Baza se modifică doar cu serverul pornit.';return;}
    const prev=editing&&KB&&KB[editing], b={category:$('#kbCat').value,country:'MD',title:$('#kbTitle').value,text:$('#kbText').value,source_url:$('#kbSrc').value,domain:prev&&prev.domain||'Altele'};
    if(editing) b.id=editing;
    S.call('/api/admin/kb',b).then(()=>{note.textContent='Salvat.';f.reset();kbFill(null);loadKB();}).catch(x=>{note.textContent=x.message||'Nu s-a salvat.';});});
}
/* ---------- client records ---------- */
let clientN=-1, clientId=null;
const who=c=>c.email||c.contact||'[—]';
function loadClients(){
  if(!S.remote||!S.isAdmin) return;
  S.call('/api/admin/clients').then(j=>{const L=j.clients||[];
    $('#clientRows').innerHTML=L.length?L.map(c=>`<tr class="${c.id===clientId?'is-sel':''}"><td><button type="button" class="linkbtn" data-client="${esc(c.id)}">${esc(who(c))}</button></td><td>${esc(c.cases)}</td><td>${esc(c.open)}</td><td>${esc(c.paid||0)}</td><td class="mono">${esc(S.date(c.last))}</td></tr>`).join('')
      :'<tr><td colspan="5" class="empty">Niciun client.</td></tr>';
  }).catch(x=>{$('#clientRows').innerHTML=`<tr><td colspan="5" class="empty">${x.status===404?'Clienții nu răspund pe acest server.':'Clienții nu s-au încărcat.'}</td></tr>`;});
}
function openClient(id){
  S.call('/api/admin/clients?id='+encodeURIComponent(id)).then(j=>{const c=j.client,box=$('#clientBox');clientId=c.id;box.hidden=false;
    box.innerHTML=`<p class="case-title">${esc(who(c))}</p>
      <table class="rows"><tbody>${(c.list||[]).map(k=>`<tr><td class="mono">${esc(k.id)}</td><td>${esc(k.title)}</td><td>${S.badge(k.status,'admin')}</td><td>${k.paid?'Achitat':'[—]'}</td></tr>`).join('')}</tbody></table>
      <form id="noteForm"><div class="field"><label for="noteText">Notă</label><textarea id="noteText" rows="3" maxlength="4000">${esc(c.note)}</textarea></div><button class="btn sm" type="submit">Salvează</button></form>
      <p class="q-note" id="noteMsg" role="status"></p>`;
    loadClients();
  }).catch(()=>{$('#noteMsg')&&($('#noteMsg').textContent='Clientul nu s-a încărcat.');});
}
/* ---------- notifications and review interval ---------- */
function loadPolicy(){
  if(!S.remote||!S.isAdmin) return;
  S.call('/api/admin/policy').then(j=>{const p=j.policy||{};$('#polMail').value=p.notify_email||'';$('#polDays').value=p.kb_review_days||0;}).catch(()=>{$('#polNote').textContent='Setările nu s-au încărcat.';});
}
function buildPolicy(){
  const f=$('#polForm'); if(!f) return;
  f.addEventListener('submit',e=>{e.preventDefault();const note=$('#polNote');
    if(!S.remote){note.textContent='Setările se modifică doar cu serverul pornit.';return;}
    const d=$('#polDays').valueAsNumber;
    S.call('/api/admin/policy',{notify_email:$('#polMail').value.trim(),kb_review_days:Number.isInteger(d)?d:-1}).then(()=>{note.textContent='Salvat.';loadKB();}).catch(x=>{note.textContent=x.message||'Nu s-a salvat.';});});
}
/* re-rendering replaces the queue: keep the field the consultant is typing in */
function keepFocus(fn){
  const a=document.activeElement, id=a&&a.id, s=a&&a.selectionStart, e=a&&a.selectionEnd, y=a&&a.scrollTop;
  fn();
  if(id&&document.activeElement!==a){const n=document.getElementById(id);if(n&&n!==a){n.focus({preventScroll:true});try{if(s!=null)n.setSelectionRange(s,e);n.scrollTop=y;}catch(x){}}}
}
function banner(){
  const b=$('#netBanner'); if(!b) return;
  const e=S.remote&&S.error&&S.loaded;
  b.hidden=!e;
  if(e) b.innerHTML='<b>Fără legătură cu serverul.</b> Modificările nu se salvează până revine legătura. <button type="button" class="btn sm" data-retry>Reîncearcă acum</button>';
}
function render(){ keepFocus(draw); }
function draw(){
  banner();
  if(S.remote&&!S.loaded){
    document.body.classList.add('locked');
    $('#queue').innerHTML=S.error?'<div class="state"><b>Serverul nu răspunde</b>Cazurile nu se pot încărca. Verificați că serverul rulează.<br><button type="button" class="btn sm" data-retry>Reîncearcă</button></div>'
      :'<div class="state load" role="status">Se încarcă cazurile…</div>';
    return;
  }
  const lo=$('#logout'); if(lo) lo.hidden=!(S.remote&&S.isAdmin);
  document.body.classList.toggle('locked',S.remote&&!S.isAdmin);   /* before login only the key field shows */
  if(S.remote&&!S.isAdmin){
    if(S.hasAdminKey){S.setAdminKey(null);login('Cheia nu mai e valabilă. Intrați din nou.');return;}
    if(!$('#loginF'))login();return;}
  const all=S.all(), q=all.filter(c=>S.OPEN.includes(c.status)).sort((a,b)=>(b.status==='sens')-(a.status==='sens')||a.created-b.created);
  const today=new Date().toDateString();
  const k={rev:q.length,sens:all.filter(c=>c.status==='sens').length,today:all.filter(c=>new Date(c.created).toDateString()===today).length};
  document.querySelectorAll('#kpis [data-k]').forEach(b=>b.textContent=k[b.dataset.k]);
  $('#ctRev').textContent=q.length;
  const warn=S.persistent?'':'<p class="q-note" role="note">Stocarea locală e blocată. Datele nu se păstrează la reîncărcare.</p>';
  $('#queue').innerHTML=warn+`<div class="q-note" id="qNote" role="status">${note}</div>`+(q.length?q.map(c=>card(c,'q')).join(''):'<div class="state">Nimic de revizuit.</div>');
  $('#allRows').innerHTML=all.length?all.map(c=>`<tr><td class="mono">${esc(c.id)}</td><td>${esc(c.contact||'[—]')}</td><td>${esc(c.title)}</td><td>${S.badge(c.status,'admin')}</td><td><button type="button" class="linkbtn mono" data-openc="${esc(c.id)}">Deschide</button></td></tr>`).join('')
    :'<tr><td colspan="5" class="empty">Nicio solicitare încă.</td></tr>';
  if(S.remote&&S.isAdmin&&all.length!==clientN){clientN=all.length;loadClients();}
  $('#ruleRows').innerHTML=S.rules().map(r=>`<tr><td>${esc(r.text)}</td></tr>`).join('')||'<tr><td class="empty">Nicio regulă.</td></tr>';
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
      (corrected?` <button type="button" class="btn sm" data-rule="${esc(id)}">Salvează ca instrucțiune</button>`:''));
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
  const cl=e.target.closest('[data-client]'); if(cl){openClient(cl.dataset.client);return;}
  const o=e.target.closest('[data-openc]'); if(o){opener=o;openDlg(o.dataset.openc);return;}
  const rt=e.target.closest('[data-retry]'); if(rt){rt.disabled=true;rt.textContent='Se reîncearcă…';S.refresh().catch(()=>render());return;}
  if(e.target.closest('#logout')){logout();return;}
  const kv=e.target.closest('[data-kbv]'); if(kv){kv.disabled=true;S.call('/api/admin/kb/verify',{id:kv.dataset.kbv,verified:true}).then(loadKB).catch(()=>{kv.disabled=false;});return;}
  const ke=e.target.closest('[data-kbe]'); if(ke){S.call('/api/admin/kb?id='+encodeURIComponent(ke.dataset.kbe)).then(j=>{kbFill(j.entry);$('#kbTitle').focus();}).catch(()=>{$('#kbNote').textContent='Intrarea nu s-a încărcat.';});return;}
  const kd=e.target.closest('[data-kbd]'); if(kd){if(!confirm('Ștergeți intrarea din bază?'))return;S.call('/api/admin/kb/delete',{id:kd.dataset.kbd}).then(loadKB).catch(x=>{$('#kbNote').textContent=x.message||'Nu s-a șters.';});return;}
  const r=e.target.closest('[data-rule]'); if(r){const c=S.get(r.dataset.rule);if(c){S.addRule(`${c.domain}: ${c.answer.split('\n')[0].slice(0,90)}`);say(`<span class="st new">Nou</span> Instrucțiune salvată în Reguli agent.`);}return;}
  const n=e.target.closest('.rail nav a, .tabs-m a'); if(n&&n.hash){document.querySelectorAll('.rail nav a, .tabs-m a').forEach(a=>a.classList.toggle('on',a.hash===n.hash));}
});
document.addEventListener('submit',e=>{if(e.target.id!=='noteForm')return;e.preventDefault();const m=$('#noteMsg');
  S.call('/api/admin/clients',{id:clientId,note:$('#noteText').value}).then(()=>{m.textContent='Salvat.';}).catch(x=>{m.textContent=x.message||'Nu s-a salvat.';});});
$('#ruleForm').addEventListener('submit',e=>{e.preventDefault();const i=$('#ruleText'),t=i.value.trim();if(!t)return;S.addRule(t);i.value='';});
/* ---------- autonomy levels per domain (saved) ---------- */
const D0=[['TVA',0],['e-Factura',0],['Declarații',0],['Impozit pe venit',0],['Salarii',0],['Dividende',1],['Microîntreprinderi',1],['Juridic',1],['Control fiscal',2]];
const L=['Automat','Cu aprobare','Preia consultantul'];
function buildAuto(){
  const tb=$('#auto'), saved=S.auto(); tb.innerHTML='';
  const D=S.remote&&S.domains().length?S.domains().map(d=>[d,saved[d]!=null?saved[d]:1]):D0;
  D.forEach(([n,v])=>{ if(saved[n]!=null) v=saved[n];
    const tr=document.createElement('tr');
    tr.innerHTML=`<td>${esc(n)}</td><td><div class="seg" role="group" aria-label="${esc(n)}">${L.map((l,i)=>`<button type="button" aria-pressed="${i===v}" class="${i===v?'on':''}">${esc(l)}</button>`).join('')}</div></td>`;
    tr.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{tr.querySelectorAll('button').forEach(x=>{x.classList.remove('on');x.setAttribute('aria-pressed','false');});
      b.classList.add('on');b.setAttribute('aria-pressed','true');S.setAuto(n,i);});
    tb.appendChild(tr);});
}
buildAuto();

buildKB();
buildPolicy();
if(S.remote) $('#modeTag').textContent='Date reale';
render();
S.on(render);
if(S.remote){ S.on(()=>{ if(S.isAdmin&&!built){ built=true; buildAuto(); loadKB(); loadPolicy(); } }); }
})();
