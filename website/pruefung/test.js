const {chromium}=require('playwright');const fs=require('fs');
fs.mkdirSync('/tmp/out',{recursive:true});
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:1280,height:900},reducedMotion:process.argv[2]==='bewegt'?'no-preference':'reduce'});
p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>m.type()==='error'&&console.log(m.text()));
await p.addInitScript(()=>{window.gesichert=[];window.claude={use:async n=>n==='downloads'?{save:async({filename,data})=>{const u=new Uint8Array(await new Blob([data]).arrayBuffer());gesichert.push([filename,Array.from(u)]);return{status:'saved'}}}:null}});
await p.goto('http://localhost:8124/');await p.waitForSelector('.gross',{state:'attached'});await p.waitForSelector('.hero .bereit',{timeout:40000});
if(process.argv[2]==='bewegt'){await p.waitForTimeout(500);await p.screenshot({path:'/tmp/t_auftakt.png'});await b.close();return}
await p.click('#paket');await p.waitForFunction(()=>gesichert.length===1);console.log(await p.textContent('#meldung'));
await p.click('[data-datei^=rueckwand] [data-svg]');await p.waitForFunction(()=>gesichert.length===2);
for(const [n,d] of await p.evaluate(()=>gesichert))fs.writeFileSync('/tmp/out/'+n,Buffer.from(d));
await p.evaluate(()=>{document.documentElement.style.scrollBehavior='auto';document.querySelector('.gross').scrollIntoView()});await p.waitForTimeout(600);
const r=await p.locator('.gross').boundingBox();
for(const [x,y] of [[.5,.5],[.44,.5],[.62,.27]]){await p.mouse.click(r.x+r.width*x,r.y+r.height*y);await p.waitForTimeout(150);console.log('Teil:',await p.locator('#teil').textContent())}
for(const [m,k] of [['offen','schraeg'],['zerlegt','schraeg'],['skelett','schraeg'],['zerlegt','hinten']]){await p.click(`[data-value=${m}]`);await p.click(`[data-value=${k}]`);await p.waitForTimeout(900);await p.screenshot({path:`/tmp/t_${m}_${k}.png`})}
await p.focus('.gross');await p.keyboard.press('ArrowLeft');await p.keyboard.press('+');await p.waitForTimeout(300);await b.close()})();
