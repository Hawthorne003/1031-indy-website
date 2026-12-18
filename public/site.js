// Signup forms. data-endpoint stays empty until the beehiiv form is connected.
document.querySelectorAll('form[data-endpoint]').forEach((form) => {
  const input = form.querySelector('input'), help = form.querySelector('[aria-live]');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const ok = input.checkValidity();
    input.toggleAttribute('aria-invalid', !ok);
    if (!ok) { input.setAttribute('aria-describedby', help.id); help.textContent = 'That address looks incomplete. Write it as name@example.com.'; input.focus(); return; }
    if (!form.dataset.endpoint) { help.textContent = 'Nothing was sent: this form is not connected yet.'; return; }
    fetch(form.dataset.endpoint, { method: 'POST', body: new FormData(form) })
      .then((r) => { help.textContent = r.ok ? 'Thanks. Look for RE: Indy at ' + input.value.trim() + '.' : 'That did not go through. Try again in a minute.'; })
      .catch(() => { help.textContent = 'That did not go through. Try again in a minute.'; });
  });
});

// The clock: scrolling through the section runs the track from before day 0 to day 180.
(() => {
  const clock = document.getElementById('clock');
  if (!clock) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)'), wide = matchMedia('(min-width: 60.01rem)');
  const fill = clock.querySelector('.track__fill'), day = clock.querySelector('.clock__day');
  const stages = [...clock.querySelectorAll('.stage')];
  const m45 = clock.querySelector('.track__mark--45'), m180 = clock.querySelector('.track__mark--180'), m0 = clock.querySelector('.track__mark--0');
  const PRE = 0.15;
  let ticking = false;
  const paint = () => {
    ticking = false;
    const r = clock.getBoundingClientRect();
    const span = clock.offsetHeight - innerHeight;
    const p = Math.min(1, Math.max(0, -r.top / (span || 1)));
    const t = Math.max(0, (p - PRE) / (1 - PRE));
    const d = Math.round(t * 180);
    fill.style.setProperty('--fill', t.toFixed(4));
    day.textContent = p < PRE ? 'Before day 0' : 'Day ' + d;
    const stage = p < PRE ? 0 : d < 45 ? 1 : 2;
    stages.forEach((s, i) => s.classList.toggle('is-on', i === stage));
    m0.classList.toggle('is-past', p >= PRE);
    m45.classList.toggle('is-past', d >= 45);
    m180.classList.toggle('is-past', d >= 180);
  };
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(paint); } };
  const setup = () => {
    const live = wide.matches && !still.matches;
    clock.classList.toggle('is-live', live);
    if (live) { addEventListener('scroll', onScroll, { passive: true }); paint(); }
    else {
      removeEventListener('scroll', onScroll);
      fill.style.removeProperty('--fill'); day.textContent = 'Day 180';
      stages.forEach((s) => s.classList.remove('is-on'));
    }
  };
  still.addEventListener('change', setup); wide.addEventListener('change', setup);
  setup();
})();
