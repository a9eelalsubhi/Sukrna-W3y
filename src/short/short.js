(function () {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const stage = $('#stage'), slides = $$('.slide');
  let cur = 0;
  function fit() { const k = Math.min(innerWidth / 1080, innerHeight / 1920); stage.style.transform = `translate(-50%,-50%) scale(${k})`; }
  fit(); addEventListener('resize', fit);
  // footer dots
  $$('.ft .dots').forEach(d => d.innerHTML = slides.map(() => '<i></i>').join(''));
  function show(i) {
    cur = (i + slides.length) % slides.length;
    slides.forEach((s, k) => s.classList.toggle('on', k === cur));
    $$('.slide.on .ft .dots i').forEach((d, k) => d.classList.toggle('on', k === cur));
    history.replaceState(null, '', '#' + (cur + 1));
  }
  function reset(s) { s.querySelectorAll('.quiz').forEach(q => { q.classList.remove('done'); q.querySelectorAll('.op').forEach(o => o.classList.remove('ok', 'no')); }); s.querySelectorAll('.myth').forEach(m => m.classList.remove('flip')); }
  const next = () => { if (cur === slides.length - 1) { slides.forEach(reset); show(0); } else show(cur + 1); };
  const prev = () => show(cur - 1);
  $$('.ft .nx').forEach(b => b.addEventListener('click', next));
  $$('.ft .pv').forEach(b => b.addEventListener('click', prev));
  addEventListener('keydown', e => {
    if (['ArrowLeft', 'Space', 'PageDown', 'Enter', 'ArrowDown'].includes(e.code)) { e.preventDefault(); next(); }
    else if (['ArrowRight', 'PageUp', 'ArrowUp', 'Backspace'].includes(e.code)) { e.preventDefault(); prev(); }
    else if (e.code === 'KeyF') document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {});
    else if (e.code === 'Home') show(0);
  });
  // swipe
  let sx = null;
  addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
  addEventListener('touchend', e => { if (sx == null) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 80) dx < 0 ? next() : prev(); sx = null; });
  // tap questions: every option answers; data-ok marks the right one (a quiz with data-all="1" accepts any option)
  $$('.quiz').forEach(q => q.querySelectorAll('.op').forEach(o => o.addEventListener('click', () => {
    if (q.classList.contains('done')) return;
    q.classList.add('done');
    q.querySelectorAll('.op').forEach(x => { if (x.dataset.ok != null || q.dataset.all) x.classList.add('ok'); });
    if (o.dataset.ok == null && !q.dataset.all) o.classList.add('no');
  })));
  $$('.myth').forEach(m => m.addEventListener('click', () => m.classList.toggle('flip')));
  const h = parseInt(location.hash.slice(1)); show(h > 0 ? h - 1 : 0);
})();
