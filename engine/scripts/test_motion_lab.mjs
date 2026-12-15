import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {renderToStaticMarkup} from 'react-dom/server';

const require = createRequire(import.meta.url);
const {outputFiles} = await build({
  entryPoints: [fileURLToPath(new URL('../src/motionLab/Motion.tsx', import.meta.url))],
  bundle: true, write: false, platform: 'node', packages: 'external', format: 'cjs'
});
const mod = {exports: {}};
new Function('module', 'exports', 'require', outputFiles[0].text)(mod, mod.exports, require);
const m = mod.exports;
for (const ease of [m.out, m.smooth, m.clamp]) {
  assert.equal(ease(-1), 0);
  assert.equal(ease(2), 1);
  for (let i=0; i<100; i++) assert.ok(ease(i/100) <= ease((i+1)/100));
}
assert.deepEqual([0,10,22,38,50,65].map(f=>m.windowAt(f,10,50)), [0,0,1,1,0,0]);
const color='#039';
const message=f=>renderToStaticMarkup(m.Message({text:'Hello',ink:'#111',color,f}));
assert.doesNotMatch(message(0), /Hello/);
assert.match(message(19), /Hello/);
assert.match(message(36), /stroke-dashoffset="0"/);
assert.equal(m.visitPaths.length,4);
for (const d of m.visitPaths) {
  assert.equal(m.DrawPath({d,color,f:0}).props.strokeDashoffset,1);
  assert.equal(m.DrawPath({d,color,f:21}).props.strokeDashoffset,0);
}
for (const f of [-1,0,12,32,60,100]) {
  for (const fn of [m.Pin,m.Ripple,m.Progress,m.SignatureLine,m.Drop,m.Marker,m.Rise]) {
    const html=renderToStaticMarkup(fn({f,color,marks:[0,30,60],track:'#aaa',x:40,y:20,children:'Text'}));
    assert.doesNotMatch(html,/NaN|Infinity|undefined/);
  }
}
const host=m.Presenter({src:'sample.mp4',push:2,dock:1});
assert.equal(host.props.style.height,740);
assert.equal(host.props.children[0].props.style.transform,'scale(1.06)');
console.log('Motion Lab timing, illustration, CTA and presenter checks passed');

const planBuild = await build({
  entryPoints:[fileURLToPath(new URL('../src/motionLab/direct.ts',import.meta.url))],
  bundle:true, write:false, platform:'node', format:'esm'
});
const {direct}=await import('data:text/javascript;base64,'+Buffer.from(planBuild.outputFiles[0].text).toString('base64'));
function fixture(sentence){
  let sent=0;
  const words=sentence.split(' ').map((t,i)=>{
    const word={t,s:i*.45,e:i*.45+.38,sent};
    if(t.endsWith('.')) sent++;
    return word;
  });
  return {words,frames:Math.ceil(words.length*13.5)+90,scenes:[{from:0,mode:'full'}],swaps:[],fps:30,motionLab:{cards:true,reply:true}};
}
const visit=fixture('Here is the consultation. The assessment. Then X-rays if your doctor recommends them. Your adjustment.');
const [guide]=direct(visit);
assert.equal(guide.kind,'visit');
assert.equal(guide.beats[2].detail,'if your doctor recommends them');
assert.equal(guide.beats.length,4);
for(const override of [{placement:'paid'},{motionLab:null},{motionLab:{off:true,cards:true}},{motionLab:{cards:true,skip:['visit']}},{scenes:[{from:0,mode:'window'}]},{effects:[{kind:'card',in:20,out:50}]},{backText:[{in:39,out:70}]}])
  assert.deepEqual(direct({...visit,...override}),[]);
assert.equal(direct(fixture('We have a 4.9 rating over sixty reviews.'))[0].beats[0].text,'4.9 rating');
assert.equal(direct(fixture('We have been serving since 1998.'))[0].kind,'story');
assert.deepEqual(direct(fixture('No exam or adjustment required.')),[]);
assert.deepEqual(direct(fixture('This is simply an introduction to the team.')),[]);
assert.deepEqual(direct(fixture('We have no reviews and no rating.')),[]);
const reply=fixture('See the full guide on our page and then comment the word GUIDE.');
assert.equal(direct(reply)[0].beats[0].text,'GUIDE');
assert.deepEqual(direct({...reply,motionLab:{cards:true,reply:false}}),[]);
console.log('Transcript selection, conditional steps, exclusions and reply checks passed');

assert.deepEqual(direct(fixture('We don’t do an exam or an adjustment.')),[]);
assert.equal(direct(fixture('If you would like our guide just comment GUIDE below.'))[0].beats[0].text,'GUIDE');
assert.equal(direct(fixture('Have you ever had shoulder pain?'))[0].beats[0].text,'shoulder pain');
const shifted=structuredClone(visit);
shifted.words.forEach(w=>{w.s+=1;w.e+=1});
shifted.frames+=30;
assert.equal(direct(shifted)[0].start,guide.start+30);
assert.deepEqual(direct(fixture('The exam is optional. An adjustment is optional.')),[]);
console.log('Motion Lab retiming and conservative selection passed');
