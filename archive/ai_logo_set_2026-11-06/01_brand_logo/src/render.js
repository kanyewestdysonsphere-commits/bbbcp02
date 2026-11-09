const path=require('path'),fs=require('fs');
const {chromium}=require(process.env.PW+'/node_modules/playwright-core');
(async()=>{
  const jobs=JSON.parse(process.argv[2]);
  const b=await chromium.launch({channel:'chrome'});
  for(const j of jobs){
    let url=j.url, vw=j.w, vh=j.h;
    if(!url && j.src.endsWith('.svg')){
      const src=path.resolve(j.src), tmp=path.join(path.dirname(src),'_wrap_'+path.basename(src)+'.html');
      fs.writeFileSync(tmp,`<html><body style="margin:0;background:transparent"><img src="${path.basename(src)}" style="display:block;width:${j.w}px;height:${j.h}px"></body></html>`);
      url='file://'+tmp; vw=Math.max(j.w,400); vh=Math.max(j.h,400);
    }
    url=url||('file://'+path.resolve(j.src));
    const p=await b.newPage({viewport:{width:vw,height:vh},deviceScaleFactor:j.dpr||1,colorScheme:j.scheme||'light'});
    await p.goto(url,{waitUntil:'load'}); await p.waitForTimeout(j.wait||250);
    await p.screenshot({path:j.out,omitBackground:!!j.transparent||j.src?.endsWith('.svg'),fullPage:!!j.full,clip:j.full?undefined:{x:0,y:0,width:j.w,height:j.h}});
    await p.close();
  }
  await b.close();
  for(const f of fs.readdirSync('.').concat(fs.readdirSync('out').map(x=>'out/'+x))) if(f.includes('_wrap_')) fs.unlinkSync(f);
})();
