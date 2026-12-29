(() => {
  setupCaseMenu('.nordic-bridge .contact-toggle', 600);
  const root = document.getElementById('case');
  const secs = [...document.querySelectorAll('main section[id]')];
  const items = [...document.querySelectorAll('.rail li')];
  const rail = document.querySelector('.nordic-bridge .rail');
  const compact = rail && matchMedia('(max-width: 900.98px)');
  let cur = 0;

  if (rail) {
    const expand = rail.querySelector('.rail-expand');
    const list = rail.querySelector('ol');
    function setExpanded(open) {
      rail.classList.toggle('is-expanded', open);
      expand.hidden = !compact.matches;
      expand.setAttribute('aria-expanded', String(open));
      list.inert = compact.matches && !open;
    }
    setExpanded(false);
    compact.addEventListener('change', () => setExpanded(false));
    expand.addEventListener('click', event => {
      setExpanded(true);
      if (event.detail === 0) items[cur].querySelector('a').focus({preventScroll:true});
    });
    document.addEventListener('click', event => {
      if (expand.getAttribute('aria-expanded') !== 'true') return;
      if (!rail.contains(event.target) || event.target.closest('a')) setExpanded(false);
    });
    document.addEventListener('focusin', event => {
      if (!rail.contains(event.target) && expand.getAttribute('aria-expanded') === 'true') setExpanded(false);
    });
    document.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || expand.getAttribute('aria-expanded') !== 'true') return;
      event.stopPropagation();
      setExpanded(false);
      expand.focus({preventScroll:true});
    });
  }

  function revealSection() {
    if (!rail) return;
    const scroller = compact.matches ? rail.querySelector('ol') : rail;
    if (scroller.scrollHeight <= scroller.clientHeight) return;
    // Scroll only the index, leaving the reader's position in the article alone.
    const bounds = scroller.getBoundingClientRect();
    const row = items[cur].getBoundingClientRect();
    if (row.top < bounds.top) scroller.scrollTop += row.top - bounds.top;
    else if (row.bottom > bounds.bottom) scroller.scrollTop += row.bottom - bounds.bottom;
  }

  function mark(i) {
    cur = i;
    items.forEach((li, k) => {
      li.classList.toggle('on', k <= i);
      if (!rail) return;
      const link = li.querySelector('a');
      if (k === i) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    root.classList.toggle('done', i === secs.length - 1);
    revealSection();
  }
  mark(0);

  function update() {
    // On small screens a short section can end above the midpoint after an anchor jump.
    const threshold = compact?.matches ? parseFloat(getComputedStyle(secs[0]).scrollMarginTop) + 1 : innerHeight / 2;
    let k = 0;
    secs.forEach((s, i) => { if (s.getBoundingClientRect().top <= threshold) k = i; });
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) k = secs.length - 1;
    if (k !== cur) mark(k);
  }
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', update);
  if (rail) addEventListener('resize', revealSection);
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

// Each comparison has its own switch and independent horizontal position.
document.querySelectorAll('.nordic-bridge .creation-comparison').forEach(track => {
  const controls = track.previousElementSibling;
  const buttons = [...controls.querySelectorAll('button')];
  const panels = [...track.children];
  const compact = matchMedia('(max-width: 900.98px)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const scrolling = () => compact.matches || track.hasAttribute('data-swipe');
  const interval = () => (track.scrollWidth - track.clientWidth) / (panels.length - 1);
  let active = 0;

  function select(index) {
    active = index;
    track.classList.toggle('at-last', index === panels.length - 1);
    track.classList.toggle('at-middle', index > 0 && index < panels.length - 1);
    buttons.forEach((button, i) => {
      button.setAttribute('aria-pressed', String(i === index));
      panels[i].inert = scrolling() && i !== index;
    });
  }
  function syncLayout() {
    controls.hidden = !scrolling();
    track.classList.toggle('is-scrollable', scrolling());
    select(0);
    track.scrollLeft = 0;
  }
  syncLayout();
  if (!track.hasAttribute('data-swipe')) compact.addEventListener('change', syncLayout);
  function go(index) {
    if (!scrolling() || !panels[index]) return;
    track.scrollTo({
      left: index * interval(),
      behavior: reduced.matches ? 'instant' : 'smooth'
    });
  }
  buttons.forEach((button, i) => button.addEventListener('click', () => go(i)));
  track.addEventListener('scroll', () => {
    if (!scrolling()) return;
    const index = Math.max(0, Math.min(panels.length - 1, Math.round(track.scrollLeft / (interval() || 1))));
    if (active !== index) select(index);
  }, {passive:true});

  // The comparison and its nested form share a gesture. Use the same buttons
  // as a click so validation, the summary and the selected step stay in sync.
  function step(target, direction) {
    const proposal = target.closest('#quest-proposed');
    if (proposal) {
      const tabs = [...proposal.querySelectorAll('.q-steps button')];
      const current = tabs.findIndex(tab => tab.getAttribute('aria-current') === 'step');
      if (current >= 0) {
        const next = current + direction;
        if (tabs[next]) tabs[next].click();
        else if (next < 0) go(0);
        return;
      }
    }
    go(active + direction);
  }
  function editing(target) {
    const field = target.closest('input,textarea,select,[contenteditable]');
    return field && field === document.activeElement;
  }

  // Consume momentum even if the pointer ends up over a different panel.
  let distance = 0, lastWheel = -Infinity, handled = false;
  function wheel(event) {
    event.stopPropagation();
    if (event.ctrlKey || event.metaKey || event.defaultPrevented) return;
    const sideways = event.shiftKey && !event.deltaX;
    const dx = sideways ? event.deltaY : event.deltaX;
    if (!dx || (!sideways && Math.abs(dx) <= Math.abs(event.deltaY))) return;
    if (!scrolling() && !event.target.closest('#quest-proposed')) return;
    const gap = event.timeStamp - lastWheel;
    if (gap > 180 || (gap > 60 && dx * distance < 0)) {
      distance = 0;
      handled = false;
    }
    lastWheel = event.timeStamp;
    if (!handled && editing(event.target)) {
      // Scrolling a focused field must never slide its parent comparison.
      const field = document.activeElement;
      if (field.scrollWidth <= field.clientWidth) event.preventDefault();
      return;
    }
    event.preventDefault();
    if (handled) return;
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? track.clientWidth : 1;
    distance += dx * unit;
    if (Math.abs(distance) >= 32) {
      handled = true;
      step(event.target, Math.sign(distance));
    }
  }

  // Native touch scrolling handles the outer slides. On the form and the
  // switch strip, resolve a horizontal swipe without taking over vertical pans.
  let drag = null, suppressClick = false;
  function start(event) {
    suppressClick = false;
    drag = null;
    if (!event.isPrimary || event.button !== 0) return;
    const proposal = event.target.closest('#quest-proposed');
    if (!scrolling() && !proposal) return;
    if (event.pointerType !== 'mouse' && !proposal && event.currentTarget === track) return;
    if (editing(event.target) || (event.pointerType === 'mouse' && event.target.closest('input,textarea,select'))) return;
    drag = {id:event.pointerId, x:event.clientX, y:event.clientY, target:event.target, horizontal:false};
  }
  function move(event) {
    if (drag?.id !== event.pointerId) return;
    if (event.buttons === 0) { drag = null; return; }
    const dx = Math.abs(event.clientX - drag.x), dy = Math.abs(event.clientY - drag.y);
    if (!drag.horizontal && Math.max(dx,dy) >= 8) {
      if (dx <= dy * 1.2) { drag = null; return; }
      drag.horizontal = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    if (drag.horizontal) event.preventDefault();
  }
  function end(event) {
    if (drag?.id !== event.pointerId) return;
    const {x,y,target,horizontal} = drag;
    drag = null;
    const dx = x - event.clientX, dy = y - event.clientY;
    if (!horizontal || event.type !== 'pointerup') return;
    suppressClick = true;
    if (Math.abs(dx) >= 32 && Math.abs(dx) > Math.abs(dy) * 1.2) step(target, Math.sign(dx));
  }
  for (const surface of [track, controls]) {
    surface.addEventListener('wheel',wheel,{passive:false});
    surface.addEventListener('pointerdown',start);
    surface.addEventListener('pointermove',move);
    surface.addEventListener('pointerup',end);
    surface.addEventListener('pointercancel',end);
    // Touch implicitly captures the child on contact. Its release bubbles
    // when the surface takes capture, before the actual pointerup.
    surface.addEventListener('lostpointercapture',e=>{ if (e.target === surface) end(e); });
    surface.addEventListener('dragstart',e=>{ if (drag) e.preventDefault(); });
    surface.addEventListener('click',e=>{
      if (!suppressClick || !e.detail) return;
      suppressClick = false;
      e.preventDefault();
      e.stopPropagation();
    },true);
    for (const type of ['touchstart','touchend','touchcancel']) {
      surface.addEventListener(type, e=>e.stopPropagation(), {passive:true});
    }
  }
});

// One modal for all figures. The source link still works without dialog support.
(() => {
  const viewer = document.querySelector('.figure-viewer');
  if (!viewer?.showModal) return;
  const stage = viewer.querySelector('.viewer-stage');
  const plus = viewer.querySelector('.zoom-in');
  const minus = viewer.querySelector('.zoom-out');
  const fit = viewer.querySelector('.zoom-fit');
  const image = new Image();
  image.draggable = false;
  stage.append(image);
  let trigger, scale = 1;
  const pointers = new Map();

  function zoom(value, point, previous = point) {
    if (!viewer.open || !image.naturalWidth || !stage.clientWidth || !stage.clientHeight) return;
    const w = stage.clientWidth, h = stage.clientHeight;
    const fitWidth = Math.min(w, h * image.naturalWidth / image.naturalHeight);
    // Anchor the image to the fingers or cursor, accounting for the centred margins.
    const center = {x:w / 2, y:h / 2};
    const from = previous || center, to = point || center;
    const x = (stage.scrollLeft + from.x - Math.max(0, w - image.width) / 2) / (image.width || 1);
    const y = (stage.scrollTop + from.y - Math.max(0, h - image.height) / 2) / (image.height || 1);
    const fullSize = image.naturalWidth / fitWidth;
    const maxScale = trigger?.closest('.nb-stack, .quest-reader, #benchmark-a, #benchmark-b') ? Math.max(4, fullSize) : 4;
    scale = Math.max(1, Math.min(maxScale, value));
    image.style.width = fitWidth * scale + 'px';
    stage.scrollLeft = x * image.width - to.x;
    stage.scrollTop = y * image.height - to.y;
    stage.classList.toggle('is-zoomed', scale > 1);
    if ((scale === maxScale && document.activeElement === plus) || (scale === 1 && document.activeElement === minus)) {
      stage.focus({ preventScroll:true });
    }
    minus.disabled = scale === 1;
    plus.disabled = scale === maxScale;
    fit.textContent = Math.round(scale * 100) + '%';
    fit.setAttribute('aria-label', fit.textContent + (document.documentElement.lang === 'it' ? ' — Adatta alla finestra' : ' — Fit image to window'));
  }

  function localPoint(event) {
    const rect = stage.getBoundingClientRect();
    return {x:event.clientX - rect.left, y:event.clientY - rect.top};
  }
  function contact() {
    const [a, b] = pointers.values();
    if (!b) return a;
    return {x:(a.x + b.x)/2, y:(a.y + b.y)/2, distance:Math.hypot(a.x-b.x, a.y-b.y)};
  }
  stage.addEventListener('pointerdown', event => {
    if (event.button !== 0 || pointers.size >= 2) return;
    stage.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, localPoint(event));
  });
  stage.addEventListener('pointermove', event => {
    if (!pointers.has(event.pointerId)) return;
    const before = contact();
    pointers.set(event.pointerId, localPoint(event));
    const after = contact();
    if (before.distance && after.distance) {
      zoom(scale * after.distance / before.distance, after, before);
    } else {
      stage.scrollLeft += before.x - after.x;
      stage.scrollTop += before.y - after.y;
    }
  });
  for (const type of ['pointerup','pointercancel','lostpointercapture']) {
    stage.addEventListener(type, event => pointers.delete(event.pointerId));
  }

  // Chromium and Firefox expose trackpad pinch as Ctrl+wheel. Safari uses gesture events.
  let gestureStart = null;
  stage.addEventListener('wheel', event => {
    if (!event.ctrlKey) return;
    event.preventDefault();
    if (gestureStart === null) zoom(scale * Math.exp(-event.deltaY * .01), localPoint(event));
  }, {passive:false});
  stage.addEventListener('gesturestart', event => {
    event.preventDefault();
    gestureStart = scale;
  }, {passive:false});
  stage.addEventListener('gesturechange', event => {
    event.preventDefault();
    if (gestureStart !== null && pointers.size < 2) zoom(gestureStart * event.scale, localPoint(event));
  }, {passive:false});
  stage.addEventListener('gestureend', () => { gestureStart = null; });

  document.querySelectorAll('.evidence').forEach((figure, index) => {
    const link = figure.querySelector('.open-figure');
    if (!link) return;
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      trigger = link;
      scale = 1;
      image.alt = link.querySelector('img').alt;
      image.src = link.href;
      viewer.querySelector('.viewer-number').textContent = 'Fig. ' + String(index + 1).padStart(2, '0');
      viewer.querySelector('#figure-caption').textContent = figure.querySelector('figcaption').textContent;
      // Animate from the visible part of tall, independently scrolling sheets.
      const source = (link.closest('.quest-reader') ? figure : link).getBoundingClientRect();
      viewer.showModal();
      zoom(1);
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const target = stage.getBoundingClientRect();
        const dx = source.left + source.width / 2 - target.left - target.width / 2;
        const dy = source.top + source.height / 2 - target.top - target.height / 2;
        const start = Math.min(.9, source.width / target.width);
        viewer.animate([
          { transform:'translate(' + dx + 'px,' + dy + 'px) scale(' + start + ')', opacity:.3 },
          { transform:'none', opacity:1 }
        ], {duration:260, easing:'cubic-bezier(.2,.8,.25,1)'});
      }
    });
  });
  image.addEventListener('load', () => zoom(1));
  new ResizeObserver(() => zoom(scale)).observe(stage);
  plus.addEventListener('click', () => zoom(scale * 2));
  minus.addEventListener('click', () => zoom(scale / 2));
  fit.addEventListener('click', () => zoom(1));
  viewer.querySelector('.viewer-close').addEventListener('click', () => viewer.close());
  viewer.addEventListener('click', event => {
    if (event.target !== viewer) return;
    const rect = viewer.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) viewer.close();
  });
  viewer.addEventListener('close', () => {
    pointers.clear();
    gestureStart = null;
    trigger.focus({ preventScroll:true });
  });

  // Keep scrolling, swiping and Escape inside the viewer, including in an iframe.
  for (const type of ['wheel','touchstart','touchend','touchcancel']) {
    viewer.addEventListener(type, event => event.stopPropagation(), { passive:true });
  }
  viewer.addEventListener('keydown', event => {
    event.stopPropagation();
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === '+' || event.key === '=') zoom(scale * 2);
    if (event.key === '-') zoom(scale / 2);
    if (event.key === '0') zoom(1);
  });
})();

// The Contact links remain available without JS.
function setupCaseMenu(selector, inlineAt) {
  const toggle = document.querySelector(selector);
  if (!toggle) return;
  const nav = toggle.closest('nav');
  const inline = matchMedia(`(min-width: ${inlineAt}px)`);
  const isOpen = () => toggle.getAttribute('aria-expanded') === 'true';
  const close = () => toggle.setAttribute('aria-expanded', 'false');
  function syncLayout() {
    toggle.hidden = inline.matches;
    close();
  }
  syncLayout();
  inline.addEventListener('change', syncLayout);
  toggle.addEventListener('click', () => toggle.setAttribute('aria-expanded', String(!isOpen())));
  document.addEventListener('click', event => {
    if (isOpen() && !toggle.contains(event.target)) close();
  });
  document.addEventListener('focusin', event => {
    if (isOpen() && !nav.contains(event.target)) close();
    if (!toggle.hidden && nav.contains(event.target) && event.target.matches('a:focus-visible')) {
      toggle.setAttribute('aria-expanded', 'true');
    }
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !isOpen()) return;
    // Keep this Escape from also returning the embedded case study to Works.
    event.stopPropagation();
    close();
    toggle.focus();
  });
}

// Fixed path: teal fill follows scroll, the next branch appears at the end,
// and when embedded in the home page (iframe) navigation is handed to the parent so it can animate.
(() => {
  const bn = document.querySelector('.bn'), root = document.documentElement;
  const path = document.querySelector('.branches') || root;
  const next = document.querySelector('.nordic-bridge .endnav a[rel="next"]');
  const atEnd = () => scrollY + innerHeight >= root.scrollHeight - 4;
  function prog() {
    const h = root.scrollHeight - innerHeight, p = h > 0 ? Math.max(0, Math.min(1, scrollY / h)) : 1;
    path.style.setProperty('--fill', `calc(var(--jy) - var(--path-top, 7vh) - var(--r) + ${p} * (81vh - var(--jy)))`);
    if (bn) bn.classList.toggle('show', scrollY + innerHeight >= root.scrollHeight - 1);
    if (next) path.classList.toggle('at-end', atEnd());
  }
  addEventListener('scroll', prog, { passive: true });
  addEventListener('resize', prog);
  if ('ResizeObserver' in window) new ResizeObserver(prog).observe(document.body);
  prog();

  // Follow the same link for a tap, a leftward swipe or a rightward trackpad scroll.
  // Inside the portfolio the click handler below also runs the project transition.
  if (next) {
    const compact = matchMedia('(max-width: 900.98px)');
    const canAdvance = () => compact.matches && atEnd() &&
      !document.querySelector('.nordic-bridge [aria-expanded="true"]');
    let cooldown = 0;
    const advance = () => {
      if (Date.now() < cooldown || !canAdvance()) return;
      cooldown = Date.now() + 1200;
      next.click();
    };
    let distance = 0, lastWheel = 0;
    addEventListener('wheel', e => {
      if (e.ctrlKey || e.deltaX <= Math.abs(e.deltaY) || !canAdvance()) {
        distance = 0;
        return;
      }
      if (e.timeStamp - lastWheel > 180) distance = 0;
      lastWheel = e.timeStamp;
      distance += e.deltaX;
      if (distance > 30) {
        distance = 0;
        advance();
      }
    }, { passive: true });
    let start = null;
    addEventListener('touchstart', e => {
      start = e.touches.length === 1 && canAdvance() ? e.touches[0] : null;
    }, { passive: true });
    addEventListener('touchcancel', () => { start = null; });
    addEventListener('touchend', e => {
      if (!start) return;
      const dx = start.clientX - e.changedTouches[0].clientX;
      const dy = start.clientY - e.changedTouches[0].clientY;
      start = null;
      if (dx > 70 && dx > Math.abs(dy)) advance();
    }, { passive: true });
  }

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
  // Nordic Bridge keeps vertical gestures inside the article, even at the top.
  const verticalBack = !document.body.classList.contains('nordic-bridge');
  let lastMoved = Date.now(), cd = 0;
  if (verticalBack) addEventListener('scroll', () => { if (scrollY > 0) lastMoved = Date.now(); }, { passive: true });
  const canScrollBack = () => verticalBack && scrollY <= 0 && Date.now() - lastMoved > 500;
  const back = () => { if (Date.now() < cd) return; cd = Date.now() + 1200; send({ nav: 'works' }); };
  addEventListener('wheel', e => {
    if (e.deltaX < -30 && Math.abs(e.deltaX) > Math.abs(e.deltaY)) back();
    else if (e.deltaY < -30 && canScrollBack()) back();
  }, { passive: true });
  let t0 = null;
  addEventListener('touchstart', e => { t0 = [e.touches[0].clientX, e.touches[0].clientY]; }, { passive: true });
  addEventListener('touchend', e => {
    if (!t0) return;
    const dx = e.changedTouches[0].clientX - t0[0], dy = e.changedTouches[0].clientY - t0[1]; t0 = null;
    if (dx > 70 && dx > Math.abs(dy)) back();
    else if (dy > 70 && canScrollBack()) back();
  }, { passive: true });
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && !document.querySelector('.figure-viewer[open]')) back();
  });
})();
