// Newsletter and short list forms. The newsletter's data-endpoint stays empty until beehiiv is connected.
// The short list form's data-endpoint gets a form service URL once Ken picks one.
document.querySelectorAll('form[data-endpoint]').forEach((form) => {
  const help = form.querySelector('[aria-live]');
  const fields = [...form.querySelectorAll('input[required]')];
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const bad = fields.find((f) => !f.checkValidity());
    fields.forEach((f) => f.toggleAttribute('aria-invalid', !f.checkValidity()));
    if (bad) { bad.setAttribute('aria-describedby', help.id); help.textContent = bad.type === 'email' ? 'That email looks incomplete. Write it as name@example.com.' : 'Please fill this in.'; bad.focus(); return; }
    if (!form.dataset.endpoint) { help.textContent = 'Nothing was sent: this form is not connected yet.'; return; }
    const body = new URLSearchParams(new FormData(form)).toString();
    fetch(form.dataset.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body })
      .then((r) => { help.textContent = r.ok ? 'Got it. I’ll reply by email soon.' : 'That did not go through. Try again, or email ken@atpropertiesind.com.'; if (r.ok) form.reset(); })
      .catch(() => { help.textContent = 'That did not go through. Try again, or email ken@atpropertiesind.com.'; });
  });
});

// Exchange clock card: day 45 and day 180 in calendar days from the sale closing date. Starts on today.
(() => {
  const input = document.getElementById('close-date');
  if (!input) return;
  const fmt = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const out = (n) => document.querySelector(`[data-out="${n}"]`);
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const paint = () => {
    if (!input.value) return;
    const [y, m, d] = input.value.split('-').map(Number);
    [0, 45, 180].forEach((n) => { out(n).textContent = fmt.format(new Date(y, m - 1, d + n)); });
  };
  if (!input.value) input.value = iso(new Date());
  input.addEventListener('input', paint);
  input.closest('form').addEventListener('submit', (e) => e.preventDefault());
  paint();
})();

// How I work: the building rises one floor per stage when it scrolls into view, then loops. Reduced motion shows it built.
(() => {
  const bld = document.querySelector('.bld');
  if (!bld) return;
  const steps = [...document.querySelectorAll('.steps__list li')];
  const set = (n) => { bld.dataset.step = n; steps.forEach((li, i) => li.classList.toggle('is-on', i === n)); };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) { bld.classList.add('is-still'); set(2); return; }
  let timer = null, n = -1;
  const tick = () => { n = n >= 2 ? -1 : n + 1; set(n); timer = setTimeout(tick, n === 2 ? 3600 : n === -1 ? 700 : 1500); };
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !timer) tick();
    else if (!e.isIntersecting && timer) { clearTimeout(timer); timer = null; n = -1; set(-1); }
  }, { threshold: 0.35 }).observe(bld);
})();

// Neighborhood ticker: one name at a time, every 2 seconds while on screen. Names only.
(() => {
  const box = document.querySelector('.hoods');
  if (!box) return;
  const word = box.querySelector('.hoods__word'), items = [...box.querySelectorAll('.hoods__list li')], map = box.querySelector('.map');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let i = 0, timer = null;
  const next = () => {
    i = (i + 1) % items.length;
    word.classList.add('is-out');
    setTimeout(() => {
      word.textContent = items[i].textContent;
      word.classList.remove('is-out'); word.classList.add('is-in');
      items.forEach((li, k) => li.classList.toggle('is-on', k === i));
      if (map) map.dataset.i = i;
      requestAnimationFrame(() => requestAnimationFrame(() => word.classList.remove('is-in')));
    }, 420);
  };
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !timer) timer = setInterval(next, 2200);
    else if (!e.isIntersecting && timer) { clearInterval(timer); timer = null; }
  }).observe(box);
})();
