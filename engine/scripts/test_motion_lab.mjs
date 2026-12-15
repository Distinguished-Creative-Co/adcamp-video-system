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
