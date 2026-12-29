// node anleitung.js BREITE THEME schritt… : Bilder der Bauschritte nach /tmp/a_BREITE_THEME_N.png, eigener Server unter /unterordner/ wie bei GitHub Pages
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const T={html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',webp:'image/webp',pdf:'application/pdf'};
const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);const f=path.join(__dirname,'../web',u.replace('/unterordner','').replace(/\/$/,'/index.html'));if(!u.startsWith('/unterordner/')){r.writeHead(404);return r.end()}fs.readFile(f,(e,d)=>{if(e){console.log('404',u);r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':T[f.split('.').pop()]||'application/octet-stream'});r.end(d)})}).listen(0);
(async()=>{const [,,w='1440',theme='dark',...n]=process.argv;const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:+w,height:+w<600?844:900},reducedMotion:'reduce'});p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>m.type()==='error'&&console.log(m.text()));
await p.addInitScript(t=>localStorage.setItem('odsv-theme',t),theme);const u=`http://localhost:${srv.address().port}/unterordner/`;
await p.goto(u+'anleitung.html');await p.waitForSelector('#bau3d.bereit',{timeout:40000});
for(const s of n){await p.evaluate(s=>{document.documentElement.style.scrollBehavior='auto';const e=document.querySelector(/^\d/.test(s)?'#schritt-'+s:s);const r=e.getBoundingClientRect();scrollTo(0,scrollY+r.top-(innerWidth<900&&/^\d/.test(s)?430:0))},s);await p.waitForTimeout(450);await p.screenshot({path:`/tmp/a_${w}_${theme}_${s.replace(/\W/g,'')}.png`})}
if(n[0]==='1'){await p.evaluate(()=>scrollTo(0,0));
// Alle Verweise und Downloads müssen erreichbar sein, auf beiden Seiten
for(const s of ['anleitung.html','index.html']){await p.goto(u+s);const l=await p.evaluate(async()=>{const a=[...document.querySelectorAll('a[href]')].filter(a=>a.origin===location.origin),x=[];for(const e of a){const h=new URL(e.href);if(h.pathname===location.pathname){if(h.hash&&!document.querySelector(h.hash))x.push(h.hash);continue}const r=await fetch(e.href,{method:'GET'});if(!r.ok)x.push(e.href)}return[a.length,x]});console.log(s,'Verweise',l[0],'kaputt',l[1])}
const wart=p.waitForEvent('download');await p.click('#paket');console.log('Download',(await wart).suggestedFilename(),await p.textContent('#meldung'));
const w2=p.waitForEvent('download');await p.click('[data-datei^=rueckwand] [data-dxf]');console.log('Download',(await w2).suggestedFilename())}
console.log('breite',await p.evaluate(()=>document.documentElement.scrollWidth),w);await b.close();srv.close()})();
