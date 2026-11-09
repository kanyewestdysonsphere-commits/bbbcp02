const {chromium}=require('playwright-core');(async()=>{const b=await chromium.launch({channel:'chrome'});const p=await b.newPage({viewport:{width:390,height:844}});
for(const u of ['admin.html','cont.html']){await p.goto('http://127.0.0.1:8421/'+u);await p.waitForTimeout(600);
console.log(u,await p.evaluate(()=>{const r=document.querySelector('.rail');const s=getComputedStyle(r);return [r.getBoundingClientRect().height,s.height,s.minHeight,s.display,s.flexDirection,[...r.children].map(c=>c.tagName+':'+c.getBoundingClientRect().height+':'+getComputedStyle(c).display)]}));}
await b.close();})();
