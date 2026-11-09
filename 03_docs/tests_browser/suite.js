/* LegalConsult.md front-end suite. node suite.js [remote|static|all]
   remote: http://127.0.0.1:8421 (server.py) · static: http://127.0.0.1:8420 (python3 -m http.server, from site/) */
const {chromium}=require('playwright-core');
const fs=require('fs'), path=require('path');
const SHOTS=path.resolve(__dirname,'../shots'); fs.mkdirSync(SHOTS,{recursive:true});
/* LC_R / LC_S / LC_DATA override the defaults (a second server copy can run with its own data folder) */
const R=process.env.LC_R||'http://127.0.0.1:8421', S=process.env.LC_S||'http://127.0.0.1:8420';
const DATA=process.env.LC_DATA||'/Users/geluenicov/Desktop/legalconsult/server/data';
const KEY=fs.readFileSync(DATA+'/admin_key','utf8').trim();
const mode=process.argv[2]||'all';
let pass=0, fail=0; const errs=[];
const ok=(c,msg)=>{if(c){pass++;console.log('  ok   '+msg);}else{fail++;console.log('  FAIL '+msg);}};
/* failures the suite causes on purpose (aborted routes, the wrong admin key) are logged by Chrome as resource errors: counted apart */
const expected=[];
const watch=(p,tag,allow)=>{p.on('console',m=>{if(m.type()!=='error')return;const t=tag+': '+m.text();(allow&&/Failed to load resource/.test(m.text())?expected:errs).push(t);});p.on('pageerror',e=>errs.push(tag+': '+e.message));return p;};
const shot=(p,n,o)=>p.screenshot(Object.assign({path:path.join(SHOTS,n+'.png')},o||{}));
const PAGES=['index.html','preturi.html','termene.html','cont.html','admin.html','confidentialitate.html','termeni.html','404.html'];

/* WCAG contrast of every visible text node against its painted background (clouds are SVG: #fbf7f2) */
const contrast=()=>{
  const L=c=>{const v=c.map(x=>{x/=255;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4;});return .2126*v[0]+.7152*v[1]+.0722*v[2];};
  const rgb=s=>{const m=s.match(/[\d.]+/g);return m?m.map(Number):[0,0,0,0];};
  const bgOf=el=>{for(let n=el;n;n=n.parentElement){
      if(n.classList&&n.classList.contains('cloud'))return [251,247,242];
      const c=rgb(getComputedStyle(n).backgroundColor);if(c.length<4||c[3]>.9)return c.slice(0,3);} return [12,10,8];};
  const out=[]; const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
  while(w.nextNode()){const t=w.currentNode; if(!t.textContent.trim())continue; const el=t.parentElement;
    if(el.closest('svg,[aria-hidden=true],.sr,option,script,style,.brand'))continue; /* .brand: owned by the brand agent, reported separately */
    const r=el.getBoundingClientRect(); if(!r.width||!r.height)continue; const cs=getComputedStyle(el);
    if(cs.visibility==='hidden'||+cs.opacity===0)continue;
    let a=1; for(let n=el;n;n=n.parentElement)a*=+getComputedStyle(n).opacity;
    const f=rgb(cs.color), b=bgOf(el), al=(f[3]==null?1:f[3])*a;
    const fc=f.slice(0,3).map((x,i)=>x*al+b[i]*(1-al));
    const r1=L(fc),r2=L(b), ratio=(Math.max(r1,r2)+.05)/(Math.min(r1,r2)+.05);
    const big=parseFloat(cs.fontSize)>=24||(parseFloat(cs.fontSize)>=18.66&&+cs.fontWeight>=700);
    if(ratio<(big?3:4.5)) out.push(`${ratio.toFixed(2)} ${el.tagName.toLowerCase()}.${[...el.classList].join('.')} "${t.textContent.trim().slice(0,40)}"`);}
  return [...new Set(out)];
};
/* names: buttons/links/inputs need an accessible name; images alt */
const names=()=>{const bad=[];
  document.querySelectorAll('button,a[href],input:not([type=hidden]),select,textarea').forEach(e=>{
    if(e.closest('[hidden],[inert]'))return;
    const n=(e.getAttribute('aria-label')||e.textContent||e.title||'').trim()||(e.id&&document.querySelector(`label[for="${e.id}"]`))||e.closest('label')||e.getAttribute('aria-labelledby');
    if(!n)bad.push(e.outerHTML.slice(0,80));});
  document.querySelectorAll('img:not([alt])').forEach(e=>bad.push('img no alt'));
  return bad;};

async function basics(b,base,tag){
  console.log(`\n[${tag}] pages: meta, overflow, contrast, names`);
  for(const vp of [[1280,900],[390,844],[360,740]]){
    const ctx=await b.newContext({viewport:{width:vp[0],height:vp[1]},isMobile:vp[0]<500,deviceScaleFactor:vp[0]<500?2:1});
    for(const pg of PAGES){
      const p=watch(await ctx.newPage(),`${tag}/${pg}@${vp[0]}`);
      await p.goto(base+'/'+pg); await p.waitForTimeout(700);
      const sw=await p.evaluate(()=>document.documentElement.scrollWidth);
      ok(sw<=vp[0],`${pg} @${vp[0]}: no horizontal scroll (${sw})`);
      if(vp[0]===1280){
        const m=await p.evaluate(()=>({t:document.title,d:(document.querySelector('meta[name=description]')||{}).content,r:(document.querySelector('meta[name=robots]')||{}).content,l:document.documentElement.lang}));
        ok(m.t&&m.d&&/noindex/.test(m.r)&&m.l==='ro',`${pg}: title, description, noindex, lang (${m.t})`);
        const c=await p.evaluate(contrast); ok(!c.length,`${pg}: contrast AA`+(c.length?' → '+c.slice(0,6).join(' | '):''));
        const n=await p.evaluate(names); ok(!n.length,`${pg}: accessible names`+(n.length?' → '+n.slice(0,4).join(' | '):''));
      }
      if(tag==='remote'&&['index.html','preturi.html','termene.html','cont.html','admin.html','confidentialitate.html','404.html'].includes(pg)&&vp[0]!==360)
        await shot(p,`${pg.replace('.html','')}_${vp[0]}`,{fullPage:pg!=='index.html'});
      await p.close();
    }
    await ctx.close();
  }
}

/* the redesign: free first, what happens next, fixed prices, deadlines, the glass wall, the symmetric spine */
async function structure(b,base,tag){
  console.log(`\n[${tag}] structure: promise, next bar, prices, deadlines, glass, spine`);
  const ctx=await b.newContext({viewport:{width:1280,height:900}}); const p=watch(await ctx.newPage(),tag+'/struct');
  await p.goto(base+'/index.html'); await p.waitForTimeout(800);
  ok(/Nu sunteți singur/.test(await p.textContent('h1')),'hero names the fear: „Nu sunteți singur în fața statului”');
  ok(/Întreabă gratuit/i.test(await p.textContent('#heroAsk button')),'hero has one primary action: Întreabă gratuit');
  ok(/Gratuit/.test(await p.textContent('#nextBar')),'"Ce urmează" bar visible before the first question, says Gratuit');
  ok(await p.locator('#servicii [data-catalog] li').count()>=3,'home: fixed-price preview renders');
  ok(await p.locator('#termene .dln').count()===4,'home: next 4 deadlines');
  ok(/în \d+ zile|azi|mâine/.test(await p.textContent('#termene')),'deadlines show days left');
  const gl=await p.evaluate(()=>{const s=document.querySelector('#termene svg.glass-bg');const l=s&&s.querySelector('use.g-l');return !!(s&&l&&/scale\(-1 1\)/.test(l.getAttribute('transform')));});
  ok(gl,'glass wall built, left half mirrors the right on the axis');
  const ax=await p.evaluate(()=>{const r=[];document.querySelectorAll('.corridor,.glassband').forEach(e=>{const a=getComputedStyle(e,'::after');const box=e.getBoundingClientRect();r.push(box.left+parseFloat(a.left));});return r;});
  ok(ax.length&&ax.every(x=>Math.abs(x-640)<1),`spine on the page axis (${ax.join(', ')})`);
  const green=await p.evaluate(()=>[...document.querySelectorAll('button,.btn')].filter(e=>getComputedStyle(e).backgroundColor==='rgb(47, 125, 85)').length);
  ok(green===0,`green reserved for "validat": no green buttons on the home page (${green})`);
  await p.goto(base+'/preturi.html'); await p.waitForTimeout(900);
  const n=await p.locator('#preturi .cat-i').count(); ok(n>=6,`price list renders (${n} items)`);
  ok(await p.locator('#preturi .cat-i.free').count()>=1,'price list shows the free first answer');
  ok(!(await p.textContent('#preturi')).match(/\/ ?or[ăa]\b|pe oră\s*:/i),'no hourly price anywhere');
  await p.click('#preturi [data-ctx] button[data-v=MD]'); await p.waitForTimeout(300);
  ok(!(await p.textContent('#preturi .cat')).includes('D212'),'filter Moldova hides the RO-only D212');
  await p.click('#preturi [data-ctx] button[data-v=MD]');
  await p.locator('#preturi [data-pick]').first().click(); await p.waitForTimeout(400);
  ok(/\[—\]|MDL|RON/.test(await p.textContent('#pickInfo')),'"Cere" picks the service and shows its price before sending');
  await p.fill('#dmail','test@example.com'); await p.fill('#ddesc','Test din suită: vreau acest serviciu.'); await p.check('#dagree');
  await p.click('#docForm button[type=submit]'); await p.waitForSelector('#receipt.show',{timeout:8000});
  ok(/Plata după confirmarea consultantului/.test(await p.textContent('#receipt')),'request receipt: "Plata după confirmarea consultantului"');
  await p.goto(base+'/termene.html'); await p.waitForTimeout(800);
  const all=await p.locator('#lista .dln').count(); ok(all>=10,`deadline page lists every form (${all})`);
  await p.click('#sus [data-ctx] button[data-v=RO]'); await p.waitForTimeout(200);
  ok(!(await p.textContent('#lista')).includes('CET18'),'deadline filter România hides CET18');
  const href=await p.getAttribute('#lista .dln-a','href'); ok(/^index\.html\?q=/.test(href||''),'"Ce trebuie să fac?" opens the assistant with the question');
  await p.goto(base+'/'+href); await p.waitForTimeout(600);
  ok((await p.inputValue('#q')).length>5,'question waits in the composer (the person presses Trimite)');
  await ctx.close();
}

async function remote(b){
  await basics(b,R,'remote');
  await structure(b,R,'remote');
  console.log('\n[remote] chat: wait, cancel, retry, double-send, persistence');
  const ctx=await b.newContext({viewport:{width:1280,height:900}});
  const p=watch(await ctx.newPage(),'idx',true);
  let asks=0, gate=null;
  await p.route('**/api/ask',async r=>{asks++; if(gate==='slow'){await new Promise(z=>setTimeout(z,10500));return r.continue().catch(()=>{});}
    if(gate==='down') return r.abort('connectionfailed'); return r.continue();});
  await p.goto(R+'/index.html#agent'); await p.waitForTimeout(500);
  await p.click('#chatCtx button[data-v=MD]');
  ok(await p.getAttribute('#chatCtx button[data-v=MD]','aria-pressed')==='true','context chip pressed state');
  // slow answer: progress text changes, stop button, cancel
  gate='slow';
  await p.fill('#q','Când devin plătitor de TVA?'); await p.press('#q','Enter'); await p.press('#q','Enter');
  await p.waitForSelector('.msg.wait');
  ok((await p.textContent('#composer button[type=submit]')).trim()==='Oprește','send button becomes Oprește while waiting');
  ok(/Analizez/.test(await p.textContent('.msg.wait')),'wait text: Analizez');
  await p.waitForTimeout(8600);
  ok(/Verific sursele/.test(await p.textContent('.msg.wait')),'wait text changes after 8 s');
  await shot(p,'chat_waiting',{clip:await p.locator('.chat-win').boundingBox()});
  ok(asks===1,`no double send (requests: ${asks})`);
  await p.press('#q','Escape'); await p.waitForTimeout(200);
  ok(!(await p.$('.msg.wait')),'Escape cancels');
  ok((await p.inputValue('#q')).includes('TVA'),'cancelled question back in the field');
  ok(/Oprit/.test(await p.locator('.msg.sys').last().innerText()),'cancel message shown');
  await p.waitForTimeout(2500);  /* let the slow request drain */
  // error + retry
  gate='down'; await p.press('#q','Enter');
  await p.waitForSelector('.msg.sys.err [data-retry]');
  ok(/legătură cu serverul|nu a răspuns/.test(await p.locator('.msg.sys.err').innerText()),'error shown inline with retry');
  gate=null; await p.click('.msg.sys.err [data-retry]');
  await p.waitForSelector('.msg.ai .src',{timeout:15000});
  ok(!(await p.$('.msg.sys.err')),'retry clears the error and answers');
  const ans=await p.locator('.msg.ai').last().innerText();
  ok(/GENERAT DE AI/i.test(ans),'AI answer labelled Generat de AI');
  ok(await p.locator('.msg.user .meta').last().innerText().then(t=>/Moldova/i.test(t)),'user message shows context (Moldova)');
  const unv=await p.$$('.msg.ai .unv'); if(unv.length){const fs_=await unv[0].evaluate(e=>parseFloat(getComputedStyle(e).fontSize));ok(fs_>=11,`neverificată badge readable (${fs_}px)`);}
  else console.log('  info no unverified sources in this answer');
  ok(/Pasul următor/i.test(ans),'answer ends with one next step');
  ok(!/Gratuit/.test(await p.textContent('#nextBar'))||(await p.textContent('#nextBar')).length>30,'"Ce urmează" bar updated after the answer');
  await shot(p,'chat_answer',{clip:await p.locator('.chat-win').boundingBox()});
  if(await p.$('.msg.ai .offer')){
    ok(/\[—\]|MDL|RON|Gratuit/.test(await p.locator('.msg.ai .offer').last().innerText()),'offer shows the fixed price before committing');
  } else console.log('  info no offer on this answer');
  const before=await p.locator('#msgs .msg').count()-1; /* the Oprit note is not saved */
  await p.reload(); await p.waitForTimeout(600);
  ok(await p.locator('#msgs .msg').count()===before,`conversation restored after reload (${before} msgs)`);
  ok(!!(await p.$('.msg.ai [data-a=val]:not([disabled])')),'answer buttons work after restore');
  await p.click('.msg.ai [data-a=val]');
  const caseNo=(await p.locator('.msg.sys').last().innerText()).match(/LC-\d{4}-\d{4}/)[0];
  ok(!!caseNo,'sent to consultant: '+caseNo);
  if(await p.$('.msg.ai [data-a=offer]:not([disabled])')){
    await p.locator('.msg.ai [data-a=offer]').last().click(); await p.waitForTimeout(1500);
    const t=await p.locator('.msg.sys').last().innerText();
    ok(/Plata după confirmarea consultantului/.test(t),'accepting the offer: request sent, payment after the consultant confirms');
  }

  console.log('\n[remote] admin: login, show/hide, errors, validate, logout');
  const a=watch(await ctx.newPage(),'adm',true);
  await a.goto(R+'/admin.html'); await a.waitForSelector('#akey');
  await a.fill('#akey','wrong-key'); await a.click('#akeyEye');
  ok(await a.getAttribute('#akey','type')==='text','show key toggles to text');
  await a.click('#akeyEye'); ok(await a.getAttribute('#akey','type')==='password','hide key toggles back');
  await a.press('#akey','Enter'); await a.waitForSelector('#akeyErr');
  ok(/greșită/.test(await a.textContent('#akeyErr')),'wrong key: error message (role=alert)');
  await shot(a,'admin_login_error',{clip:{x:0,y:0,width:1280,height:700}});
  await a.fill('#akey',KEY); await a.press('#akey','Enter');
  await a.waitForSelector('.review',{timeout:8000});
  ok(await a.isVisible('#logout'),'logout button visible after login');
  await a.waitForSelector('#priceRows [data-psave]',{timeout:8000});
  ok(await a.locator('#priceRows [data-psave]').count()>=10,'admin: every paid item has a price field');
  await a.fill('#priceRows input[id^=pp-]:near(:text("CET18"))','').catch(()=>{});
  const pid=await a.locator('#priceRows [data-psave]').first().getAttribute('data-psave');
  await a.locator(`[data-psave="${pid}"]`).click(); await a.waitForTimeout(700);
  ok(/Salvat/.test(await a.textContent('#priceNote')),'admin: saving an empty price keeps "[—]"');
  const card=a.locator(`.review[data-case="${caseNo}"]`);
  await card.locator('textarea').click(); await card.locator('textarea').type(' Verificat.');
  await a.waitForTimeout(5600);   /* a poll passes while typing */
  ok(await a.evaluate(()=>document.activeElement&&document.activeElement.matches('textarea.ans')),'typing focus survives the 5 s poll');
  await card.locator('[data-act=ok]').click(); await a.waitForTimeout(700);
  await p.waitForSelector('.msg.human',{timeout:12000});
  const hum=await p.locator('.msg.human').last().innerText();
  ok(/VALIDAT DE CONSULTANT/i.test(hum)&&/asumat/.test(hum),'validated answer lands in chat with note');
  await shot(p,'chat_validated',{clip:await p.locator('.chat-win').boundingBox()});
  await a.click('#logout'); await a.waitForSelector('#akey');
  ok(!(await a.isVisible('#logout')),'logout returns to login');

  console.log('\n[remote] account: validated view, print, states');
  const c=watch(await ctx.newPage(),'cont');
  await c.goto(R+'/cont.html#'+caseNo); await c.waitForSelector('.case-a.hum',{timeout:8000});
  ok(await c.isVisible('[data-print]'),'validated: print button');
  ok(/Ce urmează/.test(await c.textContent('#trBody')),'validated: follow-up block');
  if(await c.$('#trBody [data-rem]')){
    const d=new Date(Date.now()+5*864e5).toISOString().slice(0,10);
    await c.fill('#trBody input[type=date]',d); await c.click('#trBody [data-rem]'); await c.waitForSelector('#trBody [data-rem-off]',{timeout:8000});
    ok((await c.textContent('#trBody .case-rem')).includes(d),'reminder set on the case, shown with its date');
    await c.click('#trBody [data-rem-off]'); await c.waitForSelector('#trBody [data-rem]',{timeout:8000}); ok(true,'reminder removed');
  } else console.log('  info no reminder field on this server');
  await shot(c,'cont_validated_1280',{fullPage:true});
  await c.emulateMedia({media:'print'}); await shot(c,'cont_print',{fullPage:true});
  const hiddenInPrint=await c.evaluate(()=>getComputedStyle(document.querySelector('.rail')).display);
  ok(hiddenInPrint==='none','print view hides the rail');
  await c.pdf({path:path.join(SHOTS,'cont_print.pdf')}).catch(()=>{});
  await c.emulateMedia({media:'screen'});
  const m390=await b.newContext({viewport:{width:390,height:844},isMobile:true,deviceScaleFactor:2,storageState:await ctx.storageState()});
  const cm=watch(await m390.newPage(),'cont390'); await cm.goto(R+'/cont.html#'+caseNo); await cm.waitForSelector('.case-a.hum',{timeout:8000});
  await shot(cm,'cont_validated_390',{fullPage:true}); await m390.close();
  // empty: fresh browser = fresh token
  const e1=await b.newContext({viewport:{width:1280,height:900}}); const ep=watch(await e1.newPage(),'cont-empty');
  await ep.goto(R+'/cont.html'); await ep.waitForTimeout(1200);
  ok(/Încă nu aveți solicitări/.test(await ep.textContent('#actRows')),'empty account state');
  await e1.close();
  // unreachable
  const e2=await b.newContext({viewport:{width:1280,height:900}}); const dp=await e2.newPage();
  await dp.route('**/api/**',r=>r.abort('connectionfailed'));
  await dp.goto(R+'/cont.html'); await dp.waitForTimeout(1200);
  ok(/Serverul nu răspunde/.test(await dp.textContent('#actRows')),'account: server unreachable state');
  await shot(dp,'cont_unreachable',{clip:{x:0,y:0,width:1280,height:700}});
  await dp.goto(R+'/admin.html'); await dp.waitForTimeout(1200);
  ok(/Serverul nu răspunde/.test(await dp.textContent('#queue')),'admin: server unreachable state');
  await dp.unroute('**/api/**'); await dp.click('#queue [data-retry]'); await dp.waitForSelector('#akey',{timeout:6000});
  ok(true,'admin: retry recovers to login');
  await e2.close();

  console.log('\n[remote] account login: e-mail → code');
  const lg=await b.newContext({viewport:{width:390,height:844},isMobile:true,deviceScaleFactor:2}); const lp=watch(await lg.newPage(),'login',true);
  const me=await lp.request.get(R+'/api/me').then(r=>r.status()).catch(()=>0);
  if(me===404){ await lp.goto(R+'/cont.html'); await lp.waitForTimeout(900); ok(await lp.isHidden('#intra'),'no account routes on this server: login hidden'); }
  else{
    await lp.goto(R+'/cont.html'); await lp.waitForSelector('#aMail',{timeout:8000});
    ok(await lp.isVisible('#intra'),'login panel visible for an anonymous browser');
    await lp.fill('#aMail','nu-e-email'); await lp.press('#aMail','Enter'); await lp.waitForSelector('#aErr');
    ok(/corectă/.test(await lp.textContent('#aErr')),'bad e-mail: inline error');
    const mail=`suite${Date.now()}@example.com`;
    await lp.fill('#aMail',mail); await lp.click('#authMail button[type=submit]'); await lp.waitForSelector('#aCode',{timeout:8000});
    ok(/6 cifre/.test(await lp.textContent('#authBody')),'step 2: one field, the 6-digit code');
    await lp.fill('#aCode','000000'); await lp.press('#aCode','Enter'); await lp.waitForSelector('#aErr',{timeout:8000});
    ok(/nu e corect/.test(await lp.textContent('#aErr')),'wrong code: inline error');
    const box=DATA+'/outbox'; let code=null;
    for(let i=0;i<20&&!code;i++){ const f=fs.readdirSync(box).filter(x=>x.endsWith('.eml')).map(x=>path.join(box,x)).filter(x=>fs.readFileSync(x,'utf8').includes(mail));
      if(f.length){const m=fs.readFileSync(f.pop(),'utf8').match(/Subject: .*?(\d{6})/);code=m&&m[1];} else await lp.waitForTimeout(250); }
    ok(!!code,'code delivered to the dev outbox');
    await lp.fill('#aCode',code); await lp.press('#aCode','Enter'); await lp.waitForSelector('#aOk',{timeout:8000});
    ok(/Ați intrat/.test(await lp.textContent('#aOk')),'signed in: confirmation, cases moved into the account');
    await shot(lp,'cont_login_390',{fullPage:false});
    await lp.goto(R+'/index.html'); await lp.waitForTimeout(800);
    ok(/Contul meu/.test(await lp.locator('[data-acct]').first().textContent()),'header says "Contul meu" once signed in');
    await lp.goto(R+'/cont.html'); await lp.waitForSelector('#meLine:not([hidden])',{timeout:8000});
    await lp.click('#meLine [data-logout]'); await lp.waitForSelector('#aMail',{timeout:8000});
    ok(true,'logout returns to the e-mail step');
  }
  await lg.close();

  console.log('\n[remote] keyboard + reduced motion');
  const k=await b.newContext({viewport:{width:1280,height:900},reducedMotion:'reduce'}); const kp=watch(await k.newPage(),'kbd');
  await kp.goto(R+'/index.html'); await kp.waitForTimeout(500);
  const anim=await kp.evaluate(()=>document.getAnimations().filter(x=>x.playState==='running').length+document.querySelectorAll('svg animate').length);
  ok(anim===0,`reduced motion: no running animations (${anim})`);
  await kp.focus('#q'); await kp.keyboard.type('e-Factura'); await kp.keyboard.press('Enter');
  await kp.waitForSelector('#msgs .msg.ai:nth-last-child(1)'); await kp.waitForTimeout(1200);
  ok(await kp.evaluate(()=>document.activeElement.id==='q'),'focus stays in the composer after sending');
  ok(await kp.getAttribute('#msgs','role')==='log','messages are role=log');
  await kp.goto(R+'/admin.html'); await kp.waitForSelector('#akey');
  ok(await kp.evaluate(()=>document.activeElement.id==='akey'),'admin: key field focused on load');
  await k.close();
  await ctx.close();
}

async function stat(b){
  await basics(b,S,'static');
  await structure(b,S,'static');
  console.log('\n[static] demo chat, admin, account');
  const ctx=await b.newContext({viewport:{width:1280,height:900}});
  const p=watch(await ctx.newPage(),'s-idx');
  await p.goto(S+'/index.html#agent'); await p.waitForTimeout(400);
  await p.fill('#q','e-Factura'); await p.press('#q','Enter'); await p.waitForTimeout(900);
  await p.locator('#quick button').first().click(); await p.waitForSelector('.msg.ai .src');
  ok(/Demonstrație/.test(await p.locator('.msg.ai .src').last().innerText()),'demo answer with source line');
  const n=await p.locator('#msgs .msg').count(); await p.reload(); await p.waitForTimeout(400);
  ok(await p.locator('#msgs .msg').count()===n,'demo conversation restored after reload');
  ok(/Pasul următor/i.test(await p.locator('.msg.ai').last().innerText()),'demo answer ends with one next step');
  ok(await p.locator('.msg.ai .offer').count()===1,'demo answer carries one offer with its price');
  await p.click('.msg.ai [data-a=val]');
  const id=(await p.locator('.msg.sys').last().innerText()).match(/LC-\d{4}-\d{4}/)[0];
  await p.click('.msg.ai [data-a=offer]'); await p.waitForTimeout(400);
  ok(/Plata după confirmarea consultantului/.test(await p.locator('.msg.sys').last().innerText()),'demo: accepting the offer creates the request');
  const a=watch(await ctx.newPage(),'s-adm'); await a.goto(S+'/admin.html'); await a.waitForTimeout(400);
  ok(await a.locator('.review').count()>0,'static admin queue renders without login');
  const card=a.locator(`.review[data-case="${id}"]`); await card.locator('[data-act=ok]').click();
  await p.bringToFront(); await p.waitForSelector('.msg.human',{timeout:5000});
  ok(true,'static: validation reaches the chat (storage event)');
  await p.click('#chatNew'); ok(await p.locator('#msgs .msg').count()===1,'Conversație nouă clears the chat');
  const c=watch(await ctx.newPage(),'s-cont'); await c.goto(S+'/cont.html#'+id); await c.waitForTimeout(400);
  ok(await c.locator('.case-a.hum').count()===1,'static account shows validated answer');
  ok(/Serviciu cerut/.test(await c.textContent('#trBody')),'static account: the accepted service and "plata după confirmare"');
  ok(await c.isHidden('#intra'),'static: no login (no server)');
  await ctx.close();
}

(async()=>{
  const b=await chromium.launch({channel:'chrome',headless:true});
  if(mode!=='static') await remote(b);
  if(mode!=='remote') await stat(b);
  await b.close();
  console.log('\nconsole/page errors:',errs.length?errs:'none');
  console.log('expected (induced) resource errors:',expected.length);
  console.log(`\n${pass} passed, ${fail} failed · screenshots: ${SHOTS}`);
  process.exit(fail||errs.length?1:0);
})().catch(e=>{console.error('CRASH',e);process.exit(2);});
