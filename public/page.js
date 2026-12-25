// Scroll steps, the block scrollbar, panels, links and copy. Works with or without the 3D wall.
// blocks.js reads window.PAGE for the scroll position and tells it when a block is tapped.
{
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, stage = $('#stage'), panels = $$('.p'), last = panels.length - 1;
  const PAGE = window.PAGE = { writing: null, moved: -1e9, lights: null, step: 0, local: .5, calm, panels, beat: 0 };
  /* ---------- the start ---------- */
  const html = document.documentElement; setTimeout(() => html.classList.remove('boot'), 80);
  // a refresh plays the opening again from the top; a link to a section, or the back button, goes straight there
  try { if (!location.hash && performance.getEntriesByType('navigation')[0]?.type === 'reload') { history.scrollRestoration = 'manual'; scrollTo(0, 0); addEventListener('load', () => setTimeout(() => history.scrollRestoration = 'auto', 400)); } } catch {}
  // where the name stands: x, y, width, height. blocks.js builds the wall in the same place.
  const tall = matchMedia('(max-width:639px),(max-width:899px) and (orientation:portrait)');
  const pin = $('.pin'); PAGE.view = () => pin.clientHeight || innerHeight; // the height that can be seen, for the words and the wall alike
  PAGE.nameRect = (W = html.clientWidth, h = PAGE.view()) => {
    const t = i => $('.t', panels.at(i)).offsetHeight, pad = tall.matches ? 14 : Math.max(24, Math.min(64, W * .044));
    if (tall.matches) return [pad, 62, W - pad * 2, Math.max(220, Math.min(W * 1.5, h - 62 - Math.max(t(0), t(-1)) - 60))];
    const w = Math.min(W - pad * 2, (h - 250) * 2.35); return [(W - w) / 2, 84, w, Math.min(h - 250, w / 1.9)];
  };
  const mark = () => { const [x, y, w, h] = PAGE.nameRect(); for (const [k, v] of [['--nx', x], ['--nt', y], ['--nw', w], ['--nh', h], ['--ny', y + h / 2]]) html.style.setProperty(k, v.toFixed(1) + 'px'); };
  mark(); addEventListener('resize', mark); if (window.ResizeObserver) new ResizeObserver(() => { mark(); PAGE.refit?.(); }).observe(pin); document.fonts?.ready.then(mark);
  // the words come up with the light, or on their own if that takes long; if there is no 3D, show the tiles
  PAGE.lit = () => html.classList.add('lit'); setTimeout(PAGE.lit, 2600);
  PAGE.flat = () => { if (!html.classList.contains('live')) { html.classList.add('flat'); PAGE.lit(); } }; addEventListener('load', () => setTimeout(PAGE.flat, 9000));

  // Each panel holds the screen for its own length; a project stays longer than a line of text.
  const lens = panels.map(p => +p.dataset.len || 1), starts = lens.map((_, i) => lens.slice(0, i).reduce((a, b) => a + b, 0)), total = starts[last] + lens[last] - .64;
  stage.style.height = `calc(100svh + ${total} * 68svh)`;
  const unit = () => stage.offsetHeight / (1 + total * .68) * .68; // the same whether or not the address bar is showing
  // k may carry a fraction: 4.5 is half a panel further on than where 4 lands
  PAGE.goTo = (k, how = 'smooth') => { const i = Math.min(last, Math.round(k)), land = panels[i].classList.contains('in') ? -.32 : 0; scrollTo({ top: Math.max(0, (starts[i] + land + (k - i) * lens[i]) * unit() + 1), behavior: calm ? 'auto' : how }); };

  // a story panel has three beats, one for each row of blocks
  const beats = panels.map(p => $$('.beats p', p));
  PAGE.goBeat = b => scrollTo({ top: (starts[PAGE.step] - .5 + (b + .5) / 3 * lens[PAGE.step]) * unit() + 1, behavior: calm ? 'auto' : 'smooth' });

  /* ---------- the scrollbar: one small block for each section, lit in that section's colour ---------- */
  const rail = $('#rail'), slot = $('.slot', rail), tag = $('p', rail), sum = starts[last] + lens[last];
  const shade = p => p.style.getPropertyValue('--k').trim() || ('ink' in p.dataset ? '#fffdf6' : p.matches('.hue,.in') ? '#fff' : '#b7ff3c'), bits = lens.map(n => { const i = document.createElement('i'); i.style.setProperty('--n', n); slot.append(i); return i; });
  function railTo(e, press) { // press a block to go to its section; hold and move to scroll through the page
    const y = Math.max(0, Math.min(.9999, (e.clientY - slot.getBoundingClientRect().top - 3) / (slot.offsetHeight - 6))), b = bits.findIndex(i => e.clientY < i.getBoundingClientRect().bottom + 1.5), k = b < 0 ? last : b;
    tag.textContent = panels[k].getAttribute('aria-label'); tag.style.top = e.clientY - rail.getBoundingClientRect().top + 'px'; bits.forEach((i, j) => i.classList.toggle('over', j === k));
    if (press === 'go') PAGE.goTo(k, 'instant'); else if (press === 'drag') scrollTo({ top: (y * sum - .5) * unit(), behavior: 'instant' });
  }
  let grip = null; const tone = $('meta[name="theme-color"]'); // the phone's own bars take the section's colour
  rail.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); grip = e.clientY; rail.setPointerCapture(e.pointerId); railTo(e, 'go'); });
  rail.addEventListener('pointermove', e => { const moving = grip !== null && (rail.classList.contains('held') || Math.abs(e.clientY - grip) > 4); if (moving) rail.classList.add('held'); railTo(e, moving && 'drag'); });
  for (const t of ['pointerup', 'pointercancel']) rail.addEventListener(t, () => { grip = null; rail.classList.remove('held'); });
  rail.addEventListener('pointerleave', () => bits.forEach(i => i.classList.remove('over')));

  let onKit = () => {};
  function onScroll() {
    const u = Math.max(0, scrollY / unit()) + .5; let k = last; while (k && u < starts[k]) k--;
    PAGE.local = Math.min(1, (u - starts[k]) / lens[k]); PAGE.moved = performance.now(); roll();
    PAGE.beat = Math.max(0, Math.min(2, Math.floor(PAGE.local * 3))); beats[k].forEach((p, i) => p.classList.toggle('now', i === PAGE.beat));
    if (k === PAGE.step && onScroll.ran) return onKit();
    if (onScroll.ran && PAGE.writing) PAGE.endWriting();
    onScroll.ran = true; PAGE.step = k; if (k) PAGE.lit(); if (!html.classList.contains('live')) html.classList.toggle('mid', k > 0); document.querySelector('.bar').classList.toggle('atop', !k);
    panels.slice(k, k + 3).forEach(p => $$('.strip img', p).forEach(i => i.loading = 'eager')); // fetched just before they are needed
    panels.forEach((el, i) => { el.classList.toggle('on', i === k); el.classList.toggle('up', i > k); el.inert = i !== k; });
    document.body.classList.toggle('ink', 'ink' in panels[k].dataset);
    bits.forEach((el, i) => { el.classList.toggle('now', i === k); el.classList.toggle('past', i < k); }); html.style.setProperty('--g', shade(panels[k])); if (tone) tone.content = panels[k].matches('.hue,.in') ? `rgb(${panels[k].style.getPropertyValue('--c').trim().split(/\s+/).join(',')})` : '#050505'; html.style.setProperty('--s', panels[k].matches('.hue,.in') ? 'rgb(0 0 0/.36)' : 'rgb(255 255 255/.17)');
    document.documentElement.style.setProperty('--t', 'ink' in panels[k].dataset ? '#0b0b0f' : '#f5f5f0');
    const marks = ['work', 'career', 'contact'].map(id => panels.findIndex(p => p.id === id)); let here = -1; marks.forEach((m, i) => { if (k >= m) here = i; });
    $$('.bar nav a').forEach((a, i) => i === here ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  }
  /* ---------- the row of screens slides with the page; dragging it moves the page ---------- */
  const strips = panels.map(p => $('.strip', p)); strips.forEach(s => s && [...s.children].forEach((li, i) => li.style.setProperty('--k', i % 7)));
  let x = 0, on = null, ticking = 0;
  // how far a row can slide: until its last screen stands as far from the edge as the first one did
  const travel = s => { const l = [...s.children].filter(li => li.offsetParent).at(-1), a = s.getBoundingClientRect().left; return l ? Math.max(0, l.getBoundingClientRect().right - a + parseFloat(getComputedStyle(s).paddingRight) - s.clientWidth) : 0; };
  const goal = () => { const s = strips[PAGE.step]; return s ? travel(s) * Math.max(0, Math.min(1, (PAGE.local - .16) / .68)) : 0; };
  function roll() { if (!ticking) ticking = requestAnimationFrame(slide); }
  function slide() {
    ticking = 0; const s = strips[PAGE.step]; if (!s) { on = null; return; }
    const to = goal(), was = x; if (on !== s || calm) { on = s; x = to; } else x += (to - x) * .16;
    s.scrollLeft = 0; s.style.transform = `translate3d(${(-x).toFixed(1)}px,0,0)`; s.style.setProperty('--lean', calm ? 0 : Math.max(-9, Math.min(9, (x - was) * .35)).toFixed(2));
    if (Math.abs(to - x) > .3 || Math.abs(x - was) > .1) roll();
  }
  strips.forEach((s, i) => {
    if (!s) return; let id = null, from = 0, moved = 0, v = 0, last = 0;
    const push = dx => { const d = travel(s); if (d) scrollBy({ top: -dx * unit() * lens[i] * .68 / d, behavior: 'instant' }); };
    s.addEventListener('pointerdown', e => { if (e.button) return; id = e.pointerId; from = e.clientX; moved = v = 0; last = e.timeStamp; });
    addEventListener('pointermove', e => { if (e.pointerId !== id) return; const dx = e.clientX - from; from = e.clientX; moved += Math.abs(dx); v = dx / Math.max(4, e.timeStamp - last) * 16; last = e.timeStamp; if (moved > 6) push(dx); });
    const end = e => { if (e.pointerId !== id) return; id = null; if (moved > 6 && !calm && e.timeStamp - last < 80) { const fly = () => { if (Math.abs(v) < .5 || id !== null) return; push(v); v *= .94; requestAnimationFrame(fly); }; fly(); } };
    addEventListener('pointerup', end); addEventListener('pointercancel', end);
    s.addEventListener('click', e => { if (moved > 6) { e.preventDefault(); e.stopPropagation(); } moved = 0; }, true);
    s.addEventListener('dragstart', e => e.preventDefault());
    s.addEventListener('wheel', e => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { e.preventDefault(); push(-e.deltaX); } }, { passive: false });
    // tabbing to a screen that is off to the side brings it in
    s.addEventListener('focusin', e => { const li = e.target.closest('li'); if (!li || !e.target.matches(':focus-visible')) return; const d = travel(s), f = d ? Math.min(1, Math.max(0, (li.offsetLeft + li.offsetWidth / 2 - innerWidth / 2) / d)) : 0; scrollTo({ top: (starts[i] - .5 + (.16 + .68 * f) * lens[i]) * unit() + 1, behavior: 'instant' }); });
  });
  addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', () => { onScroll(); roll(); });
  // links to a section go to its step, since all panels share one screen
  const jump = (id, how) => { const k = panels.findIndex(p => p.id === id); if (k >= 0) PAGE.goTo(k, how); return k >= 0; };
  document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (a && jump(a.hash.slice(1), 'instant')) { e.preventDefault(); try { history.replaceState(null, '', a.hash); } catch {} } });
  addEventListener('hashchange', () => jump(location.hash.slice(1), 'instant'));

  /* ---------- put your own name on the wall: every letter typed turns a block ---------- */
  const say = $('#say'), word = $('#word'), hint = $('#hint'), ask = hint.textContent, root = document.documentElement;
  // up to three rows of five; short words get a row each, longer ones run on
  function rowsOf(text) {
    const words = text.split(' ').filter(Boolean); if (!words.length) return ['TYPE', 'YOUR', 'NAME'];
    if (words.length === 1 && words[0].length <= 5) return ['', words[0], ''];
    const lines = ['']; for (let w of words) { while (w) { const cur = lines.at(-1), room = 5 - cur.length - (cur ? 1 : 0); if (cur && w.length > room) { lines.push(''); continue; } lines[lines.length - 1] = (cur ? cur + ' ' : '') + w.slice(0, cur ? w.length : 5); w = cur ? '' : w.slice(5); } }
    return { rows: [0, 1, 2].map(i => lines[i] || ''), over: lines.length > 3 };
  }
  function typed() {
    const raw = word.value.normalize('NFD').replace(/[\u0300-\u036f\ufe0f]/g, '').toUpperCase().replace(/['‘`]/g, '’').replace(/[❤♡💚💙💜🧡💛🖤]/gu, '♥'), ok = raw.replace(/[^A-Z0-9 !?&+.’♥-]/gu, ''), out = rowsOf(ok);
    PAGE.write?.(Array.isArray(out) ? out : out.rows); hint.textContent = raw !== ok ? 'Only A to Z, numbers and ! ? & fit on a block' : out.over ? 'That’s all fifteen blocks' : ask;
  }
  PAGE.startWriting = () => { if (!root.classList.contains('live')) return; say.hidden = false; PAGE.writing = say; root.classList.add('writing'); word.value = ''; typed(); PAGE.refit?.(); word.focus({ preventScroll: true }); };
  PAGE.endWriting = () => { if (!PAGE.writing) return; PAGE.writing = null; say.hidden = true; root.classList.remove('writing'); PAGE.refit?.(); if (root.contains($('#write'))) $('#write').focus({ preventScroll: true }); };
  $('#write').addEventListener('click', PAGE.startWriting); $('#back').addEventListener('click', PAGE.endWriting); word.addEventListener('input', typed);
  say.addEventListener('submit', e => { e.preventDefault(); word.blur(); }); say.addEventListener('keydown', e => { if (e.key === 'Escape') PAGE.endWriting(); });
  PAGE.keys = () => document.activeElement === word && matchMedia('(pointer:coarse)').matches; for (const t of ['focus', 'blur']) word.addEventListener(t, () => setTimeout(() => PAGE.refit?.(), 60));
  visualViewport?.addEventListener('resize', () => PAGE.refit?.());

  /* ---------- one screen, full size ---------- */
  const look = $('#look'), pic = $('img', look); let set = [], at = 0;
  function open(i) {
    at = (i + set.length) % set.length; const b = set[at], im = $('img', b); pic.src = b.dataset.full || im.currentSrc || im.src; pic.alt = im.alt; $('#cap').textContent = b.nextElementSibling.textContent;
    const long = !!b.dataset.full || im.width > im.height, v = $('.view', look); v.className = `view ${long ? 'long' : 'fit'}`; v.scrollTop = 0; if (!look.open) look.showModal();
  }
  document.addEventListener('click', e => { const b = e.target.closest('.shot'); if (!b) return; set = $$('.shot', b.closest('.strip')).filter(o => o.offsetParent); open(set.indexOf(b)); });
  $('#shut').addEventListener('click', () => look.close()); $('#prev').addEventListener('click', () => open(at - 1)); $('#next').addEventListener('click', () => open(at + 1));
  look.addEventListener('click', e => { if (e.target.matches('.view')) look.close(); });
  look.addEventListener('keydown', e => { if (e.key === 'ArrowRight') open(at + 1); if (e.key === 'ArrowLeft') open(at - 1); });

  /* ---------- my tools: scrolling goes through the projects, and lights the blocks each one is built with ---------- */
  {
    const kit = panels.findIndex(p => p.id === 'tools'), told = $('.said', panels[kit]), ask = told.textContent;
    const made = $$('.made li', panels[kit]).map(li => ({ li, name: $('button', li).textContent, line: $('span', li).textContent, uses: $('span', li).textContent.split(/, | and /) })), more = made.length - 1;
    const ALSO = { 'CI/CD': 'This site: each change goes live through GitHub Actions', 'TypeScript': 'web apps at AspireInfolabs', 'Node.js': 'web apps at AspireInfolabs', 'REST APIs': 'eight years of web apps at AspireInfolabs' };
    const list = a => a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a.at(-1) : a[0];
    const tell = (name, line) => { told.textContent = ''; const b = document.createElement('b'); b.textContent = name; told.append(b, line + '.'); };
    let project = null;
    function kitTo() { // which project this point of the scroll belongs to; the first stretch is all of them
      const i = PAGE.step === kit ? Math.min(more, Math.floor(PAGE.local * (made.length + 1)) - 1) : null; if (i === project) return; project = i;
      made.forEach((m, k) => m.li.classList.toggle('now', k === i)); PAGE.lights = i === null || i < 0 || i === more ? null : made[i].uses;
      if (i >= 0 && i !== null) tell(i === more ? 'I also use' : made[i].name, made[i].line); else told.textContent = ask;
    }
    made.forEach((m, i) => $('button', m.li).addEventListener('click', () => scrollTo({ top: (starts[kit] - .5 + (i + 1.5) / (made.length + 1) * lens[kit]) * unit() + 1, behavior: calm ? 'auto' : 'smooth' })));
    PAGE.said = name => { // a block was tapped: where that tool was used
      if (PAGE.lights?.one === name) return; const on = made.filter((m, i) => i < more && m.uses.includes(name)); made.forEach(m => m.li.classList.toggle('now', on.includes(m)));
      PAGE.lights = Object.assign([name], { one: name }); const where = [...on.map(m => m.name), ...ALSO[name] ? [ALSO[name]] : []]; tell(name, where.length ? list(where) : 'Part of my wider toolkit');
    };
    onKit = kitTo; kitTo();
  }

  const copy = $('#copy');
  copy.addEventListener('click', async () => {
    let ok = true; const m = $('#mail');
    try { await navigator.clipboard.writeText(m.textContent); } catch { ok = false; const r = document.createRange(); r.selectNodeContents(m); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
    copy.textContent = ok ? 'Copied' : 'Selected, now copy it'; setTimeout(() => copy.textContent = 'Copy my email', 2200);
  });
  onScroll();
  if (location.hash) requestAnimationFrame(() => jump(location.hash.slice(1), 'instant'));
}
