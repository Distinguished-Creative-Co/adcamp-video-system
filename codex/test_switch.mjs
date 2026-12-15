// Real local pages in the bundled Chrome. Use an isolated sample engine after smoke.
import {spawn} from 'node:child_process';
import fs from 'node:fs';
import {once} from 'node:events';
import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
if(process.env.AVS_DISPOSABLE_TEST!=='1') throw Error('Disposable sample only');
const processes=[];
async function launch(cmd,args,re) {
  const child=spawn(cmd,args);
  processes.push(child);
  return new Promise((resolve,reject)=>{
    const check=data=>{const m=re.exec(String(data));if(m) resolve(m[0]);};
    child.stdout.on('data',check);child.stderr.on('data',check);
    child.on('exit',code=>reject(Error(cmd+' stopped '+code)));
    child.on('error',reject);
  });
}
const timer=setTimeout(()=>{for(const p of processes)p.kill();process.exit(1)},50000);
try{
 const ws=await launch(process.argv[2],['--remote-debugging-port=0','--no-first-run','about:blank'],/ws:\/\/127\.0\.0\.1:\d+\/[^\s]+/);
 const [target]=await (await fetch('http://'+new URL(ws).host+'/json/list')).json();
 const socket=new WebSocket(target.webSocketDebuggerUrl);
 await once(socket,'open');
 let serial=0;
 const send=async(method,params)=>{
    const id=++serial;
    socket.send(JSON.stringify({id,method,params}));
    for(;;){const [m]=await once(socket,'message');const j=JSON.parse(m.data);if(j.method==='Runtime.exceptionThrown')console.error(j.params.exceptionDetails.exception?.description);if(j.id===id)return j.result;}
 };
 const js=async expression=>{
    const x=await send('Runtime.evaluate',{expression,returnByValue:true});
    if(x.exceptionDetails)throw Error(x.exceptionDetails.exception.description);
    return x.result.value;
 };
 await send('Runtime.enable',{});
 const wait=async test=>{for(let i=0;i<120;i++){if(await js(test))return;await delay(100)}throw Error(test+await js("document.body.innerText.slice(-350)"))};
 const open=async(args,selector)=>{
    const url=await launch('python3',['-u',...args,'--no-open'],/http:\/\/127\.0\.0\.1:\d+\/?/);
    await send('Page.navigate',{url});
    await wait('!!document.querySelector("'+selector+'")');
 };
 await open(['scripts/start_page.py','serve','--video','samples/sample.mp4','--script','samples/sample.txt'],'#slowzoom');
 await wait("!document.querySelector('#start').disabled");
 assert.equal(await js("document.querySelector('#slowzoom [data-v=on]').getAttribute('aria-pressed')"),'false');
 await js("document.querySelector('#slowzoom [data-v=on]').click();document.querySelector('#start').click()");
 await wait("document.querySelector('#done').classList.contains('show')");
 assert.equal(JSON.parse(fs.readFileSync('qa/start/picked.json')).slowZoom,true);
 await open(['scripts/picker.py','--until-saved'],'#captions input');
 await js("document.querySelector('#t-mix').click();document.querySelector('#captions input').click();document.querySelector('#slowzoom').click();document.querySelector('#save').click()");
 await wait("document.querySelector('#done').classList.contains('show')");
 assert.equal(JSON.parse(fs.readFileSync('styles/picks.json')).slowZoom,true);
 socket.close();
 console.log('Slow Zoom off by default. Both browser controls submitted the enabled choice.');
}finally{clearTimeout(timer);for(const child of processes)child.kill()}
