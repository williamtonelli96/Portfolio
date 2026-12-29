(() => {
  // Home (0,0) · Timeline right · Works below · project pages slide in to the right of Works.
  // Units are vw (x) and vh (y). Every move pans the whole world, so the lines of two pages meet at the seam.
  const world = document.getElementById('world');
  const pa = document.getElementById('pa'), pb = document.getElementById('pb');
  const POS = { home: [0, 0], timeline: [100, 0], works: [0, 100] };
  const PROJ = { 'nordic-bridge': 'work/nordic-bridge.html', aurora: 'work/aurora.html',
                 'scu-recensioni': 'work/scu-recensioni.html', 'comune-rivalta': 'work/comune-rivalta.html' };
  const MOVES = { home: { right: 'timeline', down: 'works' }, timeline: { left: 'home' }, works: { up: 'home' } };
  // Match the next project’s 24% entry to the centre of the exit button.
  function exitOffset() {
    const exit = frame(active).contentDocument?.querySelector('.en-next');
    if (!exit) return 65.7;
    const rect = exit.getBoundingClientRect();
    return 100 * (rect.top + rect.height / 2) / frame(active).clientHeight - 24;
  }
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const panels = [...document.querySelectorAll('.panel')];
  let active = pa, idle = pb, cur = 'home', busy = false, after = null, queued = null, timer = 0, cool = 0;

  const isProj = n => n in PROJ;
  const frame = p => p.querySelector('iframe');
  const place = (p, x, y) => { p.style.left = x + 'vw'; p.style.top = y + '%'; };
  const name = () => { const h = location.hash.slice(1); return (h in POS || h in PROJ) ? h : 'home'; };
  const setInert = () => panels.forEach(p => { p.inert = !(p.id === cur || (isProj(cur) && p === active)); });

  function pan(x, y, instant, then) {
    world.style.transition = instant ? 'none' : '';
    world.style.transform = `translate(${-x}vw, ${-y}%)`;
    if (instant) { world.offsetWidth; world.style.transition = ''; busy = false; return; }
    busy = true; after = then || null;
    clearTimeout(timer); timer = setTimeout(settle, reduce ? 50 : 1300);
  }
  function settle() {
    clearTimeout(timer);
    if (!busy) return;
    busy = false;
    const f = after; after = null; if (f) f();
    setInert();
    if (queued !== null) { const q = queued; queued = null; show(q); }
  }
  world.addEventListener('transitionend', e => { if (e.target === world && e.propertyName === 'transform') settle(); });

  function load(p, url, cb) {
    const f = frame(p);
    p.style.visibility = 'visible';
    if (f.dataset.url === url) { cb(); return; }
    f.dataset.url = url;
    let done = false; const fin = () => { if (!done) { done = true; cb(); } };
    f.onload = fin; f.src = url; setTimeout(fin, 1500);
  }
  // after a diagonal move the visible project is moved back to its home slot, without any visible jump
  function teleport() {
    world.style.transition = 'none';
    place(idle, 100, 100);
    world.style.transform = 'translate(-100vw, -100%)';
    world.offsetWidth; world.style.transition = '';
    [active, idle] = [idle, active];
    idle.style.visibility = 'hidden';
    frame(idle).dataset.url = ''; frame(idle).src = 'about:blank';
  }

  function toSlot() {
    world.style.transition = 'none';
    place(active, 100, 100);
    world.style.transform = 'translate(-100vw, -100%)';
    world.offsetWidth; world.style.transition = '';
  }

  function show(n, instant = false) {
    if (busy) { queued = n; return; }
    openBranch('');
    if (isProj(n)) {
      if (n === cur) return;
      busy = true;
      if (isProj(cur)) { // next project: diagonal slide
        const DY = exitOffset();
        place(idle, 200, 100 + DY);
        load(idle, PROJ[n], () => { cur = n; pan(200, 100 + DY, false, teleport); });
      } else if (cur === 'timeline') { // from Timeline: horizontal slide, then the page goes back to its home slot
        place(active, 200, 0);
        load(active, PROJ[n], () => { cur = n; setInert(); pan(200, 0, false, toSlot); });
      } else {            // from Works: slide to the slot
        place(active, 100, 100);
        load(active, PROJ[n], () => { cur = n; setInert(); pan(100, 100, instant); });
      }
    } else {
      cur = n; pan(POS[n][0], POS[n][1], instant);
    }
    if (instant) setInert();
  }
  const go = n => { cool = Date.now() + 1100; location.hash = n; };
  addEventListener('hashchange', () => show(name()));

  function move(dir) { const t = (MOVES[cur] || {})[dir]; if (t) go(t); }
  function innerScroll(dir) {
    // Let the mobile timeline and the list keep their own scroll gestures.
    if (cur === 'timeline') return dir === 'left' && document.getElementById('timeline').scrollLeft > 0;
    if (cur !== 'works') return false;
    const w = document.getElementById('works');
    return (dir === 'down' && w.scrollTop + w.clientHeight < w.scrollHeight - 2) || (dir === 'up' && w.scrollTop > 0);
  }
  addEventListener('wheel', e => {
    if (Date.now() < cool) return;
    const ax = Math.abs(e.deltaX), ay = Math.abs(e.deltaY);
    if (Math.max(ax, ay) < 30) return;
    const dir = ax > ay ? (e.deltaX > 0 ? 'right' : 'left') : (e.deltaY > 0 ? 'down' : 'up');
    if (!innerScroll(dir)) move(dir);
  }, { passive: true });
  let t0 = null;
  addEventListener('touchstart', e => {
    t0 = e.touches.length === 1 ? {
      x:e.touches[0].clientX, y:e.touches[0].clientY,
      insideList:innerScroll('up'), insideTimeline:innerScroll('left')
    } : null;
  }, { passive: true });
  addEventListener('touchend', e => {
    if (!t0 || Date.now() < cool) return;
    const start = t0;
    t0 = null;
    const dx = e.changedTouches[0].clientX - start.x, dy = e.changedTouches[0].clientY - start.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 70) return;
    const dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'right' : 'left') : (dy < 0 ? 'down' : 'up');
    if ((dir === 'up' && start.insideList) || (dir === 'left' && start.insideTimeline)) return;
    if (!innerScroll(dir)) move(dir);
  }, { passive: true });
  addEventListener('keydown', e => {
    if (e.target.closest && e.target.closest('canvas')) return;
    const d = { ArrowRight: 'right', ArrowLeft: 'left', ArrowDown: 'down', ArrowUp: 'up' }[e.key];
    if (d && Date.now() >= cool && !innerScroll(d)) move(d);
  });

  // messages from the project pages (they only see their own iframe, so they ask the parent to navigate)
  addEventListener('message', e => {
    const m = e.data;
    if (!m || !m.nav || ![pa, pb].some(p => frame(p).contentWindow === e.source)) return;
    if (m.nav === 'works') go('works');
    else if (m.nav === 'home') go('home');
    else if (m.nav === 'project' && m.slug in PROJ) go(m.slug);
  });

  // Timeline: hovering (or focusing, or tapping) a green node grows a branch to its project.
  function openBranch(id) {
    document.querySelectorAll('[data-br]').forEach(el => el.classList.toggle('show', el.dataset.br === id));
  }
  document.querySelectorAll('.node[data-b]').forEach(n =>
    ['mouseenter', 'focus', 'click'].forEach(ev => n.addEventListener(ev, () => openBranch(n.dataset.b))));
  document.getElementById('timeline').addEventListener('click', e => {
    if (!e.target.closest('.node, .brl')) openBranch('');
  });

  // Timeline lines are drawn in pixels so every corner has the same 8px radius.
  const tl = document.querySelector('.tl'), svg = tl.querySelector('svg');
  const PATHS = {
    north: [[14.7, 31.9], [90.6, 31.9]], south: [[14.4, 77.5], [90.3, 77.5]],
    main: [[5.25, 51.6], [11.05, 51.6], [16.7, 47.9], [62.5, 47.9], [78.4, 77.1], [82.9, 32.1]],
    aurora: [[31.6, 47.9], [31.6, 'J'], [100, 'J']], pnrr: [[62.5, 47.9], [62.5, 'J'], [100, 'J']],
    scu: [[78.4, 77.1], [78.4, 'J'], [100, 'J']], nordic: [[82.9, 32.1], [82.9, 'J'], [100, 'J']]
  };
  function rounded(pts, r) {
    let d = '';
    pts.forEach((b, i) => {
      if (i === 0) { d += `M${b[0]} ${b[1]}`; return; }
      if (i === pts.length - 1) { d += `L${b[0]} ${b[1]}`; return; }
      const a = pts[i - 1], c = pts[i + 1];
      const l1 = Math.hypot(b[0] - a[0], b[1] - a[1]), l2 = Math.hypot(c[0] - b[0], c[1] - b[1]);
      const k = Math.min(r, l1 / 2, l2 / 2);
      d += `L${b[0] + (a[0] - b[0]) / l1 * k} ${b[1] + (a[1] - b[1]) / l1 * k}` +
           `Q${b[0]} ${b[1]} ${b[0] + (c[0] - b[0]) / l2 * k} ${b[1] + (c[1] - b[1]) / l2 * k}`;
    });
    return d;
  }
  function drawTimeline() {
    const W = tl.clientWidth, H = tl.clientHeight;
    if (!W || !H) return;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.querySelectorAll('path[data-p]').forEach(el =>
      el.setAttribute('d', rounded(PATHS[el.dataset.p].map(([x, y]) => [x * W / 100, y === 'J' ? H * 0.24 + 1 : y * H / 100]), 8)));
  }
  new ResizeObserver(drawTimeline).observe(tl);
  drawTimeline();

  // Works: hovering a card lights its route to the exit line (the one that enters the project page)
  const worksEl = document.getElementById('works');
  document.querySelectorAll('.cards .card').forEach((c, i) => {
    const on = () => { worksEl.style.setProperty('--k', i); worksEl.classList.add('hov'); };
    const off = () => worksEl.classList.remove('hov');
    c.addEventListener('mouseenter', on); c.addEventListener('focus', on);
    c.addEventListener('mouseleave', off); c.addEventListener('blur', off);
  });

  document.querySelectorAll('.contacts-toggle').forEach(toggle => {
    const menu = toggle.parentElement;
    const close = () => toggle.setAttribute('aria-expanded', 'false');
    toggle.addEventListener('click', () => {
      toggle.setAttribute('aria-expanded', String(toggle.getAttribute('aria-expanded') !== 'true'));
    });
    document.addEventListener('click', e => { if (!toggle.contains(e.target)) close(); });
    document.addEventListener('focusin', e => { if (!menu.contains(e.target)) close(); });
    menu.addEventListener('keydown', e => {
      if (e.key === 'Escape') { close(); toggle.focus(); }
    });
    addEventListener('hashchange', close);
  });

  show(name(), true);
})();
