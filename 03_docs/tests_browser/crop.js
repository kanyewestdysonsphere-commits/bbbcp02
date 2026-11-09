const {chromium}=require('playwright-core');
(async()=>{const b=await chromium.launch({channel:'chrome'});const [url,sel,out,w]=process.argv.slice(2);
const c=await b.newContext({viewport:{width:+w||1280,height:900},isMobile:(+w||1280)<500,deviceScaleFactor:(+w||1280)<500?2:1});const p=await c.newPage();
await p.goto(url);await p.waitForTimeout(900);await p.locator(sel).first().screenshot({path:out});await b.close();})();
