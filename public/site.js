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

// 1031 dates: day 45 and day 180 in calendar days from the sale closing date.
(() => {
  const form = document.querySelector('form.dates');
  if (!form) return;
  const input = form.querySelector('input'), help = form.querySelector('[aria-live]');
  const out = document.querySelector('.dates__out');
  const fmt = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const v = input.value;
    if (!v) { input.setAttribute('aria-invalid', ''); input.setAttribute('aria-describedby', help.id); help.textContent = 'Pick the day your sale closes.'; out.hidden = true; return; }
    input.removeAttribute('aria-invalid'); help.textContent = '';
    const [y, m, d] = v.split('-').map(Number);
    const add = (n) => fmt.format(new Date(y, m - 1, d + n));
    out.querySelector('[data-out="45"]').textContent = add(45);
    out.querySelector('[data-out="180"]').textContent = add(180);
    out.hidden = false;
  });
})();

// How it works: scrolling through the section runs the track from before day 0 to day 180.
(() => {
  const sec = document.getElementById('how');
  if (!sec) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)'), wide = matchMedia('(min-width: 60.01rem)');
  const fill = sec.querySelector('.track__fill'), day = sec.querySelector('.how__day');
  const stages = [...sec.querySelectorAll('.stage')];
  const m0 = sec.querySelector('.track__mark--0'), m45 = sec.querySelector('.track__mark--45'), m180 = sec.querySelector('.track__mark--180');
  const PRE = 0.15;
  let ticking = false;
  const paint = () => {
    ticking = false;
    const span = sec.offsetHeight - innerHeight;
    const p = Math.min(1, Math.max(0, -sec.getBoundingClientRect().top / (span || 1)));
    const t = Math.max(0, (p - PRE) / (1 - PRE));
    const d = Math.round(t * 180);
    fill.style.setProperty('--fill', t.toFixed(4));
    day.textContent = p < PRE ? 'Before day 0' : 'Day ' + d;
    const on = p < PRE ? 0 : d < 45 ? 1 : 2;
    stages.forEach((s, i) => s.classList.toggle('is-on', i === on));
    m0.classList.toggle('is-past', p >= PRE);
    m45.classList.toggle('is-past', d >= 45);
    m180.classList.toggle('is-past', d >= 180);
  };
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(paint); } };
  const setup = () => {
    const live = wide.matches && !still.matches;
    sec.classList.toggle('is-live', live);
    if (live) { addEventListener('scroll', onScroll, { passive: true }); paint(); }
    else { removeEventListener('scroll', onScroll); fill.style.removeProperty('--fill'); day.textContent = 'Day 180'; stages.forEach((s) => s.classList.remove('is-on')); }
  };
  still.addEventListener('change', setup); wide.addEventListener('change', setup);
  setup();
})();
