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
  const port = vw / vh < .85; document.body.classList.toggle('portrait', port);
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
SEQ.forEach(() => { prog.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 14 18"><path d="M7 0s7 7.6 7 11a7 7 0 0 1-14 0C0 7.6 7 0 7 0z"/></svg>'); });
const hooks = {};
const K = n => slides.findIndex(s => s.dataset.orig == n); /* original slide number -> current index */
const chapOf = i => { for (; i >= 0; i--) if (slides[i].dataset.chap) return slides[i]; return null; };
const stepsOf = i => +(slides[i].dataset.steps || 0);
function applySteps() {
  $$('.reveal[data-step]', slides[cur]).forEach(el => el.classList.toggle('shown', +el.dataset.step <= step));
  hooks[cur]?.step?.(step); markTaps();
}
function show(i, atEnd = false) {
  slides[cur].classList.remove('active'); hooks[cur]?.leave?.();
  cur = SEQ.includes(i) ? i : SEQ[0]; step = atEnd ? stepsOf(cur) : 0;
  slides[cur].classList.add('active'); hooks[cur]?.enter?.();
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
  $('#ttl').innerHTML = `<svg class="icon"><path d="M4 6h16M4 12h16M4 18h10"/></svg><b>${ar(pos() + 1)}</b>/ ${ar(SEQ.length)} · ${!slides[cur].dataset.chap && cur < slides.length - 1 && chapOf(cur) ? chapOf(cur).dataset.title + ' · ' : ''}${slides[cur].dataset.title}`;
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
function updateNotes() { const n = $('template.note', slides[cur]); $('#notesT').textContent = `نص المتحدث · ${!slides[cur].dataset.chap && cur < slides.length - 1 && chapOf(cur) ? chapOf(cur).dataset.title + ' · ' : ''}${slides[cur].dataset.title}`; $('#notesB').textContent = n ? n.content.textContent.trim() : ''; }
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

/* ---------- 2 insulin key scene ---------- */
(function keyScene() {
  const svg = $('#keyScene'), NS = 'http://www.w3.org/2000/svg';
  const el = (n, a, p = svg) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); p.appendChild(e); return e; };
  const g0 = el('g', {});
  el('rect', { x: 0, y: 40, width: 800, height: 150, fill: '#7A1E3E', opacity: .55 }, g0);
  el('rect', { x: 0, y: 40, width: 800, height: 10, fill: '#B03060', opacity: .6 }, g0);
  el('rect', { x: 0, y: 180, width: 800, height: 10, fill: '#B03060', opacity: .6 }, g0);
  const lab = (x, y, t, fs = 18, c = '#fff', p = svg) => { const e = el('text', { x, y, 'text-anchor': 'middle', 'font-size': fs, fill: c, 'font-weight': 700, 'font-family': 'Thmanyah Sans, Tahoma' }, p); e.textContent = t; return e; };
  lab(720, 30, 'الدم', 18, '#FFB3C8');
  const pg = el('g', { transform: 'translate(40 250)' });
  const pin = el('g', { transform: 'translate(-6 -40) scale(.5)' }, pg);
  el('path', { d: PANC_OUT, fill: 'none', stroke: '#4FB3FF', 'stroke-width': 11, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, pin);
  el('path', { d: PANC_DUO, fill: 'none', stroke: '#4FB3FF', 'stroke-width': 11, 'stroke-linecap': 'round' }, pin);
  lab(110, 176, 'البنكرياس', 18, '#AEB7DA', pg);
  const cross = el('g', { opacity: 0 }, pg); el('path', { d: 'M40 20l120 100M160 20L40 120', stroke: '#FF5A6E', 'stroke-width': 8, 'stroke-linecap': 'round' }, cross);
  const immune = el('g', { opacity: 0 }, pg);
  [[30, 10], [170, 30], [100, 120]].forEach(([x, y]) => { const c = el('g', { transform: `translate(${x} ${y})` }, immune); el('circle', { r: 14, fill: '#FFD54F' }, c); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; el('line', { x1: 14 * Math.cos(a), y1: 14 * Math.sin(a), x2: 22 * Math.cos(a), y2: 22 * Math.sin(a), stroke: '#FFD54F', 'stroke-width': 4, 'stroke-linecap': 'round' }, c); } });
  const cg = el('g', { transform: 'translate(560 380)' });
  const cellC = el('circle', { r: 130, fill: 'rgba(79,179,255,.10)', stroke: '#4FB3FF', 'stroke-width': 5 }, cg);
  el('circle', { r: 40, cx: 30, cy: 30, fill: 'rgba(204,51,139,.35)' }, cg);
  const energy = lab(0, 100, 'طاقة: ٠', 20, '#fff', cg);
  lab(0, 156, 'خلية الجسم', 18, '#AEB7DA', cg);
  const door = el('g', { transform: 'translate(560 252)' });
  const lockBody = el('rect', { x: -26, y: -22, width: 52, height: 44, rx: 10, fill: '#FFD54F' }, door);
  const shackle = el('path', { d: 'M-14 -22v-12a14 14 0 0 1 28 0v12', fill: 'none', stroke: '#FFD54F', 'stroke-width': 8 }, door);
  el('circle', { r: 6, fill: '#1B1F5E' }, door);
  const rust = el('g', { opacity: 0 }, door); [[-14, 10], [10, -8], [16, 12], [-8, -12]].forEach(([x, y]) => el('circle', { cx: x, cy: y, r: 6, fill: '#B36B2E' }, rust));
  const glu = [], keys = []; const gLayer = el('g', {}), kLayer = el('g', {});
  function sugar() { const g = el('g', {}, gLayer); el('rect', { x: -9, y: -9, width: 18, height: 18, rx: 4, fill: '#fff' }, g); el('rect', { x: -9, y: -9, width: 18, height: 6, rx: 3, fill: '#FFC2E3' }, g); return { g, x: -20 - Math.random() * 200, y: 70 + Math.random() * 90, vx: 3 + Math.random() * 2, state: 'flow' }; }
  function key() { const g = el('g', {}, kLayer); el('circle', { r: 9, fill: 'none', stroke: '#4FB3FF', 'stroke-width': 5 }, g); el('path', { d: 'M9 0h22M24 0v7M31 0v6', stroke: '#4FB3FF', 'stroke-width': 5, 'stroke-linecap': 'round' }, g); return { g, x: 230, y: 300, t: 0 }; }
  const texts = {
    normal: '<b>الجسم السليم:</b> يرتفع السكر بعد الأكل، فيفرز البنكرياس الإنسولين (المفتاح)، فيفتح باب الخلية ويتحول الجلوكوز إلى طاقة. والزائد يخزّنه الكبد.',
    t1: '<b>النوع الأول:</b> يهاجم جهاز المناعة خلايا البنكرياس، فلا يوجد إنسولين. تبقى الأبواب مغلقة، ويتراكم السكر في الدم، ولا تجد الخلية طاقتها.',
    t2: '<b>النوع الثاني:</b> الإنسولين موجود، لكن القفل لا يستجيب له جيدًا، وهذا ما يسمى مقاومة الإنسولين. فيدخل جزء قليل ويبقى أغلب السكر في الدم.'
  };
  let mode = 'normal', raf, last = 0, spawn = 0, kspawn = 0, en = 0, open = 0;
  function setMode(m) {
    mode = m; $$('.mode').forEach(b => b.classList.toggle('on', b.dataset.mode === m)); $('#keyExplain').innerHTML = texts[m];
    cross.setAttribute('opacity', m === 't1' ? 1 : 0); immune.setAttribute('opacity', m === 't1' ? 1 : 0); rust.setAttribute('opacity', m === 't2' ? 1 : 0);
    glu.splice(0).forEach(s => s.g.remove()); keys.splice(0).forEach(k => k.g.remove()); en = 0;
  }
  function tick(n) {
    const dt = Math.min(50, n - (last || n)); last = n; spawn += dt; kspawn += dt;
    if (spawn > 260 && glu.length < (mode === 'normal' ? 26 : 60)) { glu.push(sugar()); spawn = 0; }
    if (mode !== 't1' && kspawn > (mode === 'normal' ? 700 : 1600) && keys.length < 3) { keys.push(key()); kspawn = 0; }
    keys.forEach(k => { k.t += dt / 1400; const p = ease(clamp(k.t)); k.x = 230 + 300 * p; k.y = 300 - 50 * Math.sin(p * Math.PI) - 48 * p; k.g.setAttribute('transform', `translate(${k.x} ${k.y})`); if (k.t >= 1) { open = mode === 't2' ? 500 : 1800; k.g.remove(); k.dead = 1; } });
    for (let i = keys.length - 1; i >= 0; i--) if (keys[i].dead) keys.splice(i, 1);
    open = Math.max(0, open - dt);
    shackle.setAttribute('transform', open > 0 && mode !== 't1' ? 'translate(0 -10) rotate(-20 14 -22)' : '');
    lockBody.setAttribute('fill', open > 0 ? '#2FD39A' : '#FFD54F');
    glu.forEach(s => {
      if (s.state === 'flow') { s.x += s.vx * dt / 16;
        if (s.x > 520 && s.x < 620 && open > 0 && !s.tried) { s.tried = 1; if (mode === 'normal' || Math.random() < .3) s.state = 'in'; }
        if (s.x > 820) { s.x = -20; s.tried = 0; } }
      else { s.y += 3.2 * dt / 16; s.x += (560 - s.x) * .08; if (s.y > 360) { s.g.remove(); s.dead = 1; en++; } }
      s.g.setAttribute('transform', `translate(${s.x} ${s.y})`);
    });
    for (let i = glu.length - 1; i >= 0; i--) if (glu[i].dead) glu.splice(i, 1);
    energy.textContent = 'طاقة: ' + ar(en); cellC.setAttribute('fill', `rgba(79,179,255,${.08 + Math.min(.3, en * .01)})`);
    raf = requestAnimationFrame(tick);
  }
  hooks[K(2)] = {
    enter() { setMode('normal'); cancelAnimationFrame(raf); last = 0; raf = requestAnimationFrame(tick); },
    leave() { cancelAnimationFrame(raf); },
    step(s) { const m = ['normal', 't1', 't2'][s]; if (m !== mode) setMode(m); }
  };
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

/* ---------- 6 glucose meter: show reading, then reveal ---------- */
(function meter() {
  const cfg = {
    fast: { min: 40, max: 250, unit: 'mg/dL', tag: 'صائم ٨ ساعات', bands: [[40, 70, 'هبوط', 'var(--sky)', 'هبوط، أقل من ٧٠: طبّق قاعدة ١٥ في ١٥'], [70, 100, 'طبيعي', 'var(--good)', 'طبيعي: من ٧٠ إلى ٩٩'], [100, 126, 'ما قبل السكري', 'var(--warn)', 'ما قبل السكري: ١٠٠–١٢٥'], [126, 251, 'سكري', 'var(--bad)', 'سكري: ١٢٦ فأكثر']] },
    post: { min: 60, max: 320, unit: 'mg/dL', tag: 'بعد ساعتين من المحلول', bands: [[60, 140, 'طبيعي', 'var(--good)', 'طبيعي: أقل من ١٤٠'], [140, 200, 'ما قبل السكري', 'var(--warn)', 'ما قبل السكري: ١٤٠–١٩٩'], [200, 321, 'سكري', 'var(--bad)', 'سكري: ٢٠٠ فأكثر']] },
    a1c: { min: 4, max: 10, unit: '% HbA1c', tag: 'متوسط ٢–٣ أشهر', bands: [[4, 5.7, 'طبيعي', 'var(--good)', 'طبيعي: أقل من ٥٫٧٪'], [5.7, 6.5, 'ما قبل السكري', 'var(--warn)', 'ما قبل السكري: ٥٫٧–٦٫٤٪'], [6.5, 10.01, 'سكري', 'var(--bad)', 'سكري: ٦٫٥٪ فأكثر']] }
  };
  const rounds = [['fast', 92], ['post', 168], ['a1c', 6.9], ['fast', 62]];
  function draw(t) {
    const c = cfg[t];
    $$('#gTabs .tab').forEach(x => x.classList.toggle('on', x.dataset.t === t));
    $('#gBar').innerHTML = c.bands.map(b => `<span style="flex:${Math.min(b[1], c.max) - b[0]};background:${b[3]}"></span>`).join('');
    $('#gTicks').innerHTML = c.bands.slice(0, -1).map(b => `<span style="left:${(b[1] - c.min) / (c.max - c.min) * 100}%">${b[1]}</span>`).join('');
    $('#gLegend').classList.toggle('four', c.bands.length === 4);
    $('#gLegend').innerHTML = c.bands.map(b => `<div style="border-color:${b[3]}"><b style="color:${b[3]}">${b[2]}</b>${b[2] === 'هبوط' ? 'أقل من ٧٠' : b[4].split(': ')[1]}</div>`).join('');
    $('#gUnit').textContent = c.unit; $('#gTag').textContent = c.tag;
  }
  function setRound(i, reveal) {
    const [t, v] = rounds[i], c = cfg[t]; draw(t);
    $('#gVal').textContent = t === 'a1c' ? v.toFixed(1) : v;
    const vd = $('#gVerdict'), mk = $('#gMark');
    $('#gRound').innerHTML = `<div class="rd">${rounds.map((_, k) => `<i class="${k <= i ? 'on' : ''}">${ar(k + 1)}</i>`).join('')}<span style="margin-inline-start:8px">${reveal ? 'الجواب الصحيح' : 'ما تصنيف هذه القراءة؟'}</span></div>`;
    if (!reveal) { vd.innerHTML = 'صوّت قبل أن يظهر الجواب'; vd.style.background = 'rgba(255,255,255,.08)'; vd.style.border = '1px dashed rgba(255,255,255,.3)'; mk.style.display = 'none'; return; }
    const b = c.bands.find(b => v >= b[0] && v < b[1]);
    vd.innerHTML = `<svg class="icon"><use href="#i-drop"/></svg>${b[4]}`; vd.style.background = `color-mix(in srgb, ${b[3]} 22%, transparent)`; vd.style.border = `1px solid ${b[3]}`;
    mk.style.display = 'block'; mk.style.left = `${(v - c.min) / (c.max - c.min) * 100}%`;
  }
  function reset() { draw('fast'); $('#gVal').textContent = '--'; $('#gTag').textContent = 'جاهز'; $('#gVerdict').innerHTML = 'القراءة الأولى بعد قليل'; $('#gVerdict').style.cssText = 'background:rgba(255,255,255,.06)'; $('#gMark').style.display = 'none'; $('#gRound').innerHTML = ''; }
  hooks[K(6)] = { enter: reset, step(s) { if (s === 0) return reset(); setRound(Math.floor((s - 1) / 2), (s - 1) % 2 === 1); } };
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
hooks[K(11)] = { step(s) { $('#roadDone').setAttribute('stroke-dasharray', `${s / 5} 1`); } };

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
const ix = id => slides.indexOf(document.getElementById(id));

/* prediabetes: the good road draws on the last step */
hooks[ix('preDm')] = { step(s) { $('#fkGood').setAttribute('stroke-dasharray', s >= 3 ? '1 1' : '0 1'); } };

/* diabetic foot: nerves, vessels, the wound, then the protection */
const listStep = (sel, s) => $$(sel).forEach((l, i) => { l.classList.toggle('on', i < s); l.classList.toggle('cur', i === s - 1); });
hooks[ix('dfWhy')] = { step(s) { listStep('#dfChain li', s); $('#dfV').classList.toggle('hurt', s >= 3); } };

/* after a meal: the picture follows the four steps */
hooks[ix('eat')] = { step(s) { listStep('#eatL li', s); $('#eatFig').className = 'eatfig s' + s; if (reduce) $('#eatFig svg').pauseAnimations(); } };

/* A1c: the same red cell with more and more sugar stuck to it (count is illustrative) */
$$('#a1c .cell').forEach(c => { const n = +c.dataset.n; for (let i = 0; i < n; i++) {
  const a = i * 2.39996 + .6, q = Math.sqrt((i + .5) / n) * (n < 5 ? .62 : .9), u = q * Math.cos(a) * 41, v = q * Math.sin(a) * 27, w = -.5;
  c.insertAdjacentHTML('beforeend', `<i style="left:${50 + u * Math.cos(w) - v * Math.sin(w)}%;top:${50 + u * Math.sin(w) + v * Math.cos(w)}%;--r:${(i * 47) % 60 - 30}deg;--d:${i * 45}ms"></i>`); } });

/* case quiz: each case has a misleading clue; k = the clues that decide it */
const CASES = [
  { img: 'reem', n: 'ريم، ١٦ سنة', c: ['وزنها زائد، ووالدتها مصابة بالسكري', 'أصبح جلد رقبتها داكنًا وسميكًا', 'لا تشعر بشيء، واكتُشف سكرها في فحص روتيني', 'لا توجد أجسام مضادة في تحليلها'], k: [1, 3], a: 't2', h: 'النوع الثاني', w: 'صغر العمر لا يعني النوع الأول دائمًا. الجلد الداكن في الرقبة علامة على مقاومة الإنسولين.' },
  { img: 'majed', n: 'ماجد، ٣٨ سنة', c: ['نحيف ويمارس الرياضة بانتظام', 'فقد ٨ كجم خلال شهر، مع عطش شديد', 'لم تنفعه حبوب السكري', 'ظهرت أجسام مضادة في تحليله'], k: [1, 3], a: 't1', h: 'النوع الأول', w: 'قد يبدأ النوع الأول بعد الثلاثين. الأجسام المضادة تعني أن جهاز المناعة يهاجم البنكرياس.' },
  { img: 'hind', n: 'هند، ٣١ سنة', c: ['حامل في الأسبوع الثامن', 'سكر الصائم ١٣٢، والتراكمي ٦٫٩٪', 'والداها مصابان بالنوع الثاني', 'لم تفحص سكرها قبل الحمل'], k: [0, 1], a: 't2', h: 'النوع الثاني', w: 'سكري الحمل يظهر غالبًا في منتصف الحمل. هذه الأرقام في بدايته تدل على سكري سبق الحمل.' },
  { img: 'nasser', n: 'أبو ناصر، ٥٠ سنة', c: ['لا يشعر بأي أعراض', 'والده مصاب بالنوع الثاني', 'سكر الصائم ١١٨', 'السكر التراكمي ٦٫١٪'], k: [2, 3], a: 'pr', h: 'ما قبل السكري', w: 'أعلى من الطبيعي، وأقل من حد السكري. هذه أفضل فرصة للوقاية.' }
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
  ['cgm', 'ما هذا القرص الأبيض على الذراع؟', ['لصقة للجروح', 'حسّاس لقياس السكر', 'ساعة ذكية'], 1, 'يقيس السكر على مدار اليوم ويرسل القراءة إلى الجوال، ويقلل الحاجة إلى وخز الإصبع.', 'Thirunavukkarasye-Raveendran · CC BY 4.0', '50% 50%'],
  ['pens', 'تشبه الأقلام، لكنها لا تكتب. ما هي؟', ['أقلام تلوين', 'أقلام إنسولين', 'مقاييس حرارة'], 1, 'يحدد المصاب جرعته بتدوير القلم، ثم يحقنها بإبرة قصيرة ورفيعة.', 'Marius Vassnes · CC BY-SA 4.0', '50% 50%'],
  ['pump', 'جهاز صغير يلازم صاحبه. ما وظيفته؟', ['يضخ الإنسولين', 'يقيس ضغط الدم', 'يعدّ الخطوات'], 0, 'مضخة تعطي الإنسولين باستمرار عبر أنبوب رفيع تحت الجلد، وتغني عن الحقن المتكرر.', 'MallardTV · CC0', '50% 50%'],
  ['dates', 'هبط سكره، ومعه ٣ تمرات صغيرة. هل تكفي للبداية؟', ['نعم، تكفي', 'لا، يحتاج إلى ١٠'], 0, 'فيها نحو ١٥ غرامًا من السكر. يأكلها، وينتظر ١٥ دقيقة، ثم يقيس سكره.', 'Douglas P. Perkins · CC BY-SA 3.0', '50% 50%']
];
hooks[ix('realSee')] = { enter() { $('#rsImg').dataset.k = ''; }, step(s) {
  const i = Math.floor(s / 2), open = s % 2 === 1, d = REAL[i], im = $('#rsImg');
  if (im.dataset.k !== d[0]) { im.dataset.k = d[0]; im.innerHTML = `<img src="assets/img/real/${d[0]}.webp" alt="" style="object-position:${d[6]}">${d[5] ? `<span class="cr">${d[5]}</span>` : ''}`; }
  $('#rsDots').innerHTML = REAL.map((_, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('');
  $('#rsQ').textContent = d[1];
  $('#rsOpts').innerHTML = d[2].map((o, k) => `<div class="${open ? (k === d[3] ? 'ok' : 'dim') : ''}">${o}${open && k === d[3] ? '<svg class="icon"><use href="#i-check"/></svg>' : ''}</div>`).join('');
  $('#rsAns').textContent = d[4]; $('#rsAns').classList.toggle('on', open);
  if (s === 7) celebrate();
} };

/* ---------- optional clicks: Next always works alone; a tap on an item jumps to its step or answers the question ---------- */
const on = (cond, v) => cond ? v : null;
const answer = (right, s) => right ? s + 1 : 'x';
const after = s => (el, i) => on(i + 1 > s, i + 1); /* card i opens at step i+1 */
const nextOnly = s => (el, i) => on(i === s, s + 1);
const meterBand = s => { const v = [92, 168, 6.9, 62][(s - 1) / 2], t = ['fast', 'post', 'a1c', 'fast'][(s - 1) / 2]; return ({ fast: ['هبوط', 'طبيعي', 'ما قبل السكري', 'سكري'], post: ['طبيعي', 'ما قبل السكري', 'سكري'], a1c: ['طبيعي', 'ما قبل السكري', 'سكري'] })[t].indexOf({ 92: 'طبيعي', 168: 'ما قبل السكري', 6.9: 'سكري', 62: 'هبوط' }[v]); };
const TAPS = {
  [K(1)]: s => [['.stat', nextOnly(s)]],
  [K(2)]: s => [['.mode', (el, i) => on(i !== s, i)]],
  [ix('eat')]: s => [['#eatL li', (el, i) => on(i + 1 > s, i + 1)]],
  [ix('cases')]: s => s % 2 ? [] : [['#csOpts div', el => answer(el.classList[0] === CASES[s / 2].a, s)]],
  [ix('injSites')]: s => [['#siteMap .zone', el => +el.dataset.z], ['#siteMap .nozone', () => on(s !== 5, 5)]],
  [K(5)]: s => [['.pin', (el, i) => on(i + 1 !== s, i + 1)]],
  [K(6)]: s => [['#gTabs .tab', (el, i) => [1, 3, 5][i]], ...(s % 2 ? [['#gLegend div', (el, i) => answer(i === meterBand(s), s)]] : [])],
  [ix('preDm')]: s => [['.pn2', () => 1], ['.preq', () => 2], ['.fork', () => on(s < 3, 3)]],
  [K(7)]: s => [...(s === 0 ? [['#hypoChips .chip', el => answer(el.dataset.ok === '1', 0)]] : [])],
  [K(8)]: s => [['.ocard', (el, i) => on(i + 1 !== s, i + 1)]],
  [ix('realSee')]: s => s % 2 ? [] : [['#rsOpts div', (el, i) => answer(i === REAL[s / 2][3], s)]],
  [ix('dfWhy')]: s => [['#dfChain li', (el, i) => on(i + 1 > s, i + 1)]],
  [K(9)]: s => [['.myth.cur .vote span', (el, i) => answer(i === (s === 2 || s === 6 ? 0 : 1), s)]],
  [K(10)]: s => [['#ltabs .tab', (el, i) => on(i !== s, i)], ...(s >= 2 && s < 8 ? [['#bagVote span', el => answer((el.dataset.v === '1') === [1, 0, 1, 0, 1, 1][s - 2] > 0, s)]] : [])]
};
function markTaps() {
  $$('[data-go],[data-wrong]').forEach(e => { delete e.dataset.go; delete e.dataset.wrong; });
  const sl = slides[cur], set = (el, v) => { if (v === 'x') el.dataset.wrong = ''; else if (v != null) el.dataset.go = v; };
  $$('.tc,.cmpq,.cmpc,.a1,.hi,.fc,.factor,.stepn', sl).forEach(el => set(el, on(+el.dataset.step > step, +el.dataset.step)));
  (TAPS[cur]?.(step) || []).forEach(([sel, f]) => $$(sel, sl).forEach((el, i) => set(el, f(el, i))));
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
  $('#ixg').innerHTML = SEQ.map((i, k) => `<button data-p="${k}" class="${i === cur ? 'cur' : ''}${slides[i].dataset.chap ? ' ch' : ''}"><b>${ar(k + 1)}</b>${slides[i].dataset.title}</button>`).join('');
}
$('#ttl').onclick = () => toggleIndex(true); $('#ixClose').onclick = () => toggleIndex(false);
$('#ixg').onclick = e => { const b = e.target.closest('button'); if (b) { toggleIndex(false); show(SEQ[+b.dataset.p]); } };
window.DECK = { slides: slides.length, stepsOf, go(i, s) { show(i); step = s; applySteps(); ui(); }, index: toggleIndex, title: i => slides[i].dataset.title, note: i => $('template.note', slides[i])?.content.textContent.trim() || '', seq: SEQ };

/* ---------- start ---------- */
const h = parseInt(location.hash.slice(1)); slides[cur].classList.add('active');
show(SEQ[isNaN(h) ? 0 : clamp(h - 1, 0, SEQ.length - 1)]);
})();
