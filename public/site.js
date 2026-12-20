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

// The 1031 timeline: drag the track or tap a stop; the street and the text follow along.
// Day 0 to 180 is to scale, the stretch before day 0 is not. Buildings fill in left to right as the clock runs to day 45
// (the short list being identified); by day 170 the double is closed and lit. Once the section is on screen the clock
// creeps forward on its own and loops; the first grab hands it to the visitor for good. Reduced motion: no playback.
(() => {
  const box = document.querySelector('.span180');
  if (!box) return;
  const range = box.querySelector('.span180__range'), day = box.querySelector('[data-span="day"]');
  const phases = [...box.querySelectorAll('.span180__phase')];
  const street = document.querySelector('.st');
  const pieces = street ? [...street.querySelectorAll('[data-at]')].map((el) => [el, Number(el.dataset.at), el.dataset.until ? Number(el.dataset.until) : Infinity]) : [];
  const MIN = Number(range.min), MAX = Number(range.max);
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
    if (day.textContent !== text) { day.textContent = text; range.setAttribute('aria-valuetext', text); }
    phases.forEach((el) => { const off = el.dataset.phase !== phase; if (el.hidden !== off) el.hidden = off; });
    if (street) {
      pieces.forEach(([el, at, until]) => { const on = v >= at && v < until; if (el.classList.contains('is-on') !== on) el.classList.toggle('is-on', on); });
      street.classList.toggle('is-closed', v >= 175);
      street.style.setProperty('--pan', (v >= 175 ? 0.28 : Math.min(1, Math.max(0, (v + 20) / 170))).toFixed(3)); // phones: follow the build, then return to the closed double
    }
  };
  let raf = null, last = 0, pos = Number(range.value), hold = 0, handed = false, seen = false;
  const SPEED = 9; // days per second: before day 0 to day 180 in about 23 seconds
  const tick = (t) => {
    const dt = last ? Math.min(0.1, (t - last) / 1000) : 0; last = t;
    if (hold > 0) { hold -= dt; if (hold <= 0 && pos >= MAX) { pos = MIN; } }
    else { pos = Math.min(MAX, pos + SPEED * dt); if (pos >= MAX) hold = 4; }
    const v = Math.round(pos);
    if (Number(range.value) !== v) { range.value = v; paint(); }
    raf = requestAnimationFrame(tick);
  };
  const stop = () => { cancelAnimationFrame(raf); raf = null; last = 0; };
  const take = () => { if (handed) return; handed = true; stop(); box.classList.add('is-manual'); };
  range.addEventListener('input', paint);
  ['pointerdown', 'keydown', 'touchstart'].forEach((t) => range.addEventListener(t, take, { passive: true }));
  box.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => { take(); range.value = b.dataset.go; paint(); }));
  range.value = MIN; pos = MIN; paint();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) { range.value = MAX; paint(); return; }
  new IntersectionObserver(([e]) => {
    if (handed) return;
    if (e.isIntersecting && !raf) { if (!seen) { seen = true; pos = MIN; } raf = requestAnimationFrame(tick); }
    else if (!e.isIntersecting) stop();
  }, { threshold: 0.35 }).observe(box);
})();

// Reviews: a centered swipe carousel. Native scroll snapping does the swiping; this marks the centered card,
// wires the arrows and dots, and starts on the middle card.
(() => {
  const track = document.querySelector('.rtrack');
  if (!track) return;
  const cards = [...track.children], dots = [...document.querySelectorAll('.rdots__dot')];
  const smooth = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
  let cur = Math.floor(cards.length / 2);
  const mark = (i) => { cur = i; cards.forEach((c, k) => c.classList.toggle('is-center', k === i)); dots.forEach((d, k) => { d.classList.toggle('is-on', k === i); d.setAttribute('aria-current', k === i ? 'true' : 'false'); }); };
  const go = (i, behavior = smooth) => {
    i = Math.max(0, Math.min(cards.length - 1, i));
    const c = cards[i];
    track.scrollTo({ left: c.offsetLeft - (track.clientWidth - c.offsetWidth) / 2, behavior });
    mark(i);
  };
  let t = null;
  track.addEventListener('scroll', () => {
    clearTimeout(t);
    t = setTimeout(() => {
      const mid = track.scrollLeft + track.clientWidth / 2;
      let best = 0, d = Infinity;
      cards.forEach((c, k) => { const dd = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid); if (dd < d) { d = dd; best = k; } });
      if (best !== cur) mark(best);
    }, 60);
  }, { passive: true });
  document.querySelectorAll('.rbtn').forEach((b) => b.addEventListener('click', () => go(cur + Number(b.dataset.dir))));
  dots.forEach((d) => d.addEventListener('click', () => go(Number(d.dataset.to))));
  track.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') { e.preventDefault(); go(cur + 1); } if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur - 1); } });
  cards.forEach((c, k) => c.addEventListener('click', () => { if (k !== cur) go(k); }));
  requestAnimationFrame(() => go(cur, 'auto'));
  addEventListener('resize', () => go(cur, 'auto'));
})();

// Sticky header: a hairline once the page scrolls.
(() => {
  const bar = document.querySelector('.navbar');
  if (!bar) return;
  const on = () => bar.classList.toggle('is-stuck', scrollY > 8);
  addEventListener('scroll', on, { passive: true }); on();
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
