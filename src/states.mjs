// Shared headless-Chrome driver: opens the built deck and screenshots any slide/step.
// usage: node states.mjs <outDir> <width> <height> "slide:step,slide:step,…"   (slide:end = last step)
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
export const sleep = ms => new Promise(r => setTimeout(r, ms));
export async function openDeck({ width = 1600, height = 900, scale = 1, url, port = 9351, prof }) {
  const p = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=${port}`, '--allow-file-access-from-files', '--hide-scrollbars', `--user-data-dir=${prof}`, 'about:blank'], { stdio: 'ignore' });
  let ws; for (let i = 0; i < 80 && !ws; i++) { try { ws = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x => x.type === 'page')?.webSocketDebuggerUrl; } catch { } await sleep(200); }
  const s = new WebSocket(ws); await new Promise(r => s.onopen = r); let id = 0; const pend = new Map(), errors = [], subs = [];
  s.onmessage = e => { const m = JSON.parse(e.data); if (m.id) { pend.get(m.id)?.(m); pend.delete(m.id); } else { if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); subs.forEach(f => f(m)); } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); s.send(JSON.stringify({ id: i, method, params })); });
  const ev = async x => { const r = (await send('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true })).result; if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description); return r.result?.value; };
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: scale, mobile: false });
  await send('Page.navigate', { url }); await sleep(2500); await ev('document.fonts.ready.then(()=>1)');
  const shot = async (file, quality = 88) => { const r = await send('Page.captureScreenshot', file.endsWith('.png') ? { format: 'png' } : { format: 'jpeg', quality }); fs.writeFileSync(file, Buffer.from(r.result.data, 'base64')); };
  return { send, ev, shot, errors, subs, close() { s.close(); p.kill(); } };
}
export const here = path.dirname(fileURLToPath(import.meta.url));
export const fileUrl = f => 'file:///' + path.resolve(f).split(path.sep).join('/');
if (path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [, , out, w, h, list] = process.argv; fs.mkdirSync(out, { recursive: true });
  const d = await openDeck({ width: +w, height: +h, url: fileUrl(path.join(here, '..', 'index.html')), prof: path.join(out, '_prof') });
  for (const it of list.split(',')) { let [i, s] = it.split(':'); if (s === 'end') s = await d.ev(`DECK.stepsOf(${i})`); await d.ev(`DECK.go(${i},${s})`); await sleep(1900); await d.shot(path.join(out, `${String(i).padStart(2, '0')}-${String(s).padStart(2, '0')}.jpg`)); }
  console.log(d.errors.length ? d.errors : 'no errors', await d.ev('DECK.slides')); d.close();
}
