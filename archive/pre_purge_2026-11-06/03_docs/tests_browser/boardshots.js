const {chromium}=require('playwright-core');
const OUT='/Users/geluenicov/Desktop/legalconsult/board_redesign/';
const BEFORE='http://127.0.0.1:8431', AFTER='http://127.0.0.1:8421';
(async()=>{const b=await chromium.launch({channel:'chrome'});
const ctxs={d:{viewport:{width:1280,height:900}},m:{viewport:{width:390,height:844},isMobile:true,deviceScaleFactor:2}};
async function page(k){const c=await b.newContext(ctxs[k]);const p=await c.newPage();return [c,p];}
const jp=o=>Object.assign({type:'jpeg',quality:72},o);
for(const [tag,base] of [['before',BEFORE],['after',AFTER]]){
  for(const k of ['d','m']){
    const [c,p]=await page(k); await p.goto(base+'/index.html'); await p.waitForTimeout(1200);
    await p.screenshot(jp({path:OUT+`${tag}_home_${k}.jpg`}));
    await p.screenshot(jp({path:OUT+`${tag}_full_${k}.jpg`,fullPage:true}));
    // chat answer
    await p.goto(base+'/index.html#agent'); await p.waitForTimeout(600);
    const md=await p.$('#chatCtx button[data-v=MD]'); if(md) await md.click();
    const pp=await p.$('#chatCtx button[data-v=persoana]'); if(pp) await pp.click();
    await p.fill('#q','Am dat un apartament în chirie. Trebuie să depun CET18?'); await p.press('#q','Enter');
    if(tag==='before'){await p.waitForTimeout(1000);await p.locator('#quick button').first().click().catch(()=>{});}
    await p.waitForSelector('.msg.ai .src',{timeout:20000}).catch(()=>{}); await p.waitForTimeout(500);
    await p.locator('.chat-win').screenshot(jp({path:OUT+`${tag}_chat_${k}.jpg`}));
    await c.close();
  }
}
for(const k of ['d','m']) for(const pg of ['preturi','termene','cont']){
  const [c,p]=await page(k); await p.goto(AFTER+'/'+pg+'.html'); await p.waitForTimeout(1200);
  await p.screenshot(jp({path:OUT+`after_${pg}_${k}.jpg`,fullPage:pg!=='cont'||k==='m'})); await c.close();}
{const [c,p]=await page('d'); await p.goto(AFTER+'/index.html'); await p.waitForTimeout(1000); await p.locator('#termene').screenshot(jp({path:OUT+'after_glass_d.jpg'})); await c.close();}
{const [c,p]=await page('m'); await p.goto(AFTER+'/index.html'); await p.waitForTimeout(1000); await p.locator('#termene').screenshot(jp({path:OUT+'after_glass_m.jpg'})); await c.close();}
await b.close(); console.log('ok');})();
