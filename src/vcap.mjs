// Capture slides of a deck page at a portrait screen size, each fully revealed.
// usage: node vcap.mjs <page.html> <outDir> [only=comma list of positions 1-based] [scale]
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path';
const [,, page, outDir, only = '', sc = '0.5'] = process.argv;
const out = path.resolve(outDir); fs.mkdirSync(out, { recursive: true });
const PORT = 9361 + Math.floor(Math.random() * 30);
const p = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=${PORT}`, '--allow-file-access-from-files',
  `--user-data-dir=${path.join(out, '_prof')}`, 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms)); let ws;
for (let i = 0; i < 60; i++) { try { const j = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); const pg = j.find(x => x.type === 'page'); if (pg) { ws = pg.webSocketDebuggerUrl; break } } catch (e) { } await sleep(200) }
const s = new WebSocket(ws); await new Promise(r => s.onopen = r); let id = 0; const pend = new Map();
s.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id) } };
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); s.send(JSON.stringify({ id: i, method, params })) });
const ev = async expr => (await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })).result.result?.value;
await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1080, height: 1920, deviceScaleFactor: +sc, mobile: false });
const url = 'file:///' + path.resolve(page).split(path.sep).join('/');
await send('Page.navigate', { url: url + '#1' }); await sleep(2500); await ev('document.fonts.ready.then(()=>1)');
const seq = await ev('DECK.seq');
const want = only ? only.split(',').map(Number) : seq.map((_, k) => k + 1);
for (const k of want) {
  const i = seq[k - 1]; const st = await ev(`DECK.stepsOf(${i})`);
  const offs = (await ev(`DECK.group(${i})`)) || [0];
  for (let q = 0; q < offs.length; q++) {
    let at = q + 1 < offs.length ? offs[q + 1] - 1 : st; if (process.env.AT) at = Math.min(at, offs[q] + +process.env.AT);
    await ev(`DECK.go(${i}, 0); 1`); await sleep(300); await ev(`DECK.go(${i}, ${at}); 1`); await sleep(2600);
    const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 80 });
    fs.writeFileSync(path.join(out, `${process.env.AT||''}p${String(k).padStart(2, '0')}${offs.length > 1 ? String.fromCharCode(97 + q) : ''}.jpg`), Buffer.from(shot.result.data, 'base64'));
    const ov = await ev(`(()=>{const a=document.querySelector('.slide.active .part.on');let w=0;a.querySelectorAll('*').forEach(e=>{const r=e.getBoundingClientRect();if(r.width&&(r.left<-2||r.right>innerWidth+2))w++});return a.style.transform+' outside='+w})()`);
    console.log(k, i, q, await ev(`DECK.title(${i})`), 'at', at, ov);
  }
}
p.kill(); process.exit(0);
