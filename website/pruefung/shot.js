const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const T={html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',webp:'image/webp',pdf:'application/pdf',txt:'text/plain'};
const srv=http.createServer((q,r)=>{const f=path.join(__dirname,'../web',decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':T[f.split('.').pop()]||'text/plain'});r.end(d)})}).listen(0);
(async()=>{const u=`http://localhost:${srv.address().port}/`,b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
const [,,w='1440',theme='dark',...ziele]=process.argv;const p=await b.newPage({viewport:{width:+w,height:+w<600?844:900},reducedMotion:process.env.BEWEGT?'no-preference':'reduce'});
p.on('console',m=>['error','warning'].includes(m.type())&&!m.text().includes('ReadPixels')&&console.log(m.type(),m.text().slice(0,300)));p.on('pageerror',e=>console.log('ERR',e.message));p.on('requestfailed',r=>console.log('fail',r.url()));
await p.addInitScript(t=>localStorage.setItem('odsv-theme',t),theme);
await p.goto(u);await p.waitForSelector('.hero .bereit',{timeout:60000}).catch(()=>console.log('kein 3D'));
for(const z of ziele){await p.evaluate(z=>{document.documentElement.style.scrollBehavior='auto';const [q,f]=z.split('@');const e=document.querySelector(q);const r=e.getBoundingClientRect();scrollTo(0,scrollY+r.top+(f?(r.height-innerHeight)*f:0))},z);await p.waitForTimeout(700);await p.evaluate(()=>{__seite.buehnen.forEach(b=>{Object.assign(b.ist,b.soll);b.neu=true});__seite.wecken()});await p.waitForTimeout(900);await p.screenshot({path:`/tmp/s_${w}_${theme}_${z.replace(/\W/g,'')}.png`})}
console.log('breite',await p.evaluate(()=>document.documentElement.scrollWidth),w);await b.close();srv.close()})();
