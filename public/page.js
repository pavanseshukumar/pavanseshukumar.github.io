// Scroll steps, the block scrollbar, panels, links and copy. Works with or without the 3D wall.
// blocks.js reads window.PAGE for the scroll position and tells it when a block is tapped.
{
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, stage = $('#stage'), panels = $$('.p'), last = panels.length - 1;
  const PAGE = window.PAGE = { writing: null, playing: null, hue: '#a6ff2e', moved: -1e9, lights: null, step: 0, local: .5, calm, panels, beat: 0 };
  /* ---------- the start ---------- */
  const html = document.documentElement; setTimeout(() => html.classList.remove('boot'), 80);
  // a refresh plays the opening again from the top; a link to a section, or the back button, goes straight there
  try { if (!location.hash && performance.getEntriesByType('navigation')[0]?.type === 'reload') { history.scrollRestoration = 'manual'; scrollTo(0, 0); addEventListener('load', () => setTimeout(() => history.scrollRestoration = 'auto', 400)); } } catch {}
  // where the name stands: x, y, width, height. blocks.js builds the wall in the same place.
  const tall = matchMedia('(max-width:639px),(max-width:899px) and (orientation:portrait)');
  const pin = $('.pin'); PAGE.view = () => pin.clientHeight || innerHeight; // the height that can be seen, for the words and the wall alike
  PAGE.nameRect = (W = html.clientWidth, h = PAGE.view()) => {
    const t = i => $('.t', panels.at(i)).offsetHeight, pad = tall.matches ? 14 : Math.max(24, Math.min(64, W * .044));
    if (tall.matches) return [pad, 62, W - pad * 2, Math.max(196, Math.min(W * 1.5, h - 62 - Math.max(t(0), t(-1)) - 60))];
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
  { const k = panels.findIndex(p => p.id === 'about'); stage.style.setProperty('--hold', `${((starts[k] + .2) * 68).toFixed(1)}svh`); } // where a flick is caught: just after the photo has landed
  // k may carry a fraction: 4.5 is half a panel further on than where 4 lands
  PAGE.goTo = (k, how = 'smooth') => { const i = Math.min(last, Math.round(k)), land = panels[i].classList.contains('in') ? -.32 : 0; scrollTo({ top: Math.max(0, (starts[i] + land + (k - i) * lens[i]) * unit() + 1), behavior: calm ? 'auto' : how }); };

  // a story panel has three beats, one for each row of blocks
  const beats = panels.map(p => $$('.beats p', p));
  PAGE.goBeat = b => scrollTo({ top: (starts[PAGE.step] - .5 + (b + .5) / 3 * lens[PAGE.step]) * unit() + 1, behavior: calm ? 'auto' : 'smooth' });

  /* ---------- the scrollbar: one small block for each section, lit in that section's colour ---------- */
  const rail = $('#rail'), slot = $('.slot', rail), tag = $('p', rail), sum = starts[last] + lens[last];
  const shade = p => p.style.getPropertyValue('--k').trim() || ('ink' in p.dataset ? '#fffdf6' : p.matches('.hue,.in') ? '#fff' : 'var(--lime)'), bits = lens.map(n => { const i = document.createElement('i'); i.style.setProperty('--n', n); slot.append(i); return i; });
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

  let onKit = () => {}, still = 0;
  function onScroll() {
    clearTimeout(still); still = setTimeout(() => html.classList.toggle('catch', scrollY <= 10), 160); // the stop at the photo is set only once the page rests at the top
    const u = Math.max(0, scrollY / unit()) + .5; let k = last; while (k && u < starts[k]) k--;
    PAGE.local = Math.min(1, (u - starts[k]) / lens[k]); PAGE.moved = performance.now(); roll();
    PAGE.beat = Math.max(0, Math.min(2, Math.floor(PAGE.local * 3))); beats[k].forEach((p, i) => p.classList.toggle('now', i === PAGE.beat));
    if (k === PAGE.step && onScroll.ran) return onKit();
    if (onScroll.ran && PAGE.writing) PAGE.endWriting(); PAGE.stopGame?.();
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

  /* ---------- a round on the wall: three words in one minute ---------- */
  {
    const p = $('#play'), clue = $('#clue', p), end = $('#end', p), TIME = 60, WORDS = 3;
    const CLUES = {
      BUILD: 'What I do most days', PHONE: 'Pass it around the room', MOVIE: 'The release board is full of these', HABIT: 'Comes before Loop, in an app of mine', PIXEL: 'The smallest dot on a screen', QUERY: 'A question for a database',
      DEBUG: 'Find out why it broke', CLOUD: 'Where servers live', LOGIN: 'PlayGarage never asks for one', REACT: 'The library behind most of my screens', BOARD: 'Where a week of films is laid out', STACK: 'I work the whole of it',
      CACHE: 'Keep it close, load it faster', MERGE: 'Two branches become one', GAMES: 'PlayGarage has 35 of them', FRONT: 'The end people see',
    };
    const FITS = { DEBUG: ['BUDGE'], CLOUD: ['COULD'], LOGIN: ['LINGO'], REACT: ['TRACE', 'CRATE', 'CATER', 'CARET'], BOARD: ['BROAD'], STACK: ['TACKS'], GAMES: ['MAGES'] }; // the same letters, also a word
    let bag = [], word = '', mix = [], spots = [], left = 0, round = 0, score = 0, busy = true, was = 0, timers = [], best = 0; try { best = +localStorage.getItem('best-round') || 0; } catch {}
    const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const later = (f, ms) => timers.push(setTimeout(f, ms)), view = v => p.dataset.now = v, line = (el, head, text) => { el.textContent = ''; const b = document.createElement('b'); b.textContent = head; el.append(b, text); };
    const low = w => w === 'REACT' ? 'React' : w.toLowerCase();
    const G = { rows: ['     ', '     ', '     '], glow: Array(15).fill(1), no: -1e9 };
    function show(lit = 1.5) { // the answer on top, the letters in the middle, the time as five lamps
      G.rows = [[0, 1, 2, 3, 4].map(i => mix[spots[i]] || '_').join(''), mix.map((c, i) => spots.includes(i) ? ' ' : c).join(''), '•••••'];
      for (let i = 0; i < 5; i++) { G.glow[i] = spots[i] === undefined ? .75 : lit; G.glow[5 + i] = 1.4; }
    }
    const lamps = () => { for (let i = 0; i < 5; i++) G.glow[10 + i] = .06 + Math.max(0, Math.min(1, left / TIME * 5 - i)) * 1.1; };
    const ask = () => { line(clue, `Word ${round} of ${WORDS}`, CLUES[word]); const s = document.createElement('span'); s.className = 'sr'; s.textContent = `. Letters: ${mix.join(', ')}. Type the word.`; clue.append(s); };
    function next() {
      if (round === WORDS) return finish(); round++; word = bag.pop(); do mix = shuffle([...word]); while (mix.join('') === word || FITS[word]?.includes(mix.join('')));
      spots = []; show(); ask(); busy = true; later(() => busy = false, 450);
    }
    function check() {
      const got = spots.map(i => mix[i]).join(''), ok = got === word || FITS[word]?.includes(got); busy = true;
      later(() => {
        if (ok) { score++; show(2.1); PAGE.ripple?.(2); line(clue, 'Yes', got === word ? `The word was ${low(word)}` : `${got[0] + got.slice(1).toLowerCase()} fits too`); later(next, 1150); }
        else { G.no = performance.now(); line(clue, 'Not that one', CLUES[word]); later(() => { spots = []; show(); busy = false; }, 560); }
      }, 520);
    }
    function finish() {
      busy = true; timers.forEach(clearTimeout); timers = []; const s = Math.ceil(left), all = score === WORDS;
      G.rows = (all ? ['GOT', 'ALL', 'THREE'] : left <= 0 && !score ? ['TIME', 'IS', 'UP'] : ['GOT', `${score} OF`, `${WORDS}`]).map(r => r.padEnd(5)); G.glow.fill(1.25); G.over = true; later(() => PAGE.ripple?.(7), 700);
      const top = all && s > best; if (top) { best = s; try { localStorage.setItem('best-round', s); } catch {} }
      line(end, all ? 'All three' : `${score} of ${WORDS}`, all ? `You had ${s} second${s === 1 ? '' : 's'} to spare${top ? '. That’s your best yet.' : `. Your best is ${best}.`}` : left <= 0 ? `Time’s up. The last word was ${low(word)}.` : 'Another round has new words.'); view('done');
    }
    function tick(t) { // the clock stops while a word is being checked, and while you are on another tab
      if (PAGE.playing !== G || G.over) return; const dt = Math.min(.1, (t - was) / 1000); was = t; if (!busy) left -= dt; lamps(); if (left <= 0) return finish(); requestAnimationFrame(tick);
    }
    PAGE.startGame = () => {
      if (!html.classList.contains('live')) return; const fresh = Object.keys(CLUES).filter(w => !bag.used?.includes(w)); bag = shuffle(fresh); bag.used = bag.slice(-WORDS);
      timers.forEach(clearTimeout); timers = []; round = score = 0; left = TIME; G.over = false; G.no = -1e9; PAGE.playing = G; html.classList.add('playing'); view('turn'); next(); timers.forEach(clearTimeout); timers = []; busy = true; later(() => busy = false, 1300); lamps();
      p.focus({ preventScroll: true }); was = performance.now(); requestAnimationFrame(tick);
    };
    PAGE.stopGame = () => { if (!PAGE.playing) return; PAGE.playing = null; timers.forEach(clearTimeout); timers = []; html.classList.remove('playing'); view('ask'); };
    PAGE.tapBlock = (r, c) => {
      if (G.over) return PAGE.startGame(); if (busy) return;
      if (r === 1 && !spots.includes(c)) spots.push(c); else if (r === 0 && spots[c] !== undefined) spots.splice(c, 1); else return;
      show(); if (spots.length === 5) check();
    };
    $('#start').addEventListener('click', PAGE.startGame); $('#again').addEventListener('click', PAGE.startGame); $('#stop').addEventListener('click', PAGE.stopGame);
    $('#skip').addEventListener('click', () => { // show the word, then go on
      if (busy) return; busy = true; const rest = [...mix.keys()]; spots = [...word].map(ch => rest.splice(rest.findIndex(i => mix[i] === ch), 1)[0]); show(.8); line(clue, 'Skipped', `The word was ${low(word)}`); later(next, 1500);
    });
    addEventListener('keydown', e => {
      if (!PAGE.playing || G.over || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Escape') return PAGE.stopGame(); if (e.key === 'Backspace') { e.preventDefault(); if (spots.length) PAGE.tapBlock(0, spots.length - 1); return; }
      if (/^[a-z]$/i.test(e.key)) { const i = mix.findIndex((c, k) => c === e.key.toUpperCase() && !spots.includes(k)); if (i >= 0) PAGE.tapBlock(1, i); }
    });
  }

  /* ---------- the light: green, or the colour a visitor picks. It stays picked, on the short version too ---------- */
  {
    const door = $('#lamp'), box = door.parentNode, taps = $$('.hues button'), slide = $('#hue'), icon = $('link[rel="icon"]'), GREEN = '#b7ff3c'; let hue = 0;
    const parts = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), hex = a => '#' + a.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
    const bright = a => a.map(v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0);
    const lift = h => { let a = parts(h); for (let i = 0; i < 40 && bright(a) < .24; i++) a = a.map(v => v + (255 - v) * .06 + 1); return hex(a); }; // a dark colour is raised until letters lit with it can be read on black
    const inWall = h => { const a = parts(h), top = Math.max(...a); return hex(a.map(v => v - (top - v) * .12)); }; // the lamps bloom towards white, so the wall gets a slightly deeper tone
    const pure = d => hex([0, 8, 4].map(n => { const k = (n + d / 30) % 12; return 255 * (.64 - .36 * Math.max(-1, Math.min(k - 3, 9 - k, 1))); })); // hsl(d 100% 64%)
    const angle = h => { const [r, g, b] = parts(h), M = Math.max(r, g, b), c = M - Math.min(r, g, b); return !c ? 0 : ((M === r ? (g - b) / c + 6 : M === g ? (b - r) / c + 2 : (r - g) / c + 4) * 60) % 360; };
    function set(h, how) { // how: 'tap' for a choice, 'drag' while the slider moves, nothing when the page starts
      const c = lift(h), own = taps.find(t => t.dataset.hue === c); if (how !== 'drag') hue = angle(c); html.style.setProperty('--lime', c); PAGE.hue = c === GREEN ? '#a6ff2e' : inWall(c); PAGE.relight?.(how === 'tap');
      taps.forEach(t => { t.classList.toggle('on', t === own); t.setAttribute('aria-pressed', t === own); }); slide.classList.toggle('on', !own); slide.style.setProperty('--at', (hue / 359).toFixed(4)); slide.setAttribute('aria-valuenow', Math.round(hue)); slide.setAttribute('aria-valuetext', c);
      if (icon) icon.href = icon.href.replace(/%23[0-9a-f]{6}(?='%3E%3Cpath)/i, '%23' + c.slice(1)); if (how === 'tap') try { c === GREEN ? localStorage.removeItem('light') : localStorage.setItem('light', c); } catch {}
    }
    const turn = (d, how) => { hue = Math.max(0, Math.min(359, d)); set(pure(hue), 'drag'); if (how === 'tap') { try { localStorage.setItem('light', lift(pure(hue))); } catch {} PAGE.relight?.(true); } };
    const open = on => { if (on === box.classList.contains('open')) return; box.classList.toggle('open', on); door.setAttribute('aria-expanded', on); };
    let saved = ''; try { saved = localStorage.getItem('light') || ''; } catch {} set(/^#[0-9a-f]{6}$/i.test(saved) ? saved : GREEN);
    door.addEventListener('click', () => open(!box.classList.contains('open'))); taps.forEach(t => t.addEventListener('click', () => set(t.dataset.hue, 'tap')));
    addEventListener('pointerdown', e => { if (!box.contains(e.target)) open(false); }, true); box.addEventListener('keydown', e => { if (e.key === 'Escape') { open(false); door.focus(); } }); box.addEventListener('focusout', e => { if (e.relatedTarget && !box.contains(e.relatedTarget)) open(false); });
    const at = e => { const r = slide.getBoundingClientRect(); return (e.clientY - r.top - 7) / (r.height - 14) * 359; }; let held = false;
    slide.addEventListener('pointerdown', e => { held = true; slide.classList.add('held'); try { slide.setPointerCapture(e.pointerId); } catch {} turn(at(e)); });
    slide.addEventListener('pointermove', e => { if (held) turn(at(e)); });
    const drop = () => { if (!held) return; held = false; slide.classList.remove('held'); turn(hue, 'tap'); }; slide.addEventListener('pointerup', drop); slide.addEventListener('pointercancel', drop);
    slide.addEventListener('keydown', e => { const d = { ArrowDown: 6, ArrowRight: 6, ArrowUp: -6, ArrowLeft: -6, PageDown: 30, PageUp: -30, Home: -360, End: 360 }[e.key]; if (d) { e.preventDefault(); e.stopPropagation(); turn(hue + d, 'tap'); } });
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
