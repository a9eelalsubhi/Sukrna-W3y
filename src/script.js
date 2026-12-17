(() => {
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ease = x => 1 - Math.pow(1 - x, 3);
const easeIO = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const ar = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- fit stage ---------- */
const stage = $('#stage');
function fit() {
  const vw = window.visualViewport ? visualViewport.width : innerWidth, vh = window.visualViewport ? visualViewport.height : innerHeight;
  const port = !!window.VERT || vw / vh < .85; document.body.classList.toggle('portrait', port);
  const W = port ? 900 : 1600, H = port ? 1600 : 900;
  stage.style.transform = `translate(-50%,-50%) scale(${Math.min(vw / W, vh / H)})`;
}
addEventListener('resize', fit); addEventListener('orientationchange', () => setTimeout(fit, 250));
window.visualViewport && visualViewport.addEventListener('resize', fit); fit();

/* ---------- toast ---------- */
let tt; function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2200); }

/* ---------- slides & steps ---------- */
const slides = $$('.slide');
/* a screen can show only part of the deck: SEQ lists the slide indexes it plays, in order */
const SEQ = (window.SLIDE_SEQ || slides.map((_, i) => i)).filter(i => i < slides.length);
const pos = () => SEQ.indexOf(cur);
let cur = SEQ[0], step = 0;
const prog = $('#progress');
/* vertical screens: each slide plays inside .part boxes; a group of slides plays as parts of one slide (SLIDE_GROUPS) */
const GROUP = {};
if (window.VERT) {
  const groups = window.SLIDE_GROUPS || [];
  SEQ.forEach(i => { const g = groups.find(g => g[0] === i) || [i]; const host = slides[i]; let off = 0;
    const wrap = document.createElement('div'); wrap.className = 'parts';
    const parts = g.map((m, k) => { const el = document.createElement('div'); el.className = 'part';
      if (m !== i) { el.className += ' ' + [...slides[m].classList].filter(c => c !== 'slide').join(' '); if (slides[m].id) { el.id = slides[m].id; slides[m].dataset.pid = slides[m].id; slides[m].id = ''; } }
      [...slides[m].childNodes].forEach(n => el.appendChild(n)); wrap.appendChild(el);
      const p = { i: m, el, off, n: +(slides[m].dataset.steps || 0) }; off += p.n + 1; return p; });
    const G = { parts, act: null, bar: null };
    if (g.length > 1 && !(window.NOBAR || []).includes(i)) { G.bar = document.createElement('div'); G.bar.className = 'partbar';
      G.bar.innerHTML = parts.map((p, k) => `<button><b>${ar(k + 1)}</b>${(window.PART_NAMES || {})[p.i] || slides[p.i].dataset.title}</button>`).join('');
      [...G.bar.children].forEach((b, k) => b.onclick = () => goStep(parts[k].off)); host.appendChild(G.bar); }
    host.appendChild(wrap); host.dataset.steps = off - 1; if ((window.GROUP_TITLES || {})[i]) host.dataset.title = window.GROUP_TITLES[i];
    GROUP[i] = G; });
}
/* scale a part up to fill the screen: narrow it, then enlarge, until its height fits */
/* on later steps a part may grow; it can then only shrink (keep), so it never jumps bigger mid-slide */
function fitPart(p, keep) {
  const el = p.el, box = el.parentElement; const W = box.clientWidth, H = box.clientHeight; if (!W || !H) return;
  if (keep && p.z) { el.style.width = W / p.z + 'px'; if (el.scrollHeight * p.z <= H + 1) return; }
  el.style.transform = ''; el.style.width = '';
  let z = keep && p.z ? p.z : (window.VMAX || 1.45);
  for (; z > 1; z -= .05) { el.style.width = W / z + 'px'; if (el.scrollHeight * z <= H && el.scrollWidth <= el.clientWidth + 1) break; }
  if (z <= 1) { z = Math.min(1, H / el.scrollHeight); el.style.width = W / z + 'px'; }
  p.z = z; const h = el.scrollHeight * z; el.style.transform = `translateY(${Math.max(0, (H - h) / 2)}px) scale(${z})`;
}
/* drops are grouped by chapter: a wider gap where a chapter (or the closing slide) starts */
SEQ.forEach(i => { prog.insertAdjacentHTML('beforeend', `<svg${slides[i].dataset.chap || i === slides.length - 1 ? ' style="margin-inline-start:12px"' : ''} viewBox="0 0 14 18"><path d="M7 0s7 7.6 7 11a7 7 0 0 1-14 0C0 7.6 7 0 7 0z"/></svg>`); });
const hooks = {};
const K = n => slides.findIndex(s => s.dataset.orig == n); /* original slide number -> current index */
const chapOf = i => { for (; i >= 0; i--) if (slides[i].dataset.chap) return slides[i]; return null; };
const stepsOf = i => +(slides[i].dataset.steps || 0);
function applySteps() {
  const G = GROUP[cur];
  if (G) {
    G.parts.forEach((p, k) => { const ls = clamp(step - p.off, 0, p.n), act = step >= p.off && step <= p.off + p.n;
      $$('.reveal[data-step]', p.el).forEach(el => el.classList.toggle('shown', +el.dataset.step <= ls));
      $$('.pnl', p.el).forEach(q => q.classList.toggle('on', ls >= +q.dataset.from && ls <= +q.dataset.to));
      p.el.classList.toggle('on', act);
      if (act) { if (G.act !== k) { if (G.act != null) hooks[G.parts[G.act].i]?.leave?.(); G.act = k; hooks[p.i]?.enter?.(); p.z = 0; fitPart(p); } hooks[p.i]?.step?.(ls); setTimeout(() => fitPart(p, true), 700); } });
    G.bar && [...G.bar.children].forEach((b, k) => b.classList.toggle('on', k === G.act));
  } else {
    $$('.reveal[data-step]', slides[cur]).forEach(el => el.classList.toggle('shown', +el.dataset.step <= step));
    $$('.pnl', slides[cur]).forEach(p => p.classList.toggle('on', step >= +p.dataset.from && step <= +p.dataset.to));
    hooks[cur]?.step?.(step);
  }
  markTaps();
}
function show(i, atEnd = false) {
  slides[cur].classList.remove('active');
  const G0 = GROUP[cur]; if (G0) { if (G0.act != null) hooks[G0.parts[G0.act].i]?.leave?.(); G0.act = null; } else hooks[cur]?.leave?.();
  cur = SEQ.includes(i) ? i : SEQ[0]; step = atEnd ? stepsOf(cur) : 0;
  slides[cur].classList.add('active'); if (!GROUP[cur]) hooks[cur]?.enter?.();
  applySteps(); ui();
  history.replaceState(null, '', '#' + (pos() + 1));
}
const atLast = () => pos() === SEQ.length - 1 && step >= stepsOf(cur);
function next() {
  if (step < stepsOf(cur)) { step++; applySteps(); ui(); }
  else if (pos() < SEQ.length - 1) show(SEQ[pos() + 1]);
  else { show(SEQ[0]); toast('عاد العرض إلى البداية'); }
}
function prev() { if (step > 0) { step--; applySteps(); ui(); } else if (pos() > 0) show(SEQ[pos() - 1], true); }
function ui() {
  $$('#progress svg').forEach((el, i) => el.setAttribute('class', i < pos() ? 'on' : i === pos() ? 'cur' : ''));
  $('#bPrev').disabled = pos() === 0 && step === 0;
  const n = stepsOf(cur);
  $('#ringArc').setAttribute('stroke-dasharray', n ? `${step / n} 1` : '0 1');
  const last = atLast();
  $('#bNext').classList.toggle('restart', last);
  $('#nextIco').innerHTML = `<use href="#${last ? 'i-restart' : 'i-next'}"/>`;
  $('#bNext').title = last ? 'إعادة العرض' : 'التالي';
  const left = n - step;
  $('#hint').textContent = last ? 'إعادة العرض من البداية' : left > 0 ? `${left === 1 ? 'بقيت خطوة' : left === 2 ? 'بقيت خطوتان' : 'بقيت ' + ar(left) + ' خطوات'} في هذه الشريحة` : '';
  $('#ttl').innerHTML = `<svg class="icon"><path d="M4 6h16M4 12h16M4 18h10"/></svg><b>${ar(pos() + 1)}</b>/ ${ar(SEQ.length)} · ${cur < slides.length - 1 && chapOf(cur) ? chapOf(cur).dataset.ctitle + ' · ' : ''}${slides[cur].dataset.title}`;
  $('#bignum').textContent = ar(String(pos() + 1).padStart(2, '0'));
  updateNotes();
}
$('#bNext').onclick = next; $('#bPrev').onclick = prev;
/* swipe on touch screens: swipe left = next (RTL reading), swipe right = back */
let tx = 0, ty = 0;
addEventListener('touchstart', e => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
addEventListener('touchend', e => { const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) { dx < 0 ? next() : prev(); } }, { passive: true });

/* ---------- keyboard: presentation clickers send PageDown/PageUp or arrows ---------- */
addEventListener('keydown', e => {
  const k = e.key;
  if (k === 'm' || k === 'M' || k === 'ة') return toggleIndex();
  if ($('#index').classList.contains('on')) { if (k === 'Escape') toggleIndex(false); return; }
  if (['PageDown', 'ArrowLeft', 'ArrowDown', ' ', 'Enter'].includes(k)) { e.preventDefault(); next(); }
  else if (['PageUp', 'ArrowRight', 'ArrowUp', 'Backspace'].includes(k)) { e.preventDefault(); prev(); }
  else if (k === 'f' || k === 'F' || k === 'F5') { e.preventDefault(); toggleFull(); }
  else if (k === 'n' || k === 'N') toggleNotes();
  else if (k === 'Escape') $('#notes').classList.remove('open');
  else if (k === 'Home') show(SEQ[0]); else if (k === 'End') show(SEQ[SEQ.length - 1]);
});
function toggleFull() { if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => toast('ملء الشاشة غير متاح هنا')); else document.exitFullscreen(); }
function toggleNotes() { $('#notes').classList.toggle('open'); updateNotes(); }
function updateNotes() { const n = $('template.note', slides[cur]); $('#notesT').textContent = `نص المتحدث · ${cur < slides.length - 1 && chapOf(cur) ? chapOf(cur).dataset.ctitle + ' · ' : ''}${slides[cur].dataset.title}`; $('#notesB').textContent = n ? n.content.textContent.trim() : ''; }
$('#bFull').onclick = toggleFull; $('#bNotes').onclick = toggleNotes;

/* ---------- 0 cover: logo intro + balanced loop (GSAP timeline) ---------- */
(function cover() {
  const svg = $('#coverLogo'); if (!svg || !window.gsap) return;
  const q = id => $('#' + id, svg);
  const out = q('cvOut'), duo = q('cvDuo'), wr = q('cvWipe'), wm = q('cvWm'), dr = q('cvDrop'), dm = q('cvDropMask'), tag = q('cvTag'), shine = q('cvShine'), rip = q('cvRipple');
  let intro, loop, placed = false;
  function place() { if (placed) return; const bb = dr.getBBox(); if (!bb.width) return; rip.setAttribute('cx', bb.x + bb.width / 2); rip.setAttribute('cy', bb.y + bb.height * .72); placed = true; }
  function build() {
    intro && intro.kill(); loop && loop.kill(); place();
    gsap.set(dr, { transformOrigin: '50% 100%' });
    gsap.set(out, { strokeDashoffset: 1 }); gsap.set(duo, { strokeDashoffset: 1 }); gsap.set(wr, { attr: { x: 560, width: 0 } });
    gsap.set(wm, { opacity: .2 }); gsap.set(dr, { y: -180, opacity: 0, scaleY: 1 }); gsap.set(dm, { strokeWidth: 0 }); gsap.set(tag, { opacity: 0, y: 14 });
    gsap.set(shine, { attr: { 'stroke-dasharray': '0.07 1', 'stroke-dashoffset': 0.07 }, opacity: 0 }); gsap.set(rip, { attr: { r: 14 }, opacity: 0 });
    loop = gsap.timeline({ paused: true, repeat: -1, repeatDelay: 1.6, defaults: { ease: 'sine.inOut' } })
      .to(shine, { opacity: .9, duration: .3 }, 0)
      .to(shine, { attr: { 'stroke-dashoffset': -1 }, duration: 2.8, ease: 'power1.inOut' }, 0)
      .to(shine, { opacity: 0, duration: .3 }, 2.5)
      .addLabel('drip', 2.9)
      .to(dr, { y: -26, scaleY: 1.08, duration: .45, ease: 'power2.out' }, 'drip')
      .to(dr, { y: 0, scaleY: 1, duration: .7, ease: 'bounce.out' }, 'drip+=.45')
      .fromTo(rip, { attr: { r: 12 }, opacity: .8 }, { attr: { r: 46 }, opacity: 0, duration: 1.1, ease: 'power2.out' }, 'drip+=.8')
      .to(svg, { y: -6, duration: 1.4 }, 0).to(svg, { y: 0, duration: 1.4 }, 1.4);
    intro = gsap.timeline({ defaults: { ease: 'power3.inOut' }, onComplete: () => { if (!reduce) loop.play(0); } })
      .to(duo, { strokeDashoffset: 0, duration: 1.5 }, 0)
      .to(out, { strokeDashoffset: 0, duration: 1.75 }, .15)
      .addLabel('word', 1.5)
      .to(wr, { attr: { x: 0, width: 560 }, duration: 1.2, ease: 'power3.out' }, 'word')
      .to(wm, { opacity: 1, duration: 1.2, ease: 'power3.out' }, 'word')
      .addLabel('drop', 2.6)
      .to(dr, { opacity: 1, duration: .2, ease: 'none' }, 'drop')
      .to(dr, { y: 0, duration: .9, ease: 'bounce.out' }, 'drop')
      .to(dm, { strokeWidth: 18, duration: .3, ease: 'power2.out' }, 'drop+=.5')
      .to(tag, { opacity: 1, y: 0, duration: .8, ease: 'power3.out' }, 'drop+=.9');
  }
  hooks[K(0)] = {
    enter() { build(); if (reduce) intro.progress(1); },
    leave() { intro && intro.kill(); loop && loop.kill(); gsap.set(svg, { y: 0 }); }
  };
})();

/* ---------- 1 counters ---------- */
(function stats() {
  const cards = $$('.stat');
  cards.forEach(c => { const l = $('.lbl', c); l.dataset.q = l.textContent; });
  function countUp(card) {
    const target = +card.dataset.count, suf = card.dataset.suffix, num = $('.num', card), dec = String(target).includes('.') ? 1 : 0, lbl = $('.lbl', card);
    card.classList.remove('hidden'); lbl.textContent = lbl.dataset.text; const t0 = performance.now();
    (function loop(n) { const p = clamp((n - t0) / 1400); num.innerHTML = `${(target * ease(p)).toFixed(dec)}<small>${suf}</small>`; if (p < 1) requestAnimationFrame(loop); })(t0);
  }
  hooks[K(1)] = { step(s) { cards.forEach(c => { const k = +c.dataset.revealStep;
    if (k <= s && c.classList.contains('hidden')) countUp(c);
    if (k > s) { c.classList.add('hidden'); $('.num', c).textContent = '؟'; $('.lbl', c).textContent = $('.lbl', c).dataset.q; } }); } };
})();

/* ---------- 4 risk ---------- */
hooks[K(4)] = { step(s) { $('#riskHand').style.display = s >= 5 ? 'none' : ''; } };

/* ---------- 5 the room: spotlight one sign per Next ---------- */
(function room() {
  const sc = $('#scene3d'); if (!sc) return;
  const holes = JSON.parse('[' + sc.dataset.holes + ']');
  const hole = $('#spotHole'), ring = $('#spotRing'), dim = $('#spotDim');
  const names = $$('.pin', sc).map(p => $('.pl b', p).textContent);
  let cur = { x: 768, y: 512, r: 0 }, raf;
  function moveTo(t, show) {
    cancelAnimationFrame(raf); const from = { ...cur }, t0 = performance.now(), D = reduce ? 1 : 650;
    (function loop(n) { const p = ease(clamp((n - t0) / D));
      cur = { x: from.x + (t.x - from.x) * p, y: from.y + (t.y - from.y) * p, r: from.r + (t.r - from.r) * p };
      for (const el of [hole, ring]) { el.setAttribute('cx', cur.x); el.setAttribute('cy', cur.y); el.setAttribute('r', cur.r); }
      if (p < 1) raf = requestAnimationFrame(loop); })(t0);
    dim.style.transition = 'opacity .5s'; dim.setAttribute('opacity', show ? 1 : 0); ring.setAttribute('opacity', show ? 1 : 0);
  }
  hooks[K(5)] = {
    step(s) {
      $$('.pin', sc).forEach(p => { const i = +p.dataset.i; p.classList.toggle('found', i < s); p.classList.toggle('cur', i === s - 1); });
      $('#huntN').textContent = ar(s);
      $('#roomFound').innerHTML = names.slice(0, s).map((n, i) => `<li class="${i === s - 1 ? 'now' : ''}"><b>${ar(i + 1)}</b>${n}</li>`).join('');
      $('#roomAsk').textContent = s === 0 ? 'كم علامة ترى في الصورة؟' : s < 7 ? 'ما العلامة التالية؟' : 'اكتملت العلامات السبع!';
      if (s === 0) moveTo({ x: 768, y: 512, r: 0 }, false);
      else { const [x, y, r] = holes[s - 1]; moveTo({ x, y, r: r * 1.15 }, s < 7 || true); }
      if (s === 7) { celebrate(); setTimeout(() => moveTo({ x: 768, y: 512, r: 1100 }, false), 900); }
    },
    leave() { cancelAnimationFrame(raf); }
  };
})();

/* ---------- 6 glucose meter: one reading, one scale; the answer lights up ---------- */
const METER = (() => {
  const LOW = 'bl', OK = 'gr', PRE = 'pr', DM = 're';
  const T = {
    fast: ['السكر الصائم', 'بعد ٨ ساعات دون طعام', 'mg/dL', [[DM, 'سكري', '١٢٦ فأكثر'], [PRE, 'ما قبل السكري', 'من ١٠٠ إلى ١٢٥'], [OK, 'طبيعي', 'من ٧٠ إلى ٩٩'], [LOW, 'هبوط', 'أقل من ٧٠']]],
    post: ['اختبار تحمّل الجلوكوز', 'بعد ساعتين من شرب محلول الجلوكوز في المختبر', 'mg/dL', [[DM, 'سكري', '٢٠٠ فأكثر'], [PRE, 'ما قبل السكري', 'من ١٤٠ إلى ١٩٩'], [OK, 'طبيعي', 'أقل من ١٤٠']]],
    a1c: ['السكر التراكمي', 'متوسط السكر خلال ٣ أشهر', '%', [[DM, 'سكري', '٦٫٥٪ فأكثر'], [PRE, 'ما قبل السكري', 'من ٥٫٧ إلى ٦٫٤٪'], [OK, 'طبيعي', 'أقل من ٥٫٧٪']]]
  };
  const rounds = [['fast', '92', OK], ['post', '168', PRE], ['a1c', '6.9', DM], ['fast', '62', LOW]];
  hooks[K(6)] = { step(s) {
    const i = Math.max(0, Math.floor((s - 1) / 2)), open = s > 0 && s % 2 === 0, [k, v, ok] = rounds[i], d = T[k];
    $('#gDots').innerHTML = rounds.map((_, n) => `<i class="${s && n <= i ? 'on' : ''}"></i>`).join('');
    $('#gVal').textContent = s ? v : '--'; $('#gUnit').textContent = d[2]; $('#gTest').textContent = d[0]; $('#gWhat').textContent = d[1];
    $('#gBands').innerHTML = d[3].map(b => `<div class="${b[0]}${open ? b[0] === ok ? ' ok' : ' dim' : ''}"><b>${b[1]}</b><span>${b[2]}</span></div>`).join('');
  } };
  return rounds;
})();

/* ---------- 7 hypo ---------- */
(function hypo() {
  let raf, ran = 0;
  function runClock() { cancelAnimationFrame(raf); if (reduce) { $('#clockArc').setAttribute('stroke-dasharray', '1 1'); $('#clockT').textContent = '٠'; return; }
    const t0 = performance.now(); (function loop(n) { const p = clamp((n - t0) / 5000); $('#clockArc').setAttribute('stroke-dasharray', `${p} 1`); $('#clockT').textContent = ar(Math.max(0, Math.ceil(15 - 15 * p))); if (p < 1) raf = requestAnimationFrame(loop); })(t0); }
  hooks[K(7)] = {
    step(s) {
      $$('#hypoChips .chip').forEach(c => { c.classList.toggle('ok', s >= 1 && c.dataset.ok === '1'); c.classList.toggle('dim', s >= 1 && c.dataset.ok === '0'); });
      $('#hypoA').classList.toggle('on', s >= 1);
      const ok = s === 1 || s === 2; $('#hypoImg').style.opacity = ok ? 0 : 1; $('#juiceImg').style.opacity = ok ? 1 : 0;
      const p = s < 2 ? '0' : String(s); $$('.hp').forEach(e => e.classList.toggle('on', e.dataset.hp === p));
      if (s === 2) { if (!ran) { runClock(); ran = 1; } } else { cancelAnimationFrame(raf); ran = 0; $('#clockArc').setAttribute('stroke-dasharray', '0 1'); $('#clockT').textContent = '١٥'; }
    },
    leave() { cancelAnimationFrame(raf); ran = 0; }
  };
})();

/* ---------- 8 body: one organ per step, the camera moves to it ---------- */
(function body() {
  const order = ['eye', 'tooth', 'heart', 'kidney', 'nerve', 'foot'];
  const cam = { eye: [254, 130, 2], tooth: [254, 150, 2], heart: [265, 310, 1.9], kidney: [254, 425, 1.9], nerve: [254, 620, 1.45], foot: [254, 850, 1.9] };
  hooks[K(8)] = { step(s) { const o = s ? order[s - 1] : null;
    $$('.ocard').forEach((c, i) => { c.classList.toggle('hl', c.dataset.o === o); c.classList.toggle('done', i < s - 1); });
    $$('.organ').forEach(g => g.classList.toggle('on', g.dataset.o === o));
    const c = o && cam[o], z = c ? c[2] : 1, half = 470.5 / z;
    const y = c ? clamp(c[1], half - 30, 975 - half) : 470.5;
    $('#orgCam').style.transform = `translate(249px,470.5px) scale(${z}) translate(${-(c ? c[0] : 249)}px,${-y}px)`; } };
})();

/* ---------- 9 myths: highlight, then flip one per step ---------- */
(function myths() {
  const data = [
    ['السكري سببه أكل السكر فقط', 0, 'السكر وحده لا يسبب المرض مباشرة. الإفراط في السعرات وزيادة الوزن يرفعان خطر النوع الثاني.'],
    ['مريض السكري ممنوع من أي حلويات', 0, 'يمكنه تناول كميات محدودة ضمن نظام متوازن، بإشراف الطبيب أو أخصائي التغذية.'],
    ['النوع الثاني قد يبدأ دون أي أعراض', 1, 'قد يتطور ببطء لسنوات دون أعراض واضحة، ولهذا يُعد الفحص الدوري مهمًا.'],
    ['الإنسولين يسبب الإدمان', 0, 'الإنسولين هرمون طبيعي يحتاجه الجسم ليعيش، ولا يسبب أي إدمان.'],
    ['استخدام الإنسولين يعني أن الحالة خطيرة', 0, 'الإنسولين علاج أساسي في بعض الحالات، وليس دليلًا على تدهور المرض.'],
    ['الأعشاب والخلطات علاج للسكري', 0, 'لا يوجد دليل على ذلك، وقد تضر. لا تترك دواءك واستشر طبيبك.'],
    ['الرياضة تساعد في ضبط السكر', 1, 'الرياضة المنتظمة تحسّن ضبط السكر وصحة القلب، مع قياس السكر قبل النشاط وبعده.'],
    ['السكري مرض بسيط بلا مضاعفات', 0, 'إذا لم يُضبط قد يسبب مشاكل في القلب والكلى والعينين والأعصاب.']
  ];
  $('#myths').innerHTML = data.map((d, i) => `<div class="myth"><div class="in"><div class="face front"><span class="num">${ar(i + 1)}</span><p>«${d[0]}»</p><div class="vote"><span>✓ صواب</span><span>✗ خطأ</span></div></div><div class="face back${d[1] ? ' yes' : ''}"><span class="badge" style="background:${d[1] ? 'var(--good)' : 'var(--bad)'};color:${d[1] ? '#06301F' : '#fff'}">${d[1] ? 'حقيقة ✓' : 'خرافة ✗'}</span><p>${d[2]}</p></div></div></div>`).join('');
  hooks[K(9)] = { step(s) { $$('.myth').forEach((m, i) => { m.classList.toggle('flip', i < s); m.classList.toggle('cur', i === s); }); } };
})();

/* ---------- 10 living: 3 seasons, then 6 bag items ---------- */
(function living() {
  const tips = {
    ramadan: [['i-hand', 'راجع الطبيب قبل رمضان لمعرفة إمكانية الصيام وضبط الجرعات'], ['i-alert', 'أفطر فورًا إذا قلّ السكر عن ٧٠ أو زاد على ٣٠٠، أو شعرت بأعراض الهبوط'], ['i-meter', 'افحص السكر قبل الإفطار وبعده بساعتين، وقبل السحور'], ['i-syringe', 'تناول الدواء بانتظام وحسب تعليمات الطبيب'], ['i-burger', 'قلّل السكريات والدهون، وقسّم الإفطار إلى عدة وجبات']],
    hajj: [['i-foot', 'البس حذاءً مريحًا، ولا تمشِ حافيًا، وافحص قدميك كل يوم'], ['i-glass', 'اشرب الماء باستمرار'], ['i-syringe', 'خذ الدواء بانتظام في وقته'], ['i-juice', 'احمل وجبة خفيفة وسكرًا للطوارئ']],
    travel: [['i-id', 'احمل بطاقة تعريف بالمرض'], ['i-snow', 'ضع الإنسولين في حقيبة اليد مبرّدًا دون تجميد، لا مع الأمتعة'], ['i-meter', 'افحص السكر بانتظام أثناء السفر'], ['i-juice', 'احمل وجبات خفيفة وسكرًا للطوارئ']]
  };
  const imgs = { ramadan: 'assets/img/ramadan.webp', hajj: 'assets/img/hajj.webp', travel: 'assets/img/travel.webp' };
  const items = [['i-snow', 'إنسولين في حافظة باردة', 1, 'يُحفظ باردًا بعيدًا عن الشمس، ولا يُجمّد أبدًا.'], ['i-candy', 'علبة حلويات كبيرة', 0, 'الحلويات بكميات كبيرة ترفع السكر. يكفي سكر بسيط للطوارئ.'], ['i-meter', 'جهاز القياس والشرائح', 1, 'لقياس السكر بانتظام.'], ['i-foot', 'حذاء جديد ضيّق', 0, 'الحذاء الضيق يجرح القدم. اختر حذاءً مريحًا ومجرّبًا.'], ['i-id', 'بطاقة تعريف بالمرض', 1, 'تساعد المسعفين وقت الطوارئ.'], ['i-juice', 'عصير أو تمر للطوارئ', 1, 'لعلاج هبوط السكر بسرعة.']];
  $('#items').innerHTML = items.map(it => `<div class="item"><svg class="icon"><use href="#${it[0]}"/></svg>${it[1]}</div>`).join('');
  let shownTab = '';
  function setTab(l) { if (l === shownTab) return; shownTab = l; $$('#ltabs .tab').forEach(b => b.classList.toggle('on', b.dataset.l === l)); $('#liveImg').src = imgs[l]; $('#tips').innerHTML = tips[l].map((t, i) => `<div class="tip" style="animation-delay:${i * 70}ms"><span class="ibox"><svg class="icon"><use href="#${t[0]}"/></svg></span>${t[1]}</div>`).join(''); }
  hooks[K(10)] = {
    enter() { shownTab = ''; },
    step(s) {
      setTab(['ramadan', 'hajj', 'travel'][Math.min(s, 2)]);
      const done = Math.max(0, s - 2);
      let packed = '';
      $$('#items .item').forEach((e, i) => { const it = items[i]; e.classList.toggle('cur', i === done && s >= 2); e.classList.toggle('ok', i < done && it[2] === 1); e.classList.toggle('no', i < done && it[2] === 0); if (i < done && it[2]) packed += `<span><svg class="icon"><use href="#${it[0]}"/></svg></span>`; });
      $('#packed').innerHTML = packed; $('#bagN').textContent = ar(items.slice(0, done).filter(i => i[2]).length);
      const fb = $('#bagFb'); $('#bagVote').classList.toggle('off', s < 2 || s >= 8);
      if (s < 2) fb.textContent = '';
      else if (done === 0) fb.innerHTML = '<b style="color:var(--warn)">الغرض المضيء:</b> هل تضعه في حقيبتك؟';
      else { const it = items[done - 1]; fb.innerHTML = it[2] ? `<b style="color:var(--good)">ضعه ✓</b> ${it[3]}` : `<b style="color:var(--bad)">لا تضعه ✗</b> ${it[3]}`; if (done === items.length) celebrate(); }
    }
  };
})();

/* ---------- 11 prevention ---------- */
hooks[K(11)] = { step(s) { $('#roadDone').setAttribute('stroke-dasharray', `${clamp((s - 1) / 5)} 1`); } };

/* ---------- confetti (drops) ---------- */
const cv = $('#confetti'), cx = cv.getContext('2d'); let parts = [], craf;
function celebrate() {
  if (reduce) return;
  cv.width = innerWidth; cv.height = innerHeight;
  const c = ['#FF5DB1', '#4FB3FF', '#FFD54F', '#2FD39A', '#fff'];
  for (let i = 0; i < 140; i++) parts.push({ x: innerWidth / 2, y: innerHeight * .45, vx: (Math.random() - .5) * 16, vy: -Math.random() * 16 - 4, s: 6 + Math.random() * 8, c: c[i % c.length], r: Math.random() * 6, life: 0, drop: Math.random() < .5 });
  cancelAnimationFrame(craf);
  (function loop() {
    cx.clearRect(0, 0, cv.width, cv.height);
    parts.forEach(p => { p.vy += .45; p.x += p.vx; p.y += p.vy; p.r += .1; p.life++;
      cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r); cx.fillStyle = p.c;
      if (p.drop) { cx.beginPath(); cx.moveTo(0, -p.s); cx.quadraticCurveTo(p.s * .8, 0, 0, p.s * .6); cx.quadraticCurveTo(-p.s * .8, 0, 0, -p.s); cx.fill(); } else cx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
      cx.restore(); });
    parts = parts.filter(p => p.y < cv.height + 40 && p.life < 220);
    if (parts.length) craf = requestAnimationFrame(loop); else cx.clearRect(0, 0, cv.width, cv.height);
  })();
}


/* ---------- added slides (found by id, so their numbers can move) ---------- */
const ix = id => slides.findIndex(s => s.id === id || s.dataset.pid === id); /* a slide merged into a group keeps its id on its part */

/* diabetic foot: nerves, vessels, the wound, then the protection */
const listStep = (sel, s) => $$(sel).forEach((l, i) => { l.classList.toggle('on', i < s); l.classList.toggle('cur', i === s - 1); });
hooks[ix('dfWhy')] = { step(s) { listStep('#dfChain li', s); $('#dfV').classList.toggle('hurt', s >= 3); } };

/* after a meal: the picture follows the four steps */
hooks[ix('eat')] = { step(s) { listStep('#eatL li', s); $('#eatFig').className = 'eatfig s' + s; if (reduce) $('#eatFig svg').pauseAnimations(); } };

/* A1c: the same red cell with more and more sugar stuck to it (count is illustrative) */
$$('#a1c .cell').forEach(c => { const n = +c.dataset.n; for (let i = 0; i < n; i++) {
  const a = i * 2.39996 + .6, q = Math.sqrt((i + .5) / n) * (n < 5 ? .62 : .9), u = q * Math.cos(a) * 41, v = q * Math.sin(a) * 27, w = -.5;
  c.insertAdjacentHTML('beforeend', `<i style="left:${50 + u * Math.cos(w) - v * Math.sin(w)}%;top:${50 + u * Math.sin(w) + v * Math.cos(w)}%;--r:${(i * 47) % 60 - 30}deg;--d:${i * 45}ms"></i>`); } });

/* case quiz: each clue repeats something taught just before; k = the clues that decide it */
const CASES = [
  { img: 'majed', n: 'ماجد، ٣٨ سنة', c: ['رياضي ووزنه طبيعي', 'خلال شهر: عطش شديد ونقص في الوزن', 'يحتاج إلى الإنسولين كل يوم'], k: [1, 2], a: 't1', h: 'النوع الأول', w: 'أعراض سريعة وإنسولين كل يوم. ويظهر في أي عمر، لا عند الأطفال فقط.' },
  { img: 'hind', n: 'هند، ٣١ سنة', c: ['كان سكرها طبيعيًا قبل الحمل', 'هي الآن حامل في الشهر السادس', 'لا تشعر بأي أعراض'], k: [0, 1], a: 'gd', h: 'سكري الحمل', w: 'بدأ أثناء الحمل، ويزول غالبًا بعد الولادة. وتبقى متابعة السكر مهمة.' },
  { img: 'reem', n: 'ريم، ١٦ سنة', c: ['وزنها زائد وحركتها قليلة', 'والدتها مصابة بالنوع الثاني', 'لا تشعر بأعراض، واكتُشف سكرها في فحص عادي'], k: [0, 1], a: 't2', h: 'النوع الثاني', w: 'زيادة الوزن وقلة الحركة والوراثة تزيد مقاومة الإنسولين، حتى عند الصغار.' },
  { img: 'nasser', n: 'أبو ناصر، ٥٠ سنة', c: ['ارتفع سكره ببطء خلال سنوات', 'جسمه ينتج الإنسولين', 'تحسّن سكره بالمشي والغذاء والحبوب'], k: [1, 2], a: 't2', h: 'النوع الثاني', w: 'الإنسولين موجود لكنه لا يكفي، والحركة والغذاء أساس العلاج.' }
];
hooks[ix('cases')] = { enter() { $('#csImg').dataset.k = ''; }, step(s) {
  const i = Math.floor(s / 2), open = s % 2 === 1, d = CASES[i], im = $('#csImg');
  if (im.dataset.k !== d.img) { im.dataset.k = d.img; im.innerHTML = `<img src="assets/img/case-${d.img}.webp" alt="">`; }
  $('#csDots').innerHTML = CASES.map((_, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('');
  $('#csName').textContent = d.n;
  $('#csClues').innerHTML = d.c.map((c, k) => `<li class="${open ? (d.k.includes(k) ? 'key' : 'dim') : ''}">${c}</li>`).join('');
  $$('#csOpts div').forEach(o => { const ok = o.classList[0] === d.a; o.className = o.classList[0] + (open ? ok ? ' ok' : ' dim' : ''); });
  const an = $('#csAns'); an.className = 'csans ' + d.a + (open ? ' on' : ''); an.innerHTML = `<b>${d.h}</b>${d.w}`;
  if (s === 7) celebrate();
} };

/* injection sites: one card and one place on the body per step, then where not to, then how to rotate */
(function sites() {
  const C = [260, 165], pts = [...Array(8)].map((_, i) => { const a = -Math.PI / 2 + i * Math.PI / 4; return [C[0] + 178 * Math.cos(a), C[1] + 112 * Math.sin(a)]; });
  $('#rClock').innerHTML = `<ellipse class="rcb" cx="${C[0]}" cy="${C[1]}" rx="178" ry="112"/><circle class="rcn" cx="${C[0]}" cy="${C[1]}" r="50"/><text x="${C[0]}" y="${C[1] - 2}">السرة</text><text class="s" x="${C[0]}" y="${C[1] + 22}">مسافة ٥ سم</text>` +
    pts.map(([x, y], i) => `<g class="rcp" transform="translate(${x} ${y})"><circle r="25"/><text y="9">${ar(i + 1)}</text></g>`).join('');
  let t; const dots = $$('#rClock .rcp');
  const light = n => dots.forEach((d, i) => { d.classList.toggle('on', i <= n); d.classList.toggle('cur', i === n); });
  hooks[ix('injSites')] = { step(s) {
    $$('#siteCards .sc').forEach((c, i) => c.classList.toggle('on', i === s));
    $$('#siteMap .zone').forEach(z => { const k = +z.dataset.z; z.classList.toggle('on', k <= s); z.classList.toggle('cur', k === s); });
    $('#siteMap .nozone').classList.toggle('on', s >= 5);
    clearInterval(t); light(-1);
    if (s === 6) { if (reduce) return light(7); let n = 0; light(0); t = setInterval(() => { n = (n + 1) % 10; light(Math.min(n, 7)); }, 750); }
  }, leave() { clearInterval(t); } };
})();

/* real photos: question, then answer */
const REAL = [
  ['cgm', 'ما هذا القرص الأبيض على الذراع؟', ['لصقة للجروح', 'حسّاس لقياس السكر', 'ساعة ذكية'], 1, ['حسّاس السكر المستمر', 'يُلصق على الذراع ويبقى من ١٠ إلى ١٤ يومًا، ثم يُستبدل.', 'تحته إبرة دقيقة جدًا تقيس السكر كل بضع دقائق، ليلًا ونهارًا.', 'يرسل القراءة إلى الجوال، وينبّه صاحبه إذا هبط سكره أو ارتفع.'], 'Thirunavukkarasye-Raveendran · CC BY 4.0', '50% 50%'],
  ['pens', 'تشبه الأقلام، لكنها لا تكتب. ما هي؟', ['أقلام تلوين', 'أقلام إنسولين', 'مقاييس حرارة'], 1, ['أقلام الإنسولين', 'فيها إنسولين جاهز. يدير المصاب الزر ليحدد جرعته، ثم يحقنها.', 'يركّب إبرة جديدة قصيرة ورفيعة لكل حقنة، فلا تؤلم كثيرًا.', 'في الصورة نوعان: سريع المفعول يؤخذ مع الوجبات، وأطول مفعولًا يغطي ساعات اليوم.'], 'Marius Vassnes · CC BY-SA 4.0', '50% 50%'],
  ['pump', 'جهاز صغير يلازم صاحبه. ما وظيفته؟', ['يضخ الإنسولين', 'يقيس ضغط الدم', 'يعدّ الخطوات'], 0, ['مضخة الإنسولين', 'جهاز بحجم الكف، يُحمل في الجيب أو على الحزام.', 'تعطي الإنسولين بكميات صغيرة طوال اليوم عبر أنبوب رفيع تحت الجلد، يُغيَّر موضعه كل يومين أو ثلاثة.', 'قبل الوجبة يضغط صاحبها زرًا ليأخذ جرعتها، فلا يحتاج إلى حقن متكرر.'], 'MallardTV · CC0', '50% 50%'],
  ['dates', 'هبط سكره، ومعه ٣ تمرات صغيرة. هل تكفي للبداية؟', ['نعم، تكفي', 'لا، يحتاج إلى ١٠'], 0, ['قاعدة ١٥ و١٥', '٣ تمرات صغيرة فيها نحو ١٥ غرامًا من السكر، ومثلها نصف كوب عصير.', 'يأكلها، وينتظر ١٥ دقيقة، ثم يقيس سكره.', 'إذا بقي أقل من ٧٠ يكرر، وإذا تحسّن يأكل وجبة خفيفة.'], 'Douglas P. Perkins · CC BY-SA 3.0', '50% 50%']
];
hooks[ix('realSee')] = { enter() { $('#rsImg').dataset.k = ''; }, step(s) {
  const i = Math.floor(s / 2), open = s % 2 === 1, d = REAL[i], im = $('#rsImg');
  if (im.dataset.k !== d[0]) { im.dataset.k = d[0]; im.innerHTML = `<img src="assets/img/real/${d[0]}.webp" alt="" style="object-position:${d[6]}">${d[5] ? `<span class="cr">${d[5]}</span>` : ''}`; }
  $('#rsDots').innerHTML = REAL.map((_, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('');
  $('#rsQ').textContent = d[1];
  $('#rsOpts').innerHTML = d[2].map((o, k) => `<div class="${open ? (k === d[3] ? 'ok' : 'dim') : ''}">${o}${open && k === d[3] ? '<svg class="icon"><use href="#i-check"/></svg>' : ''}</div>`).join('');
  $('#rsAns').innerHTML = `<b>${d[4][0]}</b><ul>${d[4].slice(1).map(x => `<li>${x}</li>`).join('')}</ul>`; $('#rsAns').classList.toggle('on', open);
  if (s === 7) celebrate();
} };

/* ---------- optional clicks: Next always works alone; a tap on an item jumps to its step or answers the question ---------- */
const on = (cond, v) => cond ? v : null;
const answer = (right, s) => right ? s + 1 : 'x';
const after = s => (el, i) => on(i + 1 > s, i + 1); /* card i opens at step i+1 */
const nextOnly = s => (el, i) => on(i === s, s + 1);
const TAPS = {
  [K(1)]: s => [['.stat', nextOnly(s)]],
  [ix('eat')]: s => [['#eatL li', (el, i) => on(i + 1 > s, i + 1)]],
  [ix('cases')]: s => s % 2 ? [] : [['#csOpts div', el => answer(el.classList[0] === CASES[s / 2].a, s)]],
  [ix('injSites')]: s => [['#siteMap .zone', el => +el.dataset.z], ['#siteMap .nozone', () => on(s !== 5, 5)]],
  [K(5)]: s => [['.pin', (el, i) => on(i + 1 !== s, i + 1)]],
  [K(6)]: s => s % 2 ? [['#gBands div', el => answer(el.classList[0] === METER[(s - 1) / 2][2], s)]] : [],
  [K(7)]: s => [...(s === 0 ? [['#hypoChips .chip', el => answer(el.dataset.ok === '1', 0)]] : [])],
  [K(8)]: s => [['.ocard', (el, i) => on(i + 1 !== s, i + 1)]],
  [ix('realSee')]: s => s % 2 ? [] : [['#rsOpts div', (el, i) => answer(i === REAL[s / 2][3], s)]],
  [ix('dfWhy')]: s => [['#dfChain li', (el, i) => on(i + 1 > s, i + 1)]],
  [K(9)]: s => [['.myth.cur .vote span', (el, i) => answer(i === (s === 2 || s === 6 ? 0 : 1), s)]],
  [K(10)]: s => [['#ltabs .tab', (el, i) => on(i !== s, i)], ...(s >= 2 && s < 8 ? [['#bagVote span', el => answer((el.dataset.v === '1') === [1, 0, 1, 0, 1, 1][s - 2] > 0, s)]] : [])]
};
function markTaps() {
  $$('[data-go],[data-wrong]').forEach(e => { delete e.dataset.go; delete e.dataset.wrong; });
  const G = GROUP[cur];
  const list = G ? G.parts.filter(p => step >= p.off && step <= p.off + p.n).map(p => [p.el, p.i, step - p.off, p.off]) : [[slides[cur], cur, step, 0]];
  list.forEach(([sl, idx, st, off]) => {
    const set = (el, v) => { if (v === 'x') el.dataset.wrong = ''; else if (v != null) el.dataset.go = +v + off; };
    $$('.tc,.cmpq,.cmpc,.a1,.hi,.fc,.factor,.stepn', sl).forEach(el => set(el, on(+el.dataset.step > st, +el.dataset.step)));
    $$('.tapstep', sl).forEach(el => set(el, +el.dataset.step));
    if (st === 0) $$('.sqo button', sl).forEach(el => set(el, el.dataset.ok ? 1 : 'x'));
    (TAPS[idx]?.(st) || []).forEach(([sel, f]) => $$(sel, sl).forEach((el, i) => set(el, f(el, i))));
  });
}
function goStep(n) { step = clamp(n, 0, stepsOf(cur)); applySteps(); ui(); }
stage.addEventListener('click', e => {
  const t = e.target.closest('[data-go],[data-wrong],[data-skip]'); if (!t || !slides[cur].contains(t)) return;
  if ('skip' in t.dataset) { if (pos() < SEQ.length - 1) show(SEQ[pos() + 1]); }
  else if ('go' in t.dataset) goStep(+t.dataset.go);
  else { t.classList.remove('nope'); void t.getBoundingClientRect(); t.classList.add('nope'); setTimeout(() => t.classList.remove('nope'), 900); toast('حاول مرة أخرى'); }
});

/* ---------- slide index: tap the title in the footer, or press M ---------- */
const ixEl = $('#index');
function toggleIndex(v = !ixEl.classList.contains('on')) {
  ixEl.classList.toggle('on', v); if (!v) return;
  $('#ixg').innerHTML = SEQ.map((i, k) => `${slides[i].dataset.chap ? `<h4>${slides[i].dataset.ctitle}</h4>` : ''}<button data-p="${k}" class="${i === cur ? 'cur' : ''}"><b>${ar(k + 1)}</b>${slides[i].dataset.title}</button>`).join('');
}
$('#ttl').onclick = () => toggleIndex(true); $('#ixClose').onclick = () => toggleIndex(false);
$('#ixg').onclick = e => { const b = e.target.closest('button'); if (b) { toggleIndex(false); show(SEQ[+b.dataset.p]); } };
window.DECK = { group: i => GROUP[i] && GROUP[i].parts.map(p => p.off), slides: slides.length, stepsOf, go(i, s) { show(i); step = s; applySteps(); ui(); }, index: toggleIndex, title: i => slides[i].dataset.title, note: i => $('template.note', slides[i])?.content.textContent.trim() || '', seq: SEQ };

/* ---------- start ---------- */
const h = parseInt(location.hash.slice(1)); slides[cur].classList.add('active');
show(SEQ[isNaN(h) ? 0 : clamp(h - 1, 0, SEQ.length - 1)]);
})();
