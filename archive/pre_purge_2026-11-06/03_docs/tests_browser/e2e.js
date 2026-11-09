const {chromium}=require('playwright-core');
(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true});
const ctx=await b.newContext({viewport:{width:1280,height:900}});
const errs=[]; 
const p=await ctx.newPage(); p.on('console',m=>{if(m.type()==='error')errs.push('idx:'+m.text())}); p.on('pageerror',e=>errs.push('idx:'+e.message));
await p.goto('http://127.0.0.1:8421/index.html');
await p.click('#chatCtx button[data-v=MD]');
await p.fill('#q','Când devin plătitor de TVA?'); await p.press('#q','Enter');
await p.waitForSelector('.msg.ai .src',{timeout:15000});
console.log('CHAT1:',(await p.locator('.msg.ai').last().innerText()).slice(0,300));
await p.click('.msg.ai [data-a=val]'); const caseNo=(await p.locator('.msg.sys').last().innerText()).match(/LC-\d{4}-\d{4}/)[0];
await p.fill('#q','Am un control fiscal la firmă'); await p.press('#q','Enter');
await p.waitForTimeout(1500);
console.log('CHAT2:',(await p.locator('.msg').last().innerText()).slice(0,200));
await p.locator('#agent').screenshot({path:'../chat.png'});
// service form
const f=await ctx.newPage(); f.on('pageerror',e=>errs.push('pre:'+e.message)); await f.goto('http://127.0.0.1:8421/preturi.html?s=ro-efactura#cerere'); await f.waitForTimeout(800);
await f.fill('#dmail','test@example.com'); await f.fill('#ddesc','SRL nou în România, facturez firme'); await f.check('#dagree');
await f.click('#docForm button[type=submit]'); await f.waitForSelector('#receipt.show');
console.log('RECEIPT:',await f.textContent('#rno'),'·',await f.textContent('#pickInfo'));
await p.bringToFront();
// admin
const a=await ctx.newPage(); a.on('pageerror',e=>errs.push('adm:'+e.message));
await a.goto('http://127.0.0.1:8421/admin.html'); await a.waitForSelector('#akey');
await a.fill('#akey',require('fs').readFileSync('/Users/geluenicov/Desktop/legalconsult/server/data/admin_key','utf8').trim()); await a.press('#akey','Enter');
await a.waitForSelector('.review',{timeout:8000});
console.log('QUEUE:',await a.locator('.review').count(),'KB rows:',await a.locator('#kbStatic tr').count(),'auto rows:',await a.locator('#auto tr').count());
const first=a.locator(`.review[data-case="${caseNo}"]`);
await first.locator('textarea').fill('Validat: în Moldova, plafonul este 1.200.000 lei în 12 luni. Verificăm împreună cifra dvs.');
await first.locator('[data-act=ok]').click();
await a.waitForTimeout(800);
await a.screenshot({path:'../admin.png',fullPage:false});
// back to client: wait for poll
await p.bringToFront(); await p.waitForSelector('.msg.human',{timeout:12000});
console.log('HUMAN:',(await p.locator('.msg.human').last().innerText()).slice(0,160));
// cont page
const c=await ctx.newPage(); c.on('pageerror',e=>errs.push('cont:'+e.message)); await c.goto('http://127.0.0.1:8421/cont.html'); await c.waitForTimeout(1200);
console.log('CONT rows:',await c.locator('#actRows tr').count(),'hist:',await c.locator('#histRows tr').count());
// phone
const m=await b.newContext({viewport:{width:390,height:844},isMobile:true,deviceScaleFactor:2}); const mp=await m.newPage(); await mp.goto('http://127.0.0.1:8421/index.html#agent'); await mp.waitForTimeout(800);
console.log('PHONE overflow:',await mp.evaluate(()=>document.documentElement.scrollWidth));
await mp.locator('#agent').screenshot({path:'../phone_chat.png'});
console.log('ERRORS:',errs);
await b.close();})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
