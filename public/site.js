// Short list form. Its data-endpoint gets a form service URL once Ken picks one.
// RE: Indy signups are the beehiiv embed (form dea5502c), not handled here.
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

// How I work your clock: drag the track or tap a stop; the street and the text follow the phase.
// Day 0 to 180 is to scale, the stretch before day 0 is not. While on screen and untouched, the clock plays through
// the three phases on a loop; any touch hands it to the visitor for good. Reduced motion: no playback.
(() => {
  const box = document.querySelector('.span180');
  if (!box) return;
  const range = box.querySelector('.span180__range'), day = box.querySelector('[data-span="day"]');
  const phases = [...box.querySelectorAll('.span180__phase')];
  const street = document.querySelector('.st');
  const stepOf = { pre: 0, id: 1, close: 2 };
  const paint = () => {
    const v = Number(range.value);
    const phase = v < 0 ? 'pre' : v <= 45 ? 'id' : 'close';
    box.style.setProperty('--fill', `${(Math.max(v, 0) / 210) * 100}%`);
    const text = v < 0 ? 'Before your sale closes'
      : v === 0 ? 'Day 0: the clock starts'
      : v === 45 ? 'Day 45: identification due'
      : v === 180 ? 'Day 180: closing deadline'
      : v < 45 ? `Day ${v}: ${45 - v} days left to identify`
      : `Day ${v}: ${180 - v} days left to close`;
    day.textContent = text;
    range.setAttribute('aria-valuetext', text);
    phases.forEach((el) => { el.hidden = el.dataset.phase !== phase; });
    box.dataset.phase = phase;
    if (street) street.dataset.step = stepOf[phase];
  };
  let timer = null, raf = null, handed = false;
  const stop = () => { clearTimeout(timer); cancelAnimationFrame(raf); timer = null; raf = null; };
  const take = () => { handed = true; stop(); box.classList.add('is-manual'); };
  range.addEventListener('input', paint);
  ['pointerdown', 'keydown'].forEach((t) => range.addEventListener(t, take));
  box.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => { take(); range.value = b.dataset.go; paint(); }));
  paint();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  // stops: [value to glide to, ms to hold there]
  const script = [[-15, 3200], [30, 3400], [150, 3400]];
  let i = 0;
  const glide = (to, ms, done) => {
    const from = Number(range.value), t0 = performance.now();
    const step = (t) => {
      const k = Math.min(1, (t - t0) / ms), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      range.value = Math.round(from + (to - from) * e); paint();
      if (k < 1) raf = requestAnimationFrame(step); else done();
    };
    raf = requestAnimationFrame(step);
  };
  const play = () => {
    const [to, hold] = script[i];
    glide(to, i === 0 ? 500 : 1400, () => { timer = setTimeout(() => { i = (i + 1) % script.length; play(); }, hold); });
  };
  new IntersectionObserver(([e]) => {
    if (handed) return;
    if (e.isIntersecting && !timer && !raf) play();
    else if (!e.isIntersecting) stop();
  }, { threshold: 0.4 }).observe(box);
})();

// Neighborhood ticker and street map: one area at a time, outlined on the map. Names only, no rankings.
(() => {
  const box = document.querySelector('.hoods');
  if (!box) return;
  const word = box.querySelector('.hoods__word'), items = [...box.querySelectorAll('.hoods__list li')];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let layers = [], map = null;
  const el = document.getElementById('hood-map');
  if (el && window.L && window.INDY_AREAS) {
    map = L.map(el, { scrollWheelZoom: false, dragging: !L.Browser.mobile, tap: false, zoomControl: true, attributionControl: true, zoomSnap: 0.25 });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 17, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }).addTo(map);
    const css = getComputedStyle(document.documentElement);
    const ink = css.getPropertyValue('--color-ink').trim() || '#344e41', gold = css.getPropertyValue('--color-accent').trim() || '#d4a73c';
    map.setView([39.79, -86.15], 11);
    const group = L.geoJSON(window.INDY_AREAS, { style: { color: ink, weight: 1.5, opacity: 0.7, fillColor: ink, fillOpacity: 0.06 } }).addTo(map);
    group.eachLayer((l) => { layers[l.feature.properties.i] = l; l.bindTooltip(l.feature.properties.name, { className: 'map__name', direction: 'top', sticky: true }); l.on('click', () => show(l.feature.properties.i, true)); });
    if (window.INDY_RING) { const ll = window.INDY_RING.map(([lon, lat]) => [lat, lon]); map.fitBounds(L.latLngBounds(ll), { padding: [8, 8] }); const ring = L.polyline(ll, { color: gold, weight: 3, opacity: 0.45, interactive: false }).addTo(map); map.on('zoomend', () => ring.setStyle({ opacity: map.getZoom() > 12.5 ? 0 : 0.45 })); group.bringToFront(); }
    else map.fitBounds(group.getBounds(), { padding: [12, 12] });
    layers.on = (i) => layers.forEach((l, k) => { l.setStyle(k === i ? { color: gold, weight: 4, opacity: 1, fillColor: gold, fillOpacity: 0.15 } : { color: ink, weight: 1.5, opacity: 0.7, fillColor: ink, fillOpacity: 0.06 }); if (k === i) { l.bringToFront(); if (still) map.fitBounds(l.getBounds(), { padding: [28, 28], maxZoom: 15 }); else map.flyToBounds(l.getBounds(), { padding: [28, 28], duration: 1.1, maxZoom: 15 }); } });
  }
  let i = 0, timer = null, paused = false;
  const desc = box.querySelector('.hoods__desc');
  const paint = (n) => { items.forEach((li, k) => { li.classList.toggle('is-on', k === n); li.querySelector('button')?.setAttribute('aria-pressed', String(k === n)); }); if (desc) desc.textContent = items[n].querySelector('button')?.dataset.desc || ''; if (layers.on) layers.on(n); };
  const show = (n, user) => {
    if (user) { paused = true; clearInterval(timer); timer = null; }
    i = n;
    if (still || user) { word.textContent = items[i].textContent.trim(); paint(i); return; }
    word.classList.add('is-out');
    setTimeout(() => {
      word.textContent = items[i].textContent.trim();
      word.classList.remove('is-out'); word.classList.add('is-in'); paint(i);
      requestAnimationFrame(() => requestAnimationFrame(() => word.classList.remove('is-in')));
    }, 420);
  };
  items.forEach((li, k) => li.querySelector('button')?.addEventListener('click', () => show(k, true)));
  paint(0);
  if (still) return;
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !timer && !paused) timer = setInterval(() => show((i + 1) % items.length), 5000);
    else if (!e.isIntersecting && timer) { clearInterval(timer); timer = null; }
  }).observe(box);
})();
