const {chromium}=require('playwright-core');
(async()=>{const b=await chromium.launch({channel:'chrome'});
for(const w of [1280,390]){const c=await b.newContext({viewport:{width:w,height:900}});const p=await c.newPage();const e=[];
p.on('console',m=>{if(m.type()==='error')e.push(m.text())});p.on('pageerror',x=>e.push(x.message));
await p.goto('file:///Users/geluenicov/Desktop/legalconsult/legalconsult_redesign_board.html');await p.waitForTimeout(1500);
console.log(w,'sw',await p.evaluate(()=>document.documentElement.scrollWidth),'broken imgs',await p.evaluate(()=>[...document.images].filter(i=>!i.naturalWidth).map(i=>i.src)),e);
if(w===1280){await p.locator('section').nth(5).screenshot({path:'../rd/board_glass.png'});}
await c.close();}
await b.close();})();
