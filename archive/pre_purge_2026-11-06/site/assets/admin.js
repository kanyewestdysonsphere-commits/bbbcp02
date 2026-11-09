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
    (c.contact?`<br><span class="mono muted">Contact: ${esc(c.contact)}</span>`:'')+
    (c.offer?`<br><span class="mono muted">Ofertă: ${esc(c.offer.title)} · ${esc(c.offer.price_label||'[—]')}</span> ${c.accepted_offer||c.kind==='document'?'<span class="st new">Cerută de beneficiar</span>':'<span class="st wait">Propusă</span>'}`:'')+
    ((c.parent||c.link)?`<br><span class="mono muted">Din cazul ${esc(c.parent||c.link)}</span>`:'');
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
    <div class="a">${body}<div class="src">${srcLine(c)}</div></div>
    <footer>${acts}${select}<span class="note">${esc(hint)}</span></footer></article>`;
}
function history(c){
  return `<ol class="timeline case-hist">${c.history.slice().reverse().map(h=>`<li class="done">${esc(S.STATUS[h.status]?S.STATUS[h.status].admin:h.status)}<small>${esc(S.date(h.at))}${h.note?' · '+esc(h.note):''}</small></li>`).join('')}</ol>`;
}

let KB=null, built=false;
const srcLine=c=>{const l=(c.sources||[]).map(id=>KB&&KB[id]?esc(KB[id].ref)+(KB[id].verified?'':' <span class="unv">neverificată</span>'):esc(id));
  return l.length?'Surse: '+l.join('; '):(S.remote?'Fără sursă în bază · verificați manual':'Surse: [act normativ — art. —] · Baza: versiunea [—]');};
function login(msg){
  $('#queue').innerHTML=`<form class="login" id="loginF" novalidate>
    <label class="mono muted" for="akey" style="flex-basis:100%">Cheia de administrare</label>
    <span class="key"><input id="akey" type="password" autocomplete="current-password" spellcheck="false" autocapitalize="off" required aria-describedby="akeyHint${msg?' akeyErr':''}"${msg?' aria-invalid="true"':''}>
      <button type="button" class="eye" id="akeyEye" aria-controls="akey" aria-pressed="false">Arată</button></span>
    <button class="btn btn-ink btn-sm" type="submit">Intră</button>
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
    <button class="btn btn-ink btn-sm" type="submit">Intră</button>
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
function loadPrices(){
  if(!S.remote||!S.isAdmin) return;
  S.call('/api/admin/catalog').then(j=>{const st=(j.stats&&j.stats.items)||{};
    $('#priceRows').innerHTML=(j.items||[]).map(x=>{const n=st[x.id]||{};return `<tr data-pid="${esc(x.id)}"><td><b>${esc(x.title)}</b><span class="kb-text">${esc(x.country)} · ${esc(x.for)}${x.free?' · gratuit':''}</span></td>
      <td class="pe-n">${x.free?'—':`<label class="sr" for="pp-${esc(x.id)}">Preț ${esc(x.title)}</label><input id="pp-${esc(x.id)}" inputmode="decimal" value="${x.price==null?'':esc(x.price)}" placeholder="gol">`}</td>
      <td class="pe-l">${x.free?esc(x.price_label):`<label class="sr" for="pl-${esc(x.id)}">Etichetă ${esc(x.title)}</label><input id="pl-${esc(x.id)}" value="${esc(x.price_label||'')}" placeholder="[—]">`}</td>
      <td class="mono">${n.shown||0} · ${n.accepted||0}</td>
      <td>${x.free?'':`<button type="button" class="btn btn-line-ink btn-sm" data-psave="${esc(x.id)}">Salvează</button>`}</td></tr>`;}).join('');
  }).catch(()=>{});
}
function loadKB(){
  if(!S.remote||!S.isAdmin) return;
  S.call('/api/kb').then(j=>{KB={};j.entries.forEach(e=>KB[e.id]=e);
    const n=f=>j.entries.filter(f).length;
    const st=$('#kbStats'); if(st) st.innerHTML=[[n(e=>/MD/.test(e.country)),'Moldova'],[n(e=>/RO/.test(e.country)),'România'],[n(e=>e.verified),'Verificate'],[n(e=>!e.verified),'De verificat'],['v. '+j.version,'Versiune']].map(([b,l])=>`<div><b>${esc(b)}</b><span>${esc(l)}</span></div>`).join('');
    const tb=$('#kbStatic'); if(tb) tb.innerHTML=j.entries.map(e=>`<tr><td><b>${esc(e.title)}</b><span class="kb-text">${esc(e.text)}</span><span class="kb-text mono">${esc(e.ref)}</span></td><td>${esc(e.country)} · ${esc(e.domain)}</td><td class="mono">${e.deadline?esc(e.deadline):'—'}</td>
      <td>${e.verified?'<span class="st ok">Verificat</span>':`<button type="button" class="btn btn-green btn-sm" data-kbv="${esc(e.id)}">Confirm</button>`}</td></tr>`).join('');
    render();}).catch(()=>{});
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
  if(e) b.innerHTML='<b>Fără legătură cu serverul.</b> Modificările nu se salvează până revine legătura. <button type="button" class="btn btn-line-ink btn-sm" data-retry>Reîncearcă acum</button>';
}
function render(){ keepFocus(draw); }
function draw(){
  banner();
  if(S.remote&&!S.loaded){
    document.body.classList.add('locked');
    $('#queue').innerHTML=S.error?'<div class="state"><b>Serverul nu răspunde</b>Cazurile nu se pot încărca. Verificați că serverul rulează.<br><button type="button" class="btn btn-ink btn-sm" data-retry>Reîncearcă</button></div>'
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
  $('#queue').innerHTML=warn+`<div class="q-note" id="qNote" role="status">${note}</div>`+(q.length?q.map(c=>card(c,'q')).join(''):'<div class="state"><b>Nimic de revizuit</b>Toate cazurile sunt la zi. Cazurile noi apar aici automat.</div>');
  $('#allRows').innerHTML=all.length?all.map(c=>`<tr><td class="mono">${esc(c.id)}</td><td>${esc(c.contact||'[—]')}</td><td>${esc(c.title)}</td><td>${S.badge(c.status,'admin')}</td><td><button type="button" class="linkbtn mono" data-openc="${esc(c.id)}">Deschide</button></td></tr>`).join('')
    :'<tr><td colspan="5" class="empty">Nicio solicitare încă.</td></tr>';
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
  const rt=e.target.closest('[data-retry]'); if(rt){rt.disabled=true;rt.textContent='Se reîncearcă…';S.refresh().catch(()=>render());return;}
  if(e.target.closest('#logout')){logout();return;}
  const ps=e.target.closest('[data-psave]'); if(ps){const id=ps.dataset.psave, pv=$('#pp-'+CSS.escape(id)).value.trim(), lv=$('#pl-'+CSS.escape(id)).value.trim();
    const price=pv===''?null:Number(pv.replace(',','.')); const pn=$('#priceNote');
    if(price!=null&&!(price>=0)){pn.textContent='Prețul e un număr (de ex. 300) sau gol.';return;}
    const body={id,price}; if(lv&&!(price!=null&&lv==='[—]')) body.price_label=lv;
    ps.disabled=true; S.call('/api/admin/catalog',body).then(()=>{pn.textContent='Salvat. Clienții văd prețul nou.';loadPrices();})
      .catch(x=>{ps.disabled=false;pn.textContent='Nu s-a salvat: '+(x.message||'eroare');});return;}
  const kv=e.target.closest('[data-kbv]'); if(kv){kv.disabled=true;S.call('/api/admin/kb/verify',{id:kv.dataset.kbv,verified:true}).then(loadKB).catch(()=>{kv.disabled=false;});return;}
  const r=e.target.closest('[data-rule]'); if(r){const c=S.get(r.dataset.rule);if(c){S.addRule(`${c.domain}: ${c.answer.split('\n')[0].slice(0,90)}`);say(`<span class="st new">Nou</span> Instrucțiune salvată în Reguli agent.`);}return;}
  const n=e.target.closest('.rail nav a, .tabs-m a'); if(n&&n.hash){document.querySelectorAll('.rail nav a, .tabs-m a').forEach(a=>a.classList.toggle('on',a.hash===n.hash));}
});
$('#resetDemo').addEventListener('click',()=>{
  if(!confirm('Resetează demo? Cazurile noi se șterg, revin cele de exemplu.')) return;
  Object.keys(drafts).forEach(k=>delete drafts[k]); closeDlg(); note=''; S.reset(); buildAuto();
  say('<span class="st new">Demo</span> Datele au fost resetate.');
});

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

/* ---------- knowledge base upload: listed locally, never sent anywhere ---------- */
const up=$('#kbup');
if(up) up.addEventListener('change',()=>{
  const rows=[...up.files].map(f=>`<tr><td>${esc(f.name)}</td><td>Încărcat</td><td class="mono">${esc(S.date(Date.now()))}</td><td><span class="st wait">De verificat</span></td></tr>`).join('');
  $('#kbRows').insertAdjacentHTML('beforeend',rows); up.value='';
});

if(S.remote){ $('#resetDemo').style.display='none'; $('#modeTag').textContent='MVP · date reale'; }
render();
S.on(render);
if(S.remote){ S.on(()=>{ if(S.isAdmin&&!built){ built=true; buildAuto(); loadKB(); loadPrices(); } }); }
})();
