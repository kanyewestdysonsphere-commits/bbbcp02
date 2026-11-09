/* page 1 behaviour that the composition adds. lc.js and glass.js are untouched. */
(function(){
const $=s=>document.querySelector(s);
/* header: appears once the olive block has left, leaves the cloud pages alone unless scrolling up */
const top=$('#top'), ol=$('.olive'), pf=$('.platform');
if(top&&ol&&pf){let last=scrollY;
  const on=()=>{const y=scrollY,past=ol.getBoundingClientRect().bottom<0,cloud=pf.getBoundingClientRect().top<=68,up=y<last-2,down=y>last+2;
    if(!cloud) top.classList.toggle('show',past);
    else if(up) top.classList.add('show');
    else if(down&&!top.contains(document.activeElement)) top.classList.remove('show');
    last=y;};
  on();addEventListener('scroll',on,{passive:true});}
/* fields: the message sits under the field that needs it, words are the site's own */
const msg=(f,t)=>{const box=f.closest('.field')||f.parentNode;let m=box.querySelector('.ferr');
  if(t){if(!m){m=document.createElement('p');m.className='ferr';m.id=f.id+'Err';m.setAttribute('role','alert');box.appendChild(m);}
    m.textContent=t;f.setAttribute('aria-invalid','true');f.dataset.db=f.getAttribute('aria-describedby')||'';f.setAttribute('aria-describedby',m.id);}
  else if(m){m.remove();f.removeAttribute('aria-invalid');if(f.dataset.db)f.setAttribute('aria-describedby',f.dataset.db);else f.removeAttribute('aria-describedby');}};
const guard=(form,rules)=>{if(!form)return;const bad=()=>{let first=null;rules.forEach(([f,t])=>{const e=!f.value.trim();msg(f,e?t:'');if(e&&!first)first=f;});return first;};
  form.addEventListener('submit',e=>{const f=bad();if(f){e.preventDefault();e.stopImmediatePropagation();f.focus();}},true);
  rules.forEach(([f])=>{f.addEventListener('input',()=>{if(f.value.trim())msg(f,'');});
    if(f.tagName==='TEXTAREA'&&rules.length===1)f.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&!f.value.trim()){e.preventDefault();e.stopImmediatePropagation();bad();}},true);});};
const hq=$('#heroQ'),q=$('#q'),dd=$('#ddesc'),dm=$('#dmail');
if(hq)guard($('#heroAsk'),[[hq,'Scrieți întrebarea.']]);
if(q)guard($('#composer'),[[q,'Scrieți întrebarea.']]);
if(dd&&dm)guard($('#docForm'),[[dd,'Completați descrierea.'],[dm,'Completați telefonul sau e-mailul.']]);
})();
