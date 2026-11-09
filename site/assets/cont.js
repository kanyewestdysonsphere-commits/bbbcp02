/* LegalConsult.md — client account (cont.html). Reads cases from LCStore.
   States (remote): loading → list | empty | server unreachable (banner + retry). */
(function(){
const S=window.LCStore; if(!S) return;
const $=s=>document.querySelector(s), esc=S.esc;
let sel=null;

const isReq=c=>c.kind!=='question';
const isHist=c=>c.kind==='question'&&['ai','validated','delivered'].includes(c.status);
const isActive=c=>c.status!=='delivered'&&!isHist(c);
const finished=c=>c.status==='validated'||c.status==='delivered';
const sub=c=>({nou:'Solicitare primită',ai:isReq(c)?(c.ai?'Proiect AI gata':'La consultant'):'Răspuns AI primit',review:isReq(c)?(c.ai?'Proiect AI gata · așteaptă validarea':'La consultant'):'Așteaptă validarea',
  sens:'Caz sensibil · la consultant',taken:'Consultantul a preluat cazul',rejected:'Consultantul corectează răspunsul',validated:'Validat de consultant',delivered:'Livrat în cont'}[c.status]||'');
/* a source is an object from the server, or a bare id on older cases */
const srcName=x=>x&&typeof x==='object'?esc(x.ref||x.title||x.id)+(x.verified?'':' <span class="unv">neverificată</span>'):esc(x);
const srcs=c=>(c.sources&&c.sources.length)?`<p class="case-note">Surse: ${c.sources.map(srcName).join('; ')}</p>`:'';
const open=id=>`<a class="mono" href="#traseu" data-open="${esc(id)}">${esc(id)}</a>`;
const validatedAt=c=>{const h=(c.history||[]).filter(x=>x.status==='validated').pop();return h?S.date(h.at):'';};

function timeline(c){
  const steps=isReq(c)?S.TRACK.request:S.TRACK.question, cur=(S.STATUS[c.status]||S.STATUS.nou).step, all=c.status==='delivered';
  const when=k=>{const h=c.history.filter(x=>(S.STATUS[x.status]||{}).step===k).pop();return h?`<small>${esc(S.date(h.at))}${h.note?' · '+esc(h.note):''}</small>`:'';};
  return `<ol class="timeline">${steps.map((s,k)=>`<li class="${k<cur||all?'done':k===cur?'now':''}">${esc(s)}${k<=cur?when(k):''}</li>`).join('')}</ol>`;
}
function answer(c){
  const a=c.answer||c.ai;
  if(finished(c)){const w=validatedAt(c);
    return `<div class="case-a hum"><span class="case-meta">Validat de consultant${c.corrected?' · corectat':''}${w?' · '+esc(w):''}</span>${S.text(a)}</div>`+srcs(c)+
      `<div class="case-acts"><button type="button" class="btn sm" data-print="${esc(c.id)}">Tipărește sau salvează PDF</button>`+
      `<button type="button" class="btn sm" data-dl="${esc(c.id)}">Descarcă .txt</button></div>`;}
  if(c.status==='rejected') return `<p class="case-note">Răspunsul AI a fost retras. Consultantul pregătește alt răspuns.</p>`;
  if(c.status==='sens'||c.status==='taken') return `<p class="case-note">Cazul este la consultant.</p>`;
  if(!c.ai) return `<p class="case-note">Se pregătește.</p>`;
  if(c.status==='review'&&S.remote) return `<p class="case-note">Răspunsul AI este la consultant.</p>`;
  return `<div class="case-a ai"><span class="case-meta">Generat de AI · nevalidat</span>${S.text(c.ai)}</div>`+srcs(c)+
    (c.status==='ai'?`<p class="case-acts"><button type="button" class="btn sm" data-val="${esc(c.id)}">Cere validarea consultantului</button></p>`:`<p class="case-note">Consultantul verifică.</p>`);
}
function detail(){
  const c=sel&&S.get(sel);
  if(!c){$('#trHead').textContent='Traseu';$('#trBody').innerHTML='<p class="muted" style="margin:0">Alegeți o solicitare.</p>';return;}
  $('#trHead').innerHTML=`${esc(c.id)} · traseu <span class="r">${S.badge(c.status,'client')}</span>`;
  $('#trBody').innerHTML=`<p class="print-head">LegalConsult.md · ${esc(c.id)} · tipărit ${esc(S.date(Date.now()))}</p>`+
    `<p class="case-title">${esc(c.title)}</p>${timeline(c)}<div class="case-q"><span class="case-meta">Dvs.</span>${S.text(c.question)}</div>${answer(c)}`+
    `<p class="print-foot">Prototip. Conținut provizoriu.</p>`;
}
const loadingRow=n=>`<tr><td colspan="${n}"><div class="state load" role="status">Se încarcă solicitările…</div></td></tr>`;
const downRow=n=>`<tr><td colspan="${n}"><div class="state"><b>Serverul nu răspunde</b>Solicitările nu se pot încărca acum.<br><button type="button" class="btn sm" data-retry>Reîncearcă</button></div></td></tr>`;
function banner(){
  const b=$('#netBanner'); if(!b) return;
  const e=S.remote&&S.error;
  b.hidden=!e||!S.loaded;    /* before the first load the panels carry the message */
  if(e&&S.loaded) b.innerHTML=`<b>Fără legătură cu serverul.</b> Datele de mai jos pot fi vechi. Reîncercăm automat. <button type="button" class="btn sm" data-retry>Reîncearcă acum</button>`;
}
function render(){
  banner();
  if(S.remote&&!S.loaded){
    const row=S.error?downRow:loadingRow;
    $('#actRows').innerHTML=row(3); $('#histRows').innerHTML=row(4); $('#docRows').innerHTML=row(1);
    document.querySelectorAll('#kpis [data-k]').forEach(b=>b.textContent='—');
    $('#trBody').innerHTML=S.error?'<p class="muted" style="margin:0">Serverul nu răspunde.</p>':'<div class="state load" role="status">Se încarcă…</div>';
    return;
  }
  const all=S.all(), act=all.filter(isActive), hist=all.filter(isHist), docs=all.filter(isReq);
  if(!sel||!S.get(sel)) sel=(act[0]||all[0]||{}).id||null;
  $('#ctAct').textContent=act.length;
  const k={work:act.length,done:all.filter(finished).length,docs:docs.length};
  document.querySelectorAll('#kpis [data-k]').forEach(b=>b.textContent=k[b.dataset.k]);
  $('#actRows').innerHTML=act.length?act.map(c=>`<tr${c.id===sel?' class="is-sel"':''}><td>${open(c.id)}</td><td>${esc(isReq(c)?c.title:'Întrebare: '+c.title)}<br><span class="muted">${esc(sub(c))}</span></td><td>${S.badge(c.status,'client')}</td></tr>`).join('')
    :all.length?'<tr><td colspan="3" class="empty">Nicio solicitare activă. <a href="index.html#agent">Întrebare</a>.</td></tr>'
    :'<tr><td colspan="3" class="empty">Nicio solicitare. <a href="index.html#agent">Întrebare</a>.</td></tr>';
  $('#histRows').innerHTML=hist.length?hist.map(c=>`<tr${c.id===sel?' class="is-sel"':''}><td class="mono">${esc(S.date(c.created))}</td><td>${esc(c.title)}<br><span class="muted mono">${esc(c.id)}</span></td><td>${S.badge(c.status,'client')}</td><td>${c.status==='ai'?`<button type="button" class="linkbtn mono" data-val="${esc(c.id)}">Cere validarea</button>`:`<a class="mono" href="#traseu" data-open="${esc(c.id)}">Deschide</a>`}</td></tr>`).join('')
    :'<tr><td colspan="4" class="empty">Nicio consultație.</td></tr>';
  $('#docRows').innerHTML=docs.length?docs.map(c=>`<tr><td><a href="#traseu" data-open="${esc(c.id)}">${esc(c.title)}</a><br><span class="muted mono">${esc(c.id)}</span></td><td>${S.badge(c.status,'client')}${finished(c)?` <button type="button" class="linkbtn mono" data-dl="${esc(c.id)}">Descarcă</button>`:''}</td></tr>`).join('')
    :'<tr><td class="empty">Niciun document. <a href="index.html#cerere">Solicitare</a>.</td></tr>';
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
  const v=e.target.closest('[data-val]'); if(v){sel=v.dataset.val;S.setStatus(sel,'review','Validare cerută');panel();return;}
  const d=e.target.closest('[data-dl]'); if(d){download(d.dataset.dl);return;}
  const pr=e.target.closest('[data-print]'); if(pr){sel=pr.dataset.print;render();window.print();return;}
  const r=e.target.closest('[data-retry]'); if(r){r.disabled=true;r.textContent='Se reîncearcă…';S.refresh().catch(()=>{render();});return;}
  const n=e.target.closest('.rail nav a, .tabs-m a'); if(n&&n.hash){document.querySelectorAll(`.rail nav a, .tabs-m a`).forEach(a=>a.classList.toggle('on',a.hash===n.hash));}
});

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
const showWho=me=>{const ml=$('#meLine');if(ml){ml.hidden=!me;ml.innerHTML=me?`În cont: ${esc(me.email)} · <button type="button" class="linkbtn" data-logout>Ieșire</button>`:'';}if(!who)return;who.innerHTML=me?`${esc(me.email)}<br><button type="button" class="linkbtn" data-logout>Ieșire</button>`:`Fără cont<br><a href="#intra">Intră în cont</a>`;};
function stepMail(err){
  body.innerHTML=`<form class="auth-f" id="authMail" novalidate>
    <p class="auth-p">Cod de 6 cifre pe e-mail.</p>
    <div class="field"><label for="aMail">Adresa de e-mail</label><input id="aMail" type="email" autocomplete="email" inputmode="email" required maxlength="160" value="${esc(mail)}"${err?' aria-invalid="true" aria-describedby="aErr"':''}></div>
    ${err?`<p class="err" id="aErr" role="alert">${esc(err)}</p>`:''}
    <button class="btn" type="submit">Trimite codul</button>
    </form>`;
  $('#authMail').addEventListener('submit',e=>{e.preventDefault();const v=$('#aMail').value.trim();
    if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)){stepMail('Scrieți o adresă de e-mail corectă.');$('#aMail').focus();return;}
    mail=v;const b=e.target.querySelector('button');b.disabled=true;b.textContent='Se trimite…';
    S.authStart(v).then(()=>{stepCode();$('#aCode').focus();}).catch(x=>{stepMail(x.status===429?x.message:x.status===0?'Serverul nu răspunde. Încercați din nou.':'Codul nu a plecat. Încercați din nou.');$('#aMail').focus();});});
}
function stepCode(err){
  body.innerHTML=`<form class="auth-f" id="authCode" novalidate>
    <p class="auth-p">Cod trimis la <b>${esc(mail)}</b>.</p>
    <div class="field"><label for="aCode">Codul din e-mail</label><input id="aCode" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" required${err?' aria-invalid="true" aria-describedby="aErr"':''}></div>
    ${err?`<p class="err" id="aErr" role="alert">${esc(err)}</p>`:''}
    <button class="btn" type="submit">Intră în cont</button>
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
  if(who) who.innerHTML='Fără cont';
});
})();
