#!/usr/bin/env node
/* Makes the preview sheet or the MP4 from a tour folder. Needs Node 22+, Chrome (or Edge/Brave/Chromium), and ffmpeg for the MP4.
   node render.mjs <tour-folder> --preview
   node render.mjs <tour-folder> [--style cartoon] [--format 16:9] [--time evening] [--duration 45] [--audio music.mp3] [--jobs 4] [--out video.mp4] */
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const args = process.argv.slice(2), dir = path.resolve(args[0] || '.'), opt = n => { const i = args.indexOf('--' + n); return i < 0 ? null : args[i + 1]; }, has = n => args.includes('--' + n);
const die = m => { console.error(m); process.exit(1); };
if (typeof WebSocket === 'undefined') die('NO_NODE22: this script needs Node 22 or newer. Use the Save video button in tour.html instead.');
if (!fs.existsSync(path.join(dir, 'house.js'))) die('No house.js in ' + dir);
const pf = [process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA].filter(Boolean);
const pw = [process.env.PLAYWRIGHT_BROWSERS_PATH, '/opt/pw-browsers', path.join(os.homedir(), '.cache/ms-playwright'), path.join(os.homedir(), 'Library/Caches/ms-playwright')].filter(p => p && fs.existsSync(p)).flatMap(p => fs.readdirSync(p).filter(d => /^chromium-/.test(d)).flatMap(d => ['chrome-linux/chrome', 'chrome-linux64/chrome'].map(x => path.join(p, d, x))));
const chrome = [process.env.CHROME_PATH, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge', '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser', '/Applications/Chromium.app/Contents/MacOS/Chromium', ...pf.flatMap(p => ['Google/Chrome/Application/chrome.exe', 'Microsoft/Edge/Application/msedge.exe', 'BraveSoftware/Brave-Browser/Application/brave.exe'].map(x => path.join(p, x))), '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/microsoft-edge', ...pw].find(p => p && fs.existsSync(p));
if (!chrome) die('NO_CHROME: Chrome was not found. Install it, or set CHROME_PATH.');
const preview = has('preview'); if (!preview && spawnSync('ffmpeg', ['-version']).error) die('NO_FFMPEG: ffmpeg was not found. Use the Save video button in tour.html instead, or install ffmpeg.');
const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'home-tour-'));
const br = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + prof, '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--mute-audio', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', ...(process.platform === 'linux' && process.getuid?.() === 0 ? ['--no-sandbox'] : []), 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const quit = () => { try { br.kill(); } catch {} setTimeout(() => { try { fs.rmSync(prof, { recursive: true, force: true }); } catch {} }, 300); }; process.on('SIGINT', () => { quit(); process.exit(1); });
try {
  const ws = await new Promise((ok, no) => { let s = ''; br.stderr.on('data', d => { s += d; const m = s.match(/DevTools listening on (ws:\S+)/); if (m) ok(m[1]); }); br.on('exit', () => no(new Error('Chrome closed early: ' + s.slice(-400)))); setTimeout(() => no(new Error('Chrome did not start in 30 seconds')), 30000).unref(); });
  const sock = new WebSocket(ws); await new Promise((ok, no) => { sock.onopen = ok; sock.onerror = no; }); let id = 0; const wait = new Map(), errs = [];
  sock.onmessage = e => { const m = JSON.parse(e.data); if (m.id) { const w = wait.get(m.id); wait.delete(m.id); m.error ? w[1](new Error(m.error.message)) : w[0](m.result); } else if (m.method === 'Runtime.exceptionThrown') errs.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); };
  const send = (method, params = {}, sessionId) => new Promise((ok, no) => { wait.set(++id, [ok, no]); sock.send(JSON.stringify({ id, method, params, sessionId })); });
  const evIn = S => async x => { const r = await send('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true }, S); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
  const u = pathToFileURL(path.join(dir, 'tour.html')); u.searchParams.set('render', 1); for (const k of ['style', 'format', 'time', 'duration']) if (opt(k)) u.searchParams.set(k, opt(k));
  const open = async () => { const { targetId } = await send('Target.createTarget', { url: 'about:blank' }), { sessionId: S } = await send('Target.attachToTarget', { targetId, flatten: true }), ev = evIn(S); await send('Runtime.enable', {}, S); await send('Page.enable', {}, S); await send('Page.navigate', { url: u.href }, S);
    for (let i = 0; i < 400; i++) { await new Promise(r => setTimeout(r, 150)); if (errs.length) throw new Error('The home could not be built: ' + errs[0]); const t = await ev('document.readyState==="complete"&&window.TOUR?JSON.stringify({n:TOUR.TOTAL,s:TOUR.seconds,st:TOUR.STYLE,w:TOUR.warnings,fps:TOUR.FPS,W:TOUR.W,H:TOUR.H}):""').catch(() => ''); if (t) return { ev, info: JSON.parse(t) }; } throw new Error('The page did not finish loading.'); };
  const { ev, info } = await open(); console.log(`${info.st}, ${info.W}x${info.H}, ${info.s} seconds`); info.w.forEach(w => console.log('WARNING: ' + w));
  const gpu = await ev('(()=>{const g=document.createElement("canvas").getContext("webgl2"),e=g&&g.getExtension("WEBGL_debug_renderer_info");return e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):""})()');
  if (!preview && !has('force') && /swiftshader|llvmpipe|software/i.test(gpu)) throw new Error('NO_GPU: this computer has no graphics card, so the video would take about an hour. Use bundle.mjs to make one page with a Save video button (or add --force to render anyway).');
  if (preview) { const o = path.join(dir, `preview-${info.st}.jpg`), p = path.join(dir, 'plan.png'); fs.writeFileSync(o, Buffer.from((await ev('TOUR.sheet()')).split(',')[1], 'base64')); fs.writeFileSync(p, Buffer.from((await ev('TOUR.plan()')).split(',')[1], 'base64')); console.log('Preview: ' + o + '\nPlan: ' + p); }
  else {
    /* each page draws its own stretch of the video at the same time; the parts are then joined without re-encoding */
    const o = path.resolve(opt('out') || path.join(dir, `home-tour-${info.st}.mp4`)), au = opt('audio'), t0 = Date.now(), jobs = Math.max(1, +(opt('jobs') || Math.min(4, Math.floor(os.cpus().length / 2)))); let made = 0, told = 0;
    const pages = [ev, ...(await Promise.all(Array.from({ length: jobs - 1 }, open))).map(p => p.ev)];
    const run = a => new Promise((ok, no) => { const f = spawn('ffmpeg', ['-y', '-loglevel', 'error', ...a], { stdio: ['pipe', 'inherit', 'inherit'] }); f.on('close', c => c ? no(new Error('ffmpeg failed')) : ok()); f.on('error', no); run.last = f; });
    const parts = await Promise.all(pages.map(async (page, k) => { const a = Math.round(info.n * k / jobs), b = Math.round(info.n * (k + 1) / jobs), f = path.join(prof, `part${k}.mp4`);
      const done = run(['-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', '' + info.fps, '-i', '-', '-vf', 'scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', f]), ff = run.last; done.catch(() => {});
      for (let i = a; i < b; i++) { const q = Buffer.from(await page(`TOUR.jpg(${i})`), 'base64'); if (!ff.stdin.write(q)) await new Promise(r => ff.stdin.once('drain', r)); const pc = Math.floor(++made / info.n * 4); if (pc > told) { told = pc; console.log(`${pc * 25}% drawn`); } } ff.stdin.end(); await done; return f; }));
    const list = path.join(prof, 'parts.txt'); fs.writeFileSync(list, parts.map(f => `file '${f.replaceAll('\\', '/')}'`).join('\n'));
    await run(['-f', 'concat', '-safe', '0', '-i', list, ...(au ? ['-stream_loop', '-1', '-i', path.resolve(au), '-map', '0:v', '-map', '1:a', '-c:a', 'aac', '-b:a', '192k', '-af', `afade=t=out:st=${info.s - 2}:d=2`, '-t', '' + info.s] : []), '-c:v', 'copy', '-movflags', '+faststart', o]);
    console.log(`Video: ${o} (${(fs.statSync(o).size / 1e6).toFixed(1)} MB, made in ${Math.round((Date.now() - t0) / 1000)}s)`);
  }
} catch (e) { console.error('ERROR: ' + e.message); process.exitCode = 1; } finally { quit(); }
setTimeout(() => process.exit(), 800);
