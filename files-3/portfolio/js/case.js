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

  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) mark(secs.indexOf(e.target));
  }), { rootMargin: '-35% 0px -55% 0px' });
  secs.forEach(s => io.observe(s));
  addEventListener('scroll', () => {
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) mark(secs.length - 1);
  }, { passive: true });

  const so = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('on'); so.unobserve(e.target); }
  }), { threshold: .5 });
  document.querySelectorAll('.step').forEach(s => so.observe(s));

  const DESC = [
    'The company publishes a quest. The mandatory information is already there.',
    'Halfway between publication and deadline, the system checks the recommended information: attachments, funding status, budget, an open discussion, a shared link.',
    'If something is missing, the author gets an in-app notification with a link to guidelines and best practices. If all is well, nothing is sent and the platform only shows suggestions.',
    'After an edit, the check repeats halfway between the edit and the deadline. If the author ignores it, a reminder follows.',
    'The deadline stays fixed unless the author changes it. With less than a week left, the system does nothing.'
  ];
  const fns = [...document.querySelectorAll('.fn')], desc = document.getElementById('flowdesc');
  function flow(i) {
    fns.forEach((b, k) => { b.classList.toggle('on', k <= i); b.setAttribute('aria-pressed', k === i); });
    desc.textContent = DESC[i];
  }
  fns.forEach((b, i) => b.addEventListener('click', () => flow(i)));
  flow(0);
})();
