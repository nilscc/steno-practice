// The hosted build over https: install, offline, and moving to a new deployment. Needs: npm i playwright, python3 build.py, openssl
import * as pw from 'playwright';import https from 'https';import fs from 'fs';import os from 'os';import {execFileSync} from 'child_process';
const D=new URL('../dist/',import.meta.url).pathname,T=fs.mkdtempSync(os.tmpdir()+'/steno-');let failed=0;
const ok=(n,v)=>{if(!v)failed++;console.log(v?'ok  ':'FAIL',n)},S=ms=>new Promise(r=>setTimeout(r,ms));
execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-keyout',T+'/k','-out',T+'/c','-days','2','-subj','/CN=localhost','-addext','subjectAltName=DNS:localhost'],{stdio:'ignore'});
const V=JSON.parse(fs.readFileSync(D+'version.json')).version;let ver=V,page=V;
const type={html:'text/html',js:'text/javascript',json:'application/json',png:'image/png',webmanifest:'application/manifest+json'};
const srv=https.createServer({key:fs.readFileSync(T+'/k'),cert:fs.readFileSync(T+'/c')},(q,r)=>{
  let f=q.url.split('?')[0].replace('/app/','')||'index.html';if(!fs.existsSync(D+f)){r.statusCode=404;return r.end()}
  let b=fs.readFileSync(D+f);if(f==='index.html')b=String(b).replaceAll(V,page);if(f==='version.json')b=JSON.stringify({version:ver});
  r.setHeader('content-type',type[f.split('.').pop()]);r.setHeader('cache-control','max-age=600');r.end(b)});
await new Promise(r=>srv.listen(8444,r));
const key=execFileSync('sh',['-c',`openssl x509 -in ${T}/c -pubkey -noout | openssl pkey -pubin -outform der | openssl dgst -sha256 -binary | base64`]).toString().trim();
const c=await pw.chromium.launchPersistentContext(T+'/p',{args:['--no-proxy-server','--ignore-certificate-errors-spki-list='+key]});
const p=c.pages()[0];const errs=[];p.on('pageerror',e=>errs.push(String(e)));await p.clock.install();
await p.goto('https://localhost:8444/app/');await p.evaluate(()=>navigator.serviceWorker.ready);await S(500);
const cdp=await c.newCDPSession(p);const m=await cdp.send('Page.getAppManifest');ok('manifest is valid',m.url.endsWith('manifest.webmanifest')&&!m.errors.length);
const inst=await cdp.send('Page.getInstallabilityErrors');ok('installable '+JSON.stringify(inst.installabilityErrors),!inst.installabilityErrors.filter(e=>e.errorId!=='in-incognito').length);
const running=()=>p.evaluate(()=>document.documentElement.innerHTML.match(/VERSION='(\w*)'/)[1]);
await p.evaluate(()=>{localStorage.setItem('probe','kept')});await p.check('[data-c="lw-ch5"]');
await p.click('[data-l=lw5-5-cvc]');ver='aaaaaaaaaaaa'; // version.json is ahead of the page
await p.clock.fastForward(80000);await S(500);ok('no reload during a round',await running()===V&&await p.isVisible('#run'));
await p.click('#close');ok('update offered',await p.isVisible('#upd'));
await p.clock.fastForward(40000);await S(500);ok('waits until the new page is there',await running()===V);
page=ver;await p.clock.fastForward(40000);await S(1500);
ok('moves to the new version',await running()==='aaaaaaaaaaaa');ok('progress kept',await p.isChecked('[data-c="lw-ch5"]'));
await p.clock.fastForward(200000);await S(400);ok('settled',!(await p.isVisible('#upd')));
srv.closeAllConnections();await new Promise(r=>{srv.close(r);srv.closeAllConnections()});
await p.reload();ok('works offline, newest version',await running()==='aaaaaaaaaaaa'&&await p.isVisible('#lessons .card'));
ok('no page errors',!errs.length);if(errs.length)console.log(errs);
await c.close();fs.rmSync(T,{recursive:true});process.exit(failed?1:0);
