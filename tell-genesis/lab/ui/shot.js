const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1366,height:860},deviceScaleFactor:2});
for(const k of [1,2,3,4,5]){await p.goto('file://'+process.cwd()+`/ui${k}.html`);await p.waitForLoadState('networkidle');await p.waitForTimeout(600);await p.screenshot({path:`ui${k}.png`})}
await b.close()})();
