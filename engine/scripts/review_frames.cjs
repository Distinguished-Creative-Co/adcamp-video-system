// Render named full-size frames into QA without producing an approved video.
// From engine: node scripts/review_frames.cjs sample 0 18 45 80 115 220 720 1140 1450 1800
const fs = require('node:fs');
const path = require('node:path');
const {bundle} = require('@remotion/bundler');
const {openBrowser, renderStill, selectComposition} = require('@remotion/renderer');

if (process.argv.includes('--help')) {
  console.log('usage: review_frames.cjs <reel> <frames...>');
  process.exit(0);
}

async function review(id, frames) {
  if (!id || !/^[a-zA-Z0-9_-]+$/.test(id) || !frames.length || frames.some(f => !/^\d+$/.test(f))) {
    throw Error('usage: node scripts/review_frames.cjs <reel> <frame> [frame ...]');
  }
  const engine = path.resolve(__dirname, '..');
  process.chdir(engine);
  const dir = path.join(engine, 'qa', id, 'review-frames');
  fs.mkdirSync(dir, {recursive: true});
  const serveUrl = await bundle({entryPoint: path.join(engine, 'src/methodology/index.ts')});
  let browser;
  try {
    browser = await openBrowser('chrome');
    const options = {serveUrl, puppeteerInstance: browser, timeoutInMilliseconds: 180000};
    const composition = await selectComposition({...options, id});
    for (const frame of new Set(frames.map(Number))) {
      if (frame >= composition.durationInFrames) throw Error('Frame outside cut: ' + frame);
      const output = path.join(dir, frame + '.png');
      await renderStill({...options, composition, frame, output, imageFormat: 'png'});
      console.log(output);
    }
  } finally {
    if (browser) await browser.close({silent: true});
    fs.rmSync(serveUrl, {recursive: true, force: true});
  }
}
review(process.argv[2], process.argv.slice(3)).catch(err => { console.error(err); process.exitCode = 1; });
