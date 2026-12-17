// Capture every slide of a short deck at 1080x1920 and report overflow.
// usage: node cap.mjs <page.html> <outDir> [scale] [answered=1]
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';
const [,, page, outDir, sc = '0.5', answered = ''] = process.argv;
const out = path.resolve(outDir); fs.mkdirSync(out, { recursive: true });
const PORT = 9400 + Math.floor(Math.random() * 40);
const p = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=${PORT}`, '--allow-file-access-from-files',
  `--user-data-dir=${path.join(os.tmpdir(), 'shortcap' + PORT)}`, 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms)); let ws;
for (let i = 0; i < 60; i++) { try { const j = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); const pg = j.find(x => x.type === 'page'); if (pg) { ws = pg.webSocketDebuggerUrl; break } } catch (e) { } await sleep(200) }
const s = new WebSocket(ws); await new Promise(r => s.onopen = r); let id = 0; const pend = new Map();
s.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id) } };
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); s.send(JSON.stringify({ id: i, method, params })) });
const ev = async expr => (await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })).result.result?.value;
await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1080, height: 1920, deviceScaleFactor: +sc, mobile: false });
const url = 'file:///' + path.resolve(page).split(path.sep).join('/');
await send('Page.navigate', { url }); await sleep(1500); await ev('document.fonts.ready.then(()=>1)');
const n = await ev('document.querySelectorAll(".slide").length');
if (answered) await ev(`document.querySelectorAll('.quiz').forEach(q=>q.querySelector('.op[data-ok]')?.click()); document.querySelectorAll('.myth').forEach((m,i)=>{if(i%2)m.click()}); 1`);
for (let k = 0; k < n; k++) {
  await ev(`location.hash='#${k + 1}'; dispatchEvent(new KeyboardEvent('keydown',{code:'Home'})); 1`);
  for (let j = 0; j < k; j++) await ev(`dispatchEvent(new KeyboardEvent('keydown',{code:'ArrowLeft'})); 1`);
  await sleep(700);
  const ov = await ev(`(()=>{const b=document.querySelector('.slide.on .bd');return b.scrollHeight-b.clientHeight})()`);
  const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 82 });
  fs.writeFileSync(path.join(out, `s${String(k + 1).padStart(2, '0')}${answered ? 'a' : ''}.jpg`), Buffer.from(shot.result.data, 'base64'));
  console.log(k + 1, await ev(`document.querySelector('.slide.on').dataset.title`), 'overflow', ov, 'broken', await ev(`[...document.querySelectorAll('.slide.on img')].filter(i=>!i.naturalWidth).length`), 'font', await ev(`document.fonts.check('900 40px "Thmanyah Sans"')`));
}
p.kill(); process.exit(0);
