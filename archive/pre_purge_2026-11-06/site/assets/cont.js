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
/* what happens next: the human act offered on this case, its fixed price, or what was already asked for */
const price=o=>o.price_label||((window.LC_CATALOG||{items:[]}).items.find(x=>x.id===o.catalog_id)||{}).price_label||'[—]';
function offerBlock(c){
  const o=c.offer; if(!o) return '';
  if(c.accepted_offer||c.kind==='document') return `<div class="case-next"><b>Serviciu cerut</b>${esc(o.title)} · <span class="cat-p">${esc(price(o))}</span><p class="case-note" style="margin:6px 0 0">Consultantul confirmă prețul și pașii. Plata după confirmarea consultantului.</p></div>`;
  return `<div class="offer"><span class="of-k">Dacă vreți să lucreze un om</span><span class="of-h"><b>${esc(o.title)}</b><span class="of-p">${esc(price(o))}</span></span>${o.why?`<p>${esc(o.why)}</p>`:''}`+
    `<button type="button" class="btn btn-orange btn-sm" data-accept="${esc(c.id)}">Vreau acest serviciu</button><p class="of-n">Preț fix. Plata după confirmarea consultantului.</p></div>`;
}
function answer(c){
  const a=c.answer||c.ai;
  if(finished(c)){const w=validatedAt(c);
    return `<div class="case-a hum"><span class="case-meta">Validat de consultant${c.corrected?' · corectat':''}</span>${S.text(a)}`+
      `<span class="v-when">Verificat și asumat de consultant${w?' · '+esc(w):''}. Are valoare de consultație.</span></div>`+srcs(c)+
      `<div class="case-acts"><button type="button" class="btn btn-ink btn-sm" data-print="${esc(c.id)}">Tipărește sau salvează PDF</button>`+
      `<button type="button" class="btn btn-line-ink btn-sm" data-dl="${esc(c.id)}">Descarcă .txt</button></div>`+
      `<div class="case-next"><b>Ce urmează</b><div class="acts"><a class="btn btn-line-ink btn-sm" href="index.html#agent">Întrebare în continuare</a>`+
      `<a class="btn btn-line-ink btn-sm" href="preturi.html">Prețuri</a></div></div>`+offerBlock(c);}
  if(c.status==='rejected') return `<p class="case-note">Răspunsul AI a fost retras. Consultantul pregătește alt răspuns.</p>`+offerBlock(c);
  if(c.status==='sens'||c.status==='taken') return `<p class="case-note">${c.status==='taken'?'Consultantul a preluat cazul. Vă scrie aici.':'Caz sensibil. Asistentul nu răspunde. Consultantul preia cazul. Nu sunteți singur.'}</p>`+offerBlock(c);
  if(!c.ai) return `<p class="case-note">Se pregătește.</p>`+offerBlock(c);
  if(c.status==='review'&&S.remote) return `<p class="case-note">Răspunsul AI e la consultant. Îl vedeți aici după validare.</p>`+offerBlock(c);
  return `<div class="case-a ai"><span class="case-meta">Generat de AI · nevalidat</span>${S.text(c.ai)}</div>`+srcs(c)+
    (c.status==='ai'?`<p class="case-acts"><button type="button" class="btn btn-ink btn-sm" data-val="${esc(c.id)}">Cere verificarea consultantului</button></p>`:`<p class="case-note">Consultantul verifică.</p>`)+offerBlock(c);
}
/* a reminder before the deadline (remote): the person picks the day; with an account it comes by e-mail */
function remindBlock(c){
  if(!S.remote||c.remind_at===undefined) return '';
  const fid='rem-'+c.id;
  return `<div class="case-rem">${c.deadline?`<p class="case-note" style="margin:0 0 8px">Termen: <b>${esc(c.deadline)}</b></p>`:''}`+
    (c.remind_at?`<p style="margin:0 0 8px">Memento pe <b>${esc(c.remind_at)}</b>${c.remind_sent?' · trimis':''}. <button type="button" class="linkbtn" data-rem-off="${esc(c.id)}">Scoate</button></p>`
    :`<label class="case-meta" for="${fid}">Vreau un memento</label><span class="rem-row"><input type="date" id="${fid}" min="${new Date().toISOString().slice(0,10)}"><button type="button" class="btn btn-line-ink btn-sm" data-rem="${esc(c.id)}">Amintiți-mi</button></span>`)+
    `<p class="case-note" style="margin:6px 0 0">${'Cu cont, vă scriem pe e-mail în ziua aleasă. Fără cont, îl vedeți aici.'}</p></div>`;
}
function detail(){
  const c=sel&&S.get(sel);
  if(!c){$('#trHead').textContent='Traseu';$('#trBody').innerHTML='<p class="muted" style="margin:0">Alegeți o solicitare.</p>';return;}
  $('#trHead').innerHTML=`${esc(c.id)} · traseu <span class="r">${S.badge(c.status,'client')}</span>`;
  $('#trBody').innerHTML=`<p class="print-head">LegalConsult.md · ${esc(c.id)} · tipărit ${esc(S.date(Date.now()))}</p>`+
    `<p class="case-title">${esc(c.title)}</p>${timeline(c)}<div class="case-q"><span class="case-meta">Dvs.</span>${S.text(c.question)}</div>${answer(c)}${remindBlock(c)}`+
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
  const all=S.all(), act=all.filter(isActive), hist=all.filter(isHist), docs=all.filter(c=>c.kind==='document'), asked=all.filter(c=>c.offer&&(c.accepted_offer||c.kind==='document')&&!(c.kind==='question'&&all.some(d=>(d.parent||d.link)===c.id))), offered=all.filter(c=>c.kind==='question'&&c.offer&&!c.accepted_offer);
  if(!sel||!S.get(sel)) sel=(act[0]||all[0]||{}).id||null;
  $('#ctAct').textContent=act.length;
  const k={work:act.length,done:all.filter(finished).length,due:asked.length,docs:docs.length};
  document.querySelectorAll('#kpis [data-k]').forEach(b=>b.textContent=k[b.dataset.k]);
  $('#actRows').innerHTML=act.length?act.map(c=>`<tr${c.id===sel?' class="is-sel"':''}><td>${open(c.id)}</td><td>${esc(c.kind==='document'?c.title:'Întrebare: '+c.title)}<br><span class="muted">${esc(sub(c))}</span></td><td>${S.badge(c.status,'client')}</td></tr>`).join('')
    :all.length?'<tr><td colspan="3" class="empty">Nicio solicitare activă. <a href="index.html#agent">Puneți o întrebare</a>.</td></tr>'
    :'<tr><td colspan="3" class="empty"><b>Încă nu aveți solicitări</b>Puneți prima întrebare. Răspunsul și verificarea consultantului apar aici. <br><a class="btn btn-orange btn-sm" style="margin-top:12px" href="index.html#agent">Pune o întrebare</a></td></tr>';
  $('#histRows').innerHTML=hist.length?hist.map(c=>`<tr${c.id===sel?' class="is-sel"':''}><td class="mono">${esc(S.date(c.created))}</td><td>${esc(c.title)}<br><span class="muted mono">${esc(c.id)}</span></td><td>${S.badge(c.status,'client')}</td><td>${c.status==='ai'?`<button type="button" class="linkbtn mono" data-val="${esc(c.id)}">Cere verificarea</button>`:`<a class="mono" href="#traseu" data-open="${esc(c.id)}">Deschide</a>`}</td></tr>`).join('')
    :'<tr><td colspan="4" class="empty">Încă nu aveți consultații.</td></tr>';
  $('#docRows').innerHTML=docs.length?docs.map(c=>`<tr><td><a href="#traseu" data-open="${esc(c.id)}">${esc(c.title)}</a><br><span class="muted mono">${esc(c.id)}</span></td><td>${S.badge(c.status,'client')}${finished(c)?` <button type="button" class="linkbtn mono" data-dl="${esc(c.id)}">Descarcă</button>`:''}</td></tr>`).join('')
    :'<tr><td class="empty">Niciun document. <a href="index.html#documente">Solicitați unul</a>.</td></tr>';
  $('#payBody').innerHTML=(asked.length?`<p class="case-meta">Cerute</p>`+asked.map(c=>`<div class="pay-row"><p style="margin:0 0 4px"><b>${esc(c.offer.title)}</b> · <span class="cat-p">${esc(price(c.offer))}</span></p>
      <p class="mono muted" style="margin:0">${esc(c.id)} · ${finished(c)?'confirmat de consultant':'consultantul confirmă prețul și pașii'} · plata după confirmarea consultantului</p></div>`).join(''):'')+
    (offered.length?`<p class="case-meta" style="margin-top:${asked.length?18:0}px">Propuse</p>`+offered.map(c=>`<div class="pay-row"><p style="margin:0 0 4px"><b>${esc(c.offer.title)}</b> · <span class="cat-p">${esc(price(c.offer))}</span></p>
      <p class="mono muted" style="margin:0 0 10px">Pentru ${esc(c.id)}: ${esc(c.title)}</p><button type="button" class="btn btn-line-ink btn-sm" data-accept="${esc(c.id)}">Vreau acest serviciu</button></div>`).join(''):'')||
    '<p class="muted" style="margin:0">Nimic de plătit. Întrebările sunt gratuite.</p>';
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
  const rm=e.target.closest('[data-rem],[data-rem-off]'); if(rm){const id=rm.dataset.rem||rm.dataset.remOff, inp=rm.dataset.rem?document.getElementById('rem-'+id):null;
    if(inp&&!inp.value){inp.focus();return;} rm.disabled=true;
    S.remind(id,inp?inp.value:null).then(()=>{sel=id;}).catch(x=>{rm.disabled=false;alert(x.message||'Nu s-a salvat.');});return;}
  const ac=e.target.closest('[data-accept]'); if(ac){const c=S.get(ac.dataset.accept);if(!c||!c.offer)return;ac.disabled=true;ac.textContent='Se trimite…';
    S.accept(c.id,c.offer).then(()=>{sel=c.id;render();const n=$('#trBody');if(n)n.insertAdjacentHTML('afterbegin','<p class="case-note" role="status">Cerere trimisă. Consultantul confirmă prețul și pașii. Plata după confirmarea consultantului.</p>');})
      .catch(()=>{ac.disabled=false;ac.textContent='Nu s-a trimis. Încercați din nou';});return;}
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

/* ---------- account: e-mail → 6-digit code (remote, when the server has accounts) ---------- */
const box=$('#intra'), body=$('#authBody'), who=$('#who');
let mail='';
const showWho=me=>{const ml=$('#meLine');if(ml){ml.hidden=!me;ml.innerHTML=me?`În cont: ${esc(me.email)} · <button type="button" class="linkbtn" data-logout>Ieșire</button>`:'';}if(!who)return;who.innerHTML=me?`${esc(me.email)}<br><button type="button" class="linkbtn" data-logout>Ieșire</button>`:`Fără cont<br>Cazurile stau în acest browser · <a href="#intra">Intră în cont</a>`;};
function stepMail(err){
  body.innerHTML=`<form class="auth-f" id="authMail" novalidate>
    <p class="auth-p">Păstrați cazurile pe orice telefon. Fără parolă: vă trimitem un cod de 6 cifre.</p>
    <div class="field"><label for="aMail">Adresa de e-mail</label><input id="aMail" type="email" autocomplete="email" inputmode="email" required maxlength="160" value="${esc(mail)}"${err?' aria-invalid="true" aria-describedby="aErr"':''}></div>
    ${err?`<p class="err" id="aErr" role="alert">${esc(err)}</p>`:''}
    <button class="btn btn-ink" type="submit">Trimite codul</button>
    <p class="auth-n">Puteți întreba și fără cont. Cazurile din acest browser trec în cont după intrare.</p></form>`;
  $('#authMail').addEventListener('submit',e=>{e.preventDefault();const v=$('#aMail').value.trim();
    if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)){stepMail('Scrieți o adresă de e-mail corectă.');$('#aMail').focus();return;}
    mail=v;const b=e.target.querySelector('button');b.disabled=true;b.textContent='Se trimite…';
    S.authStart(v).then(()=>{stepCode();$('#aCode').focus();}).catch(x=>{stepMail(x.status===429?x.message:x.status===0?'Serverul nu răspunde. Încercați din nou.':'Codul nu a plecat. Încercați din nou.');$('#aMail').focus();});});
}
function stepCode(err){
  body.innerHTML=`<form class="auth-f" id="authCode" novalidate>
    <p class="auth-p">Am trimis un cod de 6 cifre la <b>${esc(mail)}</b>. Uitați-vă și în Spam.</p>
    <div class="field"><label for="aCode">Codul din e-mail</label><input id="aCode" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" required${err?' aria-invalid="true" aria-describedby="aErr"':''}></div>
    ${err?`<p class="err" id="aErr" role="alert">${esc(err)}</p>`:''}
    <button class="btn btn-ink" type="submit">Intră în cont</button>
    <p class="auth-n"><button type="button" class="linkbtn" data-amail>Alt e-mail sau cod nou</button></p></form>`;
  $('#authCode').addEventListener('submit',e=>{e.preventDefault();const v=$('#aCode').value.replace(/\D/g,'');
    if(v.length!==6){stepCode('Codul are 6 cifre.');$('#aCode').focus();return;}
    const b=e.target.querySelector('button[type=submit]');b.disabled=true;b.textContent='Se verifică…';
    S.authVerify(mail,v).then(j=>{signedIn(j.me||{email:mail},true);}).catch(x=>{stepCode(x.status===429?x.message:x.status===0?'Serverul nu răspunde. Încercați din nou.':'Codul nu e corect sau a expirat. Verificați și încercați din nou.');$('#aCode').focus();});});
}
function signedIn(me,fresh){
  showWho(me); box.hidden=!fresh;
  if(fresh){$('#authH').textContent='Sunteți în cont';body.innerHTML=`<p class="auth-p" role="status" tabindex="-1" id="aOk">Ați intrat ca <b>${esc(me.email)}</b>. Cazurile din acest browser sunt acum în cont.</p>`;$('#aOk').focus();}
}
document.addEventListener('click',e=>{
  if(e.target.closest('[data-amail]')){stepMail();$('#aMail').focus();return;}
  if(e.target.closest('[data-logout]')){S.authLogout().catch(()=>{}).then(()=>{showWho(null);$('#authH').textContent='Intrați în cont';box.hidden=false;stepMail();});}
});
if(box&&body) S.me().then(r=>{
  if(r.state==='in'){signedIn(r.me,false);return;}
  if(r.state==='out'){showWho(null);box.hidden=false;stepMail();return;}
  if(who) who.innerHTML=S.remote?'Fără cont<br>Cazurile stau în acest browser':'Demonstrație<br>Cazurile stau în acest browser';
});
})();
