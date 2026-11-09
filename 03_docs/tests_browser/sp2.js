const {chromium}=require('playwright-core');(async()=>{const b=await chromium.launch({channel:'chrome'});const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2});
await p.goto('http://127.0.0.1:8421/index.html');await p.waitForTimeout(1200);await p.screenshot({path:'../sp_phone.png'});await b.close();})();
