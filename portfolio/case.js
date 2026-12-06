(() => {
  const root = document.getElementById('case');
  const secs = [...document.querySelectorAll('main section[id]')];
  const items = [...document.querySelectorAll('.rail li')];
  let cur = 0;

  function mark(i) {
    cur = i;
    items.forEach((li, k) => li.classList.toggle('on', k <= i));
    root.classList.toggle('done', i === secs.length - 1);
  }
  mark(0);

  function update() {
    const mid = innerHeight / 2;
    let k = 0;
    secs.forEach((s, i) => { if (s.getBoundingClientRect().top <= mid) k = i; });
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) k = secs.length - 1;
    if (k !== cur) mark(k);
  }
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', update);
  update();

  const so = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('on'); so.unobserve(e.target); }
  }), { threshold: .5 });
  document.querySelectorAll('.step').forEach(s => so.observe(s));

  const fns = [...document.querySelectorAll('.fn')], desc = document.getElementById('flowdesc');
  if (fns.length && desc) {
    const flow = i => {
      fns.forEach((b, k) => { b.classList.toggle('on', k <= i); b.setAttribute('aria-pressed', k === i); });
      desc.textContent = fns[i].dataset.desc;
    };
    fns.forEach((b, i) => b.addEventListener('click', () => flow(i)));
    flow(0);
  }
})();

// Fixed path: teal fill follows scroll, the next branch appears at the end,
// and when embedded in the home page (iframe) navigation is handed to the parent so it can animate.
(() => {
  const bn = document.querySelector('.bn'), root = document.documentElement;
  function prog() {
    const h = root.scrollHeight - innerHeight, p = h > 0 ? Math.min(1, scrollY / h) : 1;
    root.style.setProperty('--fill', `calc(var(--jy) - 7vh - var(--r) + ${p} * (81vh - var(--jy)))`);
    if (bn) bn.classList.toggle('show', p > .92);
  }
  addEventListener('scroll', prog, { passive: true });
  addEventListener('resize', prog);
  prog();

  if (window.parent === window) return;
  const send = m => parent.postMessage(m, '*');
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (!a) return;
    const h = a.getAttribute('href');
    if (h === '../index.html#works') { e.preventDefault(); send({ nav: 'works' }); }
    else if (h === '../index.html') { e.preventDefault(); send({ nav: 'home' }); }
    else if (/^[\w-]+\.html$/.test(h)) { e.preventDefault(); send({ nav: 'project', slug: h.replace('.html', '') }); }
  });
  // scrolling back: only when the page was already resting at the top, so momentum does not trigger it
  let lastMoved = Date.now(), cd = 0;
  addEventListener('scroll', () => { if (scrollY > 0) lastMoved = Date.now(); }, { passive: true });
  const back = () => { if (Date.now() < cd) return; cd = Date.now() + 1200; send({ nav: 'works' }); };
  addEventListener('wheel', e => {
    if (e.deltaX < -30 && Math.abs(e.deltaX) > Math.abs(e.deltaY)) back();
    else if (e.deltaY < -30 && scrollY <= 0 && Date.now() - lastMoved > 500) back();
  }, { passive: true });
  let t0 = null;
  addEventListener('touchstart', e => { t0 = [e.touches[0].clientX, e.touches[0].clientY]; }, { passive: true });
  addEventListener('touchend', e => {
    if (!t0) return;
    const dx = e.changedTouches[0].clientX - t0[0], dy = e.changedTouches[0].clientY - t0[1]; t0 = null;
    if (dx > 70 && dx > Math.abs(dy)) back();
    else if (dy > 70 && scrollY <= 0 && Date.now() - lastMoved > 500) back();
  }, { passive: true });
  addEventListener('keydown', e => { if (e.key === 'Escape') back(); });
})();
