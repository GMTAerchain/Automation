const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
const [,, mode, out] = process.argv;
(async () => {
  const browser = await chromium.launch({ args: ['--disable-gpu-vsync'] });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  page.on('console', m => console.log('page:', m.text()));
  page.on('pageerror', e => console.log('pageerror:', e.message));
  await page.goto('file://' + path.join(__dirname, 'anim.html'));
  await page.evaluate(() => window.ready);
  if (mode === 'test') {
    const ts = [0.8, 1.6, 2.6, 2.95, 3.1, 3.8, 5.6, 6.6, 7.3, 7.9, 8.6, 10.0];
    for (const t of ts) { await page.evaluate(t => renderFrame(t), t); await page.screenshot({ path: `${out}/t_${t}.png` }); }
  } else {
    const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'png', '-i', '-',
      '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let f = 0; f < 304; f++) {
      await page.evaluate(t => renderFrame(t), f / 30);
      const buf = await page.screenshot({ type: 'png' });
      if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
      if (f % 50 === 0) console.log('frame', f);
    }
    ff.stdin.end(); await new Promise(r => ff.on('close', r));
  }
  await browser.close();
})();
