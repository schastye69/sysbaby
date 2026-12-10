const {chromium}=require('playwright');(async()=>{const b=await chromium.launch({args:['--allow-file-access-from-files','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const [f,w,h,out]=process.argv.slice(2);const p=await b.newPage({viewport:{width:+w,height:+h}});p.on('console',m=>console.log('C',m.text()));p.on('pageerror',e=>console.log('E',e.message));
await p.goto('file://'+process.cwd()+'/'+f);await p.waitForFunction(()=>document.title==='done',null,{timeout:290000});await p.screenshot({path:out});await b.close()})();
