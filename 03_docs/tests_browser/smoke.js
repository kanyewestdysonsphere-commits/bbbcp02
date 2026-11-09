const {chromium}=require('playwright-core');
const base=process.argv[2]||'http://127.0.0.1:8430', out=process.argv[3]||'../rd';
(async()=>{const b=await chromium.launch({channel:'chrome'});
for(const [w,h] of [[1280,900],[390,844]]){
  const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,isMobile:w<500});
  for(const pg of (process.argv[4]||'index,preturi,termene,cont,admin').split(',')){
    const p=await c.newPage(); const errs=[];p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});p.on('pageerror',e=>errs.push(e.message));
    await p.goto(`${base}/${pg}.html`); await p.waitForTimeout(900);
    const sw=await p.evaluate(()=>document.documentElement.scrollWidth);
    await p.screenshot({path:`${out}/${pg}_${w}.png`,fullPage:true});
    console.log(pg,w,'sw',sw,errs.join(' | '));
    await p.close();}
  await c.close();}
await b.close();})();
