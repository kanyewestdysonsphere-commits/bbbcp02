const {chromium}=require('playwright-core');(async()=>{const b=await chromium.launch({channel:'chrome'});const c=await b.newContext({viewport:{width:1280,height:900},acceptDownloads:true});const p=await c.newPage();const e=[];p.on('console',m=>{if(m.type()==='error')e.push(m.text())});
await p.goto('http://127.0.0.1:8421/index.html');await p.locator('footer').screenshot({path:'../foot.png'});
await p.goto('http://127.0.0.1:8421/cont.html');await p.waitForTimeout(800);
const [d]=await Promise.all([p.waitForEvent('download'),p.click('#meExport')]);console.log('export:',d.suggestedFilename());
p.once('dialog',x=>x.accept());await p.click('#meErase');await p.waitForTimeout(600);console.log('note:',await p.textContent('#meNote'));
await p.goto('http://127.0.0.1:8421/nope');console.log('404 title:',await p.title());console.log('errors',e);await b.close();})();
