const {chromium}=require('playwright-core');(async()=>{const b=await chromium.launch({channel:'chrome'});const p=await b.newPage({viewport:{width:1440,height:900}});
await p.goto('http://127.0.0.1:8421/index.html');await p.waitForTimeout(1500);
await p.screenshot({path:'../sp_full.png'});
await p.screenshot({path:'../sp_zoom.png',clip:{x:560,y:0,width:320,height:900}});
await p.evaluate(()=>scrollTo(0,document.querySelector('#flare').getBoundingClientRect().top+scrollY-100));await p.waitForTimeout(500);
await p.screenshot({path:'../sp_flare.png'});await b.close();})();
