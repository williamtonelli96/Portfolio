(() => {
  // Bitmask per tile: Up=1, Right=2, Down=4, Left=8. This is the solved layout (5x5, row by row).
  const N = 5;
  const SOL = [6,12,4,6,8,  5,7,9,5,4,  5,7,14,11,9,  1,5,7,14,12,  2,9,1,1,1];
  const SRC = 12; // centre tile = source
  const TERMS = SOL.map((m, i) => i).filter(i => i !== SRC && (SOL[i] & (SOL[i] - 1)) === 0); // 8 squares
  const VEC = [[1, 0, -1], [2, 1, 0], [4, 0, 1], [8, -1, 0]];  // bit, dx, dy
  const NB  = [[1, 0, -1, 4], [2, 1, 0, 8], [4, 0, 1, 1], [8, -1, 0, 2]]; // bit, dc, dr, matching bit

  const cv = document.getElementById('puzzle'), ctx = cv.getContext('2d');
  const hero = document.getElementById('home');
  const countEl = document.getElementById('count'), levelsEl = document.getElementById('levels');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let rot = [], ang = [], seen = new Set(), solved = false;
  let focus = 0, hasFocus = false, size = 0, s = 0, raf = 0;

  const mask = i => { let m = SOL[i]; for (let k = 0; k < rot[i] % 4; k++) m = ((m << 1) | (m >> 3)) & 15; return m; };

  function compute() {
    const out = new Set([SRC]), q = [SRC];
    while (q.length) {
      const i = q.pop(), m = mask(i), c = i % N, r = (i / N) | 0;
      for (const [b, dc, dr, nb] of NB) {
        if (!(m & b)) continue;
        const nc = c + dc, nr = r + dr;
        if (nc < 0 || nc >= N || nr < 0 || nr >= N) continue;
        const j = nr * N + nc;
        if (!out.has(j) && (mask(j) & nb)) { out.add(j); q.push(j); }
      }
    }
    return out;
  }

  function update() {
    seen = compute();
    const n = TERMS.filter(i => seen.has(i)).length;
    solved = n === TERMS.length;
    const level = solved ? 'Strong' : n < 4 ? 'Weak' : 'Growing';
    countEl.textContent = `${n}/${TERMS.length} connected`;
    levelsEl.textContent = `${level} connection`;
    hero.classList.toggle('solved', solved);
  }

  let introFrame = 0;
  function stopIntro() {
    if (!introFrame) return;
    cancelAnimationFrame(introFrame);
    introFrame = 0;
    ang = rot.map(r => r * Math.PI / 2);
  }
  function shuffle() {
    stopIntro();
    do { rot = SOL.map(() => Math.floor(Math.random() * 4)); }
    while (TERMS.every(i => compute().has(i)));
    ang = rot.map(r => r * Math.PI / 2);
    update(); draw();
  }

  function draw(elapsed) {
    const cs = getComputedStyle(document.documentElement);
    const v = n => cs.getPropertyValue(n).trim();
    ctx.clearRect(0, 0, size, size);
    for (let i = 0; i < N * N; i++) {
      const x = (i % N) * s, y = ((i / N) | 0) * s;
      ctx.save();
      ctx.translate(x + s / 2, y + s / 2);
      if (elapsed !== undefined) {
        // A diagonal wave of quarter turns ends at the playable orientations.
        const delay = (i % N + Math.floor(i / N)) * 55;
        const t = Math.max(0, Math.min(1, (elapsed - delay) / 490));
        const angle = (t * t * (3 - 2 * t) - 1) * Math.PI / 2;
        const scale = 1 / (Math.cos(angle) - Math.sin(angle));
        ctx.rotate(angle);
        ctx.scale(scale, scale);
      }
      ctx.fillStyle = v('--tile'); ctx.fillRect(-s / 2, -s / 2, s, s);
      ctx.strokeStyle = v('--tile-line'); ctx.lineWidth = 1; ctx.strokeRect(.5 - s / 2, .5 - s / 2, s - 1, s - 1);
      const col = solved ? v('--solved') : (seen.has(i) ? v('--on') : v('--off'));
      ctx.rotate(ang[i]);
      pipe(SOL[i], col, i === SRC, v('--tile'));
      ctx.restore();
    }
    if (solved) {
      const c = (SRC % N + .5) * s, r = ((SRC / N | 0) + .5) * s;
      ctx.strokeStyle = v('--gold'); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(c, r, s * .4, 0, 7); ctx.stroke();
    }
    ctx.strokeStyle = solved ? v('--solved') : v('--gold'); ctx.lineWidth = 4; ctx.strokeRect(2, 2, size - 4, size - 4);
    if (hasFocus) {
      ctx.strokeStyle = v('--on'); ctx.lineWidth = 3;
      ctx.strokeRect((focus % N) * s + 3, ((focus / N) | 0) * s + 3, s - 6, s - 6);
    }
  }

  function pipe(m, col, isSrc, bg) {
    ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineCap = 'round'; ctx.lineWidth = s * .11;
    for (const [b, dx, dy] of VEC) if (m & b) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(dx * s / 2, dy * s / 2); ctx.stroke(); }
    if (isSrc) { ctx.fillRect(-s * .17, -s * .17, s * .34, s * .34); }
    else if ((m & (m - 1)) === 0) { // terminal: hollow square
      ctx.fillStyle = bg; ctx.lineWidth = s * .07;
      ctx.fillRect(-s * .14, -s * .14, s * .28, s * .28); ctx.strokeRect(-s * .14, -s * .14, s * .28, s * .28);
    } else { ctx.beginPath(); ctx.arc(0, 0, s * .065, 0, 7); ctx.fill(); }
  }

  function loop() {
    let busy = false;
    for (let i = 0; i < ang.length; i++) {
      const t = rot[i] * Math.PI / 2, d = t - ang[i];
      if (Math.abs(d) > .002) { ang[i] += reduce ? d : d * .28; busy = true; } else ang[i] = t;
    }
    draw();
    raf = busy ? requestAnimationFrame(loop) : 0;
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };

  function turn(i) { stopIntro(); rot[i]++; focus = i; update(); kick(); }

  cv.addEventListener('click', e => {
    const r = cv.getBoundingClientRect();
    const c = Math.floor((e.clientX - r.left) / r.width * N), row = Math.floor((e.clientY - r.top) / r.height * N);
    if (c >= 0 && c < N && row >= 0 && row < N) turn(row * N + c);
  });
  cv.addEventListener('keydown', e => {
    const c = focus % N, r = (focus / N) | 0;
    const move = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (move) { focus = Math.min(N - 1, Math.max(0, r + move[1])) * N + Math.min(N - 1, Math.max(0, c + move[0])); }
    else if (e.key === 'Enter' || e.key === ' ') turn(focus);
    else return;
    e.preventDefault(); draw();
  });
  cv.addEventListener('focus', () => { hasFocus = true; draw(); });
  cv.addEventListener('blur', () => { hasFocus = false; draw(); });
  document.getElementById('shuffle').addEventListener('click', shuffle);

  new ResizeObserver(() => {
    const dpr = window.devicePixelRatio || 1;
    size = cv.clientWidth; s = size / N;
    cv.width = cv.height = Math.round(size * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
    syncGrid();
  }).observe(cv);

  // Allinea la griglia di sfondo all'angolo in alto a sinistra del puzzle (coordinate di documento).
  function syncGrid() {
    let x = 0, y = 0, el = cv;
    while (el && !el.classList.contains('panel')) { x += el.offsetLeft; y += el.offsetTop; el = el.offsetParent; }
    const st = document.documentElement.style;
    st.setProperty('--gx', x + 'px');
    st.setProperty('--gy', y + 'px');
  }
  new ResizeObserver(syncGrid).observe(document.body);
  window.addEventListener('resize', syncGrid);
  window.addEventListener('load', syncGrid);
  if (document.fonts) document.fonts.ready.then(syncGrid);

  shuffle();
  if (!reduce && (!location.hash || location.hash === '#home')) {
    hero.classList.add('intro');
    const start = performance.now() + 670;
    function preview(now) {
      if (now - start >= 930 || hero.inert) {
        stopIntro();
        draw();
        return;
      }
      draw(now - start);
      introFrame = requestAnimationFrame(preview);
    }
    introFrame = requestAnimationFrame(preview);
    // Let keyboard and pointer users skip the reveal immediately.
    const finish = () => {
      hero.classList.remove('intro');
      stopIntro();
      draw();
    };
    hero.addEventListener('pointerdown', finish, {once:true});
    hero.addEventListener('focusin', finish, {once:true});
    window.addEventListener('hashchange', finish, {once:true});
  }
})();
