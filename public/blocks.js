// The wall: fifteen blocks, one light. Every section of the page is a face the blocks turn to.
// Units: 1 = 100 CSS pixels at the wall, so the wall lines up with the layout.
(async () => {
  const T = window.THREE, PAGE = window.PAGE, LETTERS = window.LETTERS;
  if (!T || !PAGE || !LETTERS) return PAGE?.flat();
  const { Group, Mesh, Vector2, Vector3, Vector4, Color } = T;
  const canvas = document.getElementById('gl'), calm = PAGE.calm, U = 100, COLS = 5, ROWS = 3;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);
  const near = (a, b, rate, dt) => calm ? b : mix(a, b, 1 - Math.exp(-dt * rate));

  /* ================= what each step shows ================= */
  // LIME is the light's own colour, one object shared by every section about me. A visitor can change it (PAGE.hue), and it glides there.
  const asLight = c => c.multiplyScalar(clamp(Math.pow(.75 / (c.r * .2126 + c.g * .7152 + c.b * .0722), .4), 1, 1.5)); // blue, violet and red look darker than green at the same strength, so their lamps burn brighter
  const LIME = asLight(new Color(PAGE.hue)), hueTo = LIME.clone(), WHITE = '#fff4e0';
  const full = rows => rows.map(r => r.slice(0, COLS).padEnd(COLS)), text = (a, b, c, o) => ({ kind: 'text', rows: full([a, b, c]), tint: LIME, ...o });
  const STATES = [
    text('PAVAN', 'SESHU', 'KUMAR', { at: 'name' }),
    { kind: 'image', tex: 'pavan', tint: WHITE },
    // each row of tools is one layer: the screens, the server, and what keeps it running. The words come from the page.
    { kind: 'words', tint: LIME, grid: [3, 5], words: [...document.querySelectorAll('#tools .tools li')].map(li => li.textContent) },
    text('8 YRS', '100K+', 'LED 4', { tint: LIME, gain: 1.15, beats: true, beat: 0 }),
    // each project: its device on a clean wall, the same wall left clear for its screens, then the decision behind it, one row at a time
    ...[
      ['#b5142b', 'movie', ['WEEK', 'OR', 'MONTH'], '#ff4456'], ['#ffc91f', 'play', ['PASS', 'THE', 'PHONE'], '#ffc629'], ['#e2d6c3', 'mithi', ['SHE', 'RUNS', 'IT'], '#ffcf8f'],
      ['#1b3a57', 'habit', ['NO', 'SCORE', 'KEPT'], '#ff7d66'], ['#2ccabb', 'common', ['SAME', 'FACES', 'AGAIN'], '#2fdcd0'],
    ].flatMap(([color, show, rows, tint]) => [{ kind: 'plain', color, show }, { kind: 'plain', color }, text(...rows, { tint, gain: 1.25, beats: true, beat: 0 }), ...show === 'play' ? [text('PLAY', 'A', 'ROUND', { tint, gain: 1.25, start: true })] : []]),
    // client work: a device where there are real screens to show, and a light of its own colour where there are not
    { kind: 'plain', color: '#4f2f8c', show: 'happily' }, { kind: 'plain', color: '#4f2f8c' },
    { kind: 'plain', color: '#e0842a', show: 'fitness' }, { kind: 'plain', color: '#e0842a' }, text('AI', 'SETS', 'EXAMS', { tint: '#ab88ff', gain: 1.5 }),
    text('2014', '2018', '2026', { hot: 0 }), text('2014', '2018', '2026', { hot: 1 }), text('2014', '2018', '2026', { hot: 2 }),
    text('LET’S', 'BUILD', 'YOURS', { at: 'name' }),
    text('', '', '', { tint: '#ffc629', game: true }), // the round itself; page.js says what is on each block and how bright it is
    text('TYPE', 'YOUR', 'NAME', { at: 'name', live: true }), // whatever a visitor types
    text('', '', '', { at: 'name' }), // blank: how the blocks stand before the light comes on
  ];
  const BLANK = STATES.length - 1, WRITE = BLANK - 1, GAME = BLANK - 2, stepNow = () => PAGE.writing ? WRITE : PAGE.playing ? GAME : PAGE.step, cols = n => STATES[n].grid?.[0] || COLS, rows = n => STATES[n].grid?.[1] || ROWS;
  const same = (a, b) => { const p = STATES[a], q = STATES[b]; return p && q && p.kind === q.kind && (p.kind === 'plain' ? p.color === q.color : p.kind === 'text' && p.rows.join() === q.rows.join()); };

  /* ================= renderer ================= */
  let renderer;
  try { renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); } catch { return PAGE.flat(); }
  renderer.autoClear = false; renderer.toneMapping = T.NoToneMapping; renderer.outputColorSpace = T.LinearSRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
  const scene = new T.Scene(), world = new Group(), camera = new T.PerspectiveCamera(26, 1, .5, 90); scene.add(world); scene.background = new Color('#030303');
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  { // a dark studio with three long softboxes: these are the lines that slide along the blocks
    const s = new T.Scene(), box = (w, h, x, y, z, k) => { const m = new Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new Color(k, k, k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    s.background = new Color(.012, .012, .014); box(1.2, 9, -7, 2, 4, 9); box(9, .9, 1, 8, 3, 7); box(.7, 7, 8, 0, 2, 5); box(12, 5, 0, -9, 2, .12); box(.5, 14, 2.6, 0, 9, 2.6); box(.16, 14, 4.2, 0, 8.5, 3.4); box(7, .5, -4, 3.4, 9, 1.1);
    scene.environment = new T.PMREMGenerator(renderer).fromScene(s, .015).texture;
  }
  const key = new T.DirectionalLight('#fff3e2', 0); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 5; key.shadow.bias = -.0006; key.shadow.normalBias = .03;
  const fillL = new T.HemisphereLight('#ffffff', '#40384a', 0); scene.add(key, key.target, fillL);

  /* ================= the light, shared by every material ================= */
  const L = { pos: { value: new Vector3() }, radius: { value: 3 }, mirror: { value: new Vector2() }, base: { value: .5 }, on: { value: 0 }, time: { value: 0 } };
  const LIGHT = `uniform vec3 uL; uniform float uR,uBase,uOn; uniform vec2 uMir;
    float lightAt(vec3 p){ if(uMir.x>.5) p.y=uMir.y-p.y; vec2 d=(p.xy-uL.xy)/uR; return uOn*(uBase+1.7/(1.+dot(d,d)*4.5)); }`;
  // How the wall ends: full light inside this rectangle, then a slow fade into the dark
  const F = { uCen: { value: new Vector2() }, uHalf: { value: new Vector2(1, 1) }, uFall: { value: new Vector2(1, 1) }, uTop: { value: 1.9 } };
  const FADE = `uniform vec2 uCen,uHalf,uFall; uniform float uTop; float fadeAt(vec3 p){ if(uMir.x>.5) p.y=uMir.y-p.y; vec2 d=max(abs(p.xy-uCen)-uHalf,0.)/uFall; if(p.y>uCen.y) d.y*=uTop; float k=1.-smoothstep(0.,1.,length(d)); return k*k; }`;
  const shared = { uL: L.pos, uR: L.radius, uBase: L.base, uOn: L.on, uMir: L.mirror };

  /* ================= geometry ================= */
  const HALF = .17, BEV = .022;
  function round(w, h, r, out) {
    const s = out || new T.Shape(), x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
    s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5); return s;
  }
  const lift = (shapes, d, b = BEV, seg = 3) => { const g = new T.ExtrudeGeometry(shapes, { depth: d - b, bevelSize: b, bevelOffset: -b, bevelThickness: b, bevelSegments: seg, curveSegments: 7 }); g.clearGroups(); return g; };
  const cache = {}, plateOf = A => cache['p' + A] ??= lift(round(1, A, .055), HALF);
  function flat(w, h, r) { const g = new T.ShapeGeometry(round(w, h, r), 8), p = g.attributes.position, uv = []; for (let i = 0; i < p.count; i++) uv.push(p.getX(i) / w + .5, p.getY(i) / h + .5); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); return g; }
  const faceOf = A => cache['f' + A] ??= flat(1 - BEV * 1.5, A - BEV * 1.5, .045);
  // A block with a letter cut out of it, in the proportion that suits the block.
  const SHAPES = { // drawn in the letters' own units: 1000 is the height of a capital
    '_': r => { const w = r * 420; return [['M', -w, 0], ['L', w, 0], ['L', w, 105], ['L', -w, 105], ['L', -w, 0]]; },
    '•': () => { const out = [], R = 200, n = 12, at = (a, q) => [Math.cos(a) * q, 500 + Math.sin(a) * q]; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, s = Math.PI / n; out.push(i ? ['Q', ...at(a - s, R / Math.cos(s)), ...at(a, R)] : ['M', ...at(a, R)]); } return out; },
  };
  function letterOf(ch, A) {
    const id = ch + A; if (cache[id]) return cache[id];
    // One scale for every letter: nothing is stretched, so all strokes stay equally thick.
    const h = Math.min(.74 * A, .745 / LETTERS[0].r), want = .745 / h; let set = LETTERS[0]; for (const m of LETTERS) if (Math.abs(m.r - want) < Math.abs(set.r - want)) set = m;
    const path = set.g[ch] || SHAPES[ch](set.r), k = Math.min(h, .745 / set.r) / 1000; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const s of path) for (let i = 1; i < s.length; i += 2) { x0 = Math.min(x0, s[i]); x1 = Math.max(x1, s[i]); y0 = Math.min(y0, s[i + 1]); y1 = Math.max(y1, s[i + 1]); }
    const cx = (x0 + x1) / 2, mid = '+-'.includes(ch) ? (y0 + y1) / 2 : 500, X = v => (v - cx) * k, Y = v => (v - mid) * k;
    const loops = []; let cur;
    for (const s of path) { if (s[0] === 'M') loops.push((cur = new T.Path()).moveTo(X(s[1]), Y(s[2])) && cur); else if (s[0] === 'L') cur.lineTo(X(s[1]), Y(s[2])); else if (s[0] === 'Q') cur.quadraticCurveTo(X(s[1]), Y(s[2]), X(s[3]), Y(s[4])); }
    const area = p => { const q = p.getPoints(6); let a = 0; for (let i = 0; i < q.length; i++) { const r = q[(i + 1) % q.length]; a += q[i].x * r.y - r.x * q[i].y; } return a; };
    const areas = loops.map(area), sign = Math.sign(areas.reduce((a, b) => Math.abs(b) > Math.abs(a) ? b : a, 0)), block = round(1, A, .055), isles = [];
    loops.forEach((p, i) => { if (Math.sign(areas[i]) === sign) block.holes.push(p); else { const s = new T.Shape(); s.curves = p.curves; isles.push(s); } });
    return cache[id] = lift([block, ...isles], HALF, .009, 2);
  }

  /* ================= materials ================= */
  // The body of a block: black lacquer, or a project's colour. Its cut edges carry the light from behind.
  function bodyMat(fades) {
    const m = new T.MeshPhysicalMaterial({ color: '#0b0b0d', roughness: .34, metalness: 0, clearcoat: 1, clearcoatRoughness: .24 }); m.uni = { uTint: { value: new Color(LIME) }, uPow: { value: 1 }, uEdge: { value: 1 } };
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, shared, m.uni, fades && F);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec2 vEdge;').replace('#include <project_vertex>', '#include <project_vertex>\n#ifdef USE_INSTANCING\nvW=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;\n#else\nvW=(modelMatrix*vec4(transformed,1.)).xyz;\n#endif\nvEdge=vec2(position.z,abs(normal.z));');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${LIGHT}\nvarying vec3 vW; varying vec2 vEdge; uniform vec3 uTint; uniform float uPow,uEdge;${fades ? FADE : ''}`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\nfloat side=1.-smoothstep(.2,.75,vEdge.y), deep=1.-clamp(vEdge.x/${HALF.toFixed(3)},0.,1.); totalEmissiveRadiance+=uTint*lightAt(vW)*uPow*uEdge*(side*(.03+deep*deep*.75)+(1.-side)*.016*max(0.,lightAt(vW)-uBase*uOn));`);
      if (fades) s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight*=fadeAt(vW)*uPow;\n#include <opaque_fragment>');
    };
    m.customProgramCacheKey = () => fades ? 'block-fades' : 'block'; return m;
  }
  const VS = 'varying vec3 vW; varying vec2 vUv; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }';
  // The lit floor inside a cut letter
  const glowMat = fades => new T.ShaderMaterial({ uniforms: { ...shared, ...(fades && F), uTint: { value: new Color(LIME) }, uPow: { value: 1 } }, vertexShader: VS, fragmentShader: `${LIGHT} ${fades ? FADE : ''} varying vec3 vW; uniform vec3 uTint; uniform float uPow; void main(){ float k=lightAt(vW); k=(k>1.? 1.+(k-1.)*.38 : k)*uPow${fades ? '*fadeAt(vW)' : ''}; gl_FragColor=vec4(mix(uTint,vec3(1.),smoothstep(1.,1.5,k)*.6)*(k*k*.95+k*.3)*1.75,1.); }` });
  // A slice of a picture, or a printed word, lit by the same light
  const printMat = () => new T.ShaderMaterial({ transparent: true, uniforms: { ...shared, uTint: { value: new Color(WHITE) }, uPow: { value: 1 }, uMap: { value: null }, uRect: { value: new Vector4(0, 0, 1, 1) }, uWord: { value: 0 }, uPick: { value: 0 }, uAlpha: { value: 1 } }, vertexShader: VS,
    fragmentShader: `${LIGHT} varying vec3 vW; varying vec2 vUv; uniform vec3 uTint; uniform float uPow,uWord,uPick,uAlpha; uniform sampler2D uMap; uniform vec4 uRect;
      void main(){ vec4 t=texture2D(uMap,uRect.xy+vUv*uRect.zw); float k=lightAt(vW)*uPow;
        if(uWord>.5){ vec3 c=mix(vec3(.86),uTint*1.5,clamp(smoothstep(.75,1.7,k)+uPick,0.,1.))*uOn*(1.+min(uPick,0.)*.74); gl_FragColor=vec4(c,t.a); if(uPick>.01) gl_FragColor=mix(gl_FragColor,vec4(uTint*(1.-smoothstep(0.,.6,t.a))*.66,1.),uPick); }
        else gl_FragColor=vec4(t.rgb*(.74*uOn+k*.2),uAlpha); }` });

  /* ================= pictures ================= */
  const white = (() => { const c = document.createElement('canvas'); c.width = c.height = 2; return new T.CanvasTexture(c); })();
  const asTexture = c => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = aniso; return t; };
  const TEX = {};
  const files = {}, got = name => files[name] ??= fetch(`img/${name}.webp`).then(r => r.blob()); // downloaded once, side by side
  async function load(name) {
    let im; try { im = await createImageBitmap(await got(name)); } catch { im = new Image(); im.src = `img/${name}.webp`; await im.decode(); }
    const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; c.getContext('2d').drawImage(im, 0, 0); TEX[name] = asTexture(c); TEX[name].ratio = im.width / im.height;
  }
  function wordSheet(st, A) { // fifteen upright words on one sheet, all in one size
    const id = 'sheet' + A; if (st[id]) return st[id];
    const [gc, gr] = st.grid, cw = 512, ch = Math.round(cw * A), c = document.createElement('canvas'), x = c.getContext('2d'); c.width = cw * gc; c.height = ch * gr; x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
    let px = Math.min(92, ch * .42); const font = () => x.font = `${px}px "Block Sans","Instrument Sans",sans-serif`; font(); while (Math.max(...STATES.flatMap(s => s.words || []).map(w => x.measureText(w).width)) > cw * .84) { px -= 1; font(); }
    st.words.forEach((w, i) => x.fillText(w, (i % gc + .5) * cw, (Math.floor(i / gc) + .52) * ch)); return st[id] = asTexture(c);
  }

  /* ================= the fifteen blocks ================= */
  const wall = new Group(); world.add(wall);
  function makeFace() {
    const g = new Group(), body = new Mesh(plateOf(1), bodyMat()), glow = new Mesh(faceOf(1), glowMat()), print = new Mesh(faceOf(1), printMat());
    body.castShadow = body.receiveShadow = true; glow.position.z = .1; print.position.z = HALF + .0015; g.add(body, glow, print); return { g, body, glow, print, A: 1, state: -1, pow: 1 };
  }
  const blocks = []; for (let i = 0; i < COLS * ROWS; i++) { const g = new Group(), a = makeFace(), b = makeFace(); g.add(a.g, b.g); wall.add(g); blocks.push({ i, c: i % COLS, r: Math.floor(i / COLS), g, front: a, back: b, now: -1, next: -1, t: 0, wait: 0, axis: 0, dir: 1, x: 0, y: 0, z: 0, vz: 0, rx: 0, ry: 0, pick: 0 }); }
  function dress(f, b, n, keep) { // put step n on this face of block b
    const st = STATES[n], A = shapeOf(n), ch = keep ?? (st.kind === 'text' ? st.rows[b.r][b.c] : ' '), cut = ch !== ' '; f.state = n; f.A = A; f.ch = ch;
    f.body.geometry = cut ? letterOf(ch, A) : plateOf(A); f.glow.visible = cut; f.glow.geometry = f.print.geometry = faceOf(A);
    const plain = st.kind === 'plain', m = f.body.material; m.color.set(plain ? st.color : '#0b0b0d'); m.roughness = plain ? .62 : .34; m.clearcoat = plain ? .18 : 1; m.envMapIntensity = plain ? .5 : 1;
    const tint = st.tint || st.color; m.uni.uTint.value.set(tint); m.uni.uEdge.value = plain ? .05 : 1; f.glow.material.uniforms.uTint.value.set(tint);
    f.print.visible = st.kind === 'image' || st.kind === 'words'; const u = f.print.material.uniforms; u.uTint.value.set(tint); u.uWord.value = st.kind === 'words' ? 1 : 0;
    if (st.kind === 'words') { u.uMap.value = wordSheet(st, A); const [gc, gr] = st.grid; u.uRect.value.set(b.i % gc / gc, 1 - (Math.floor(b.i / gc) + 1) / gr, 1 / gc, 1 / gr); }
    if (st.kind === 'image') { u.uMap.value = TEX[st.tex] || white; u.uRect.value.set(b.c / COLS, 1 - (b.r + 1) / ROWS, 1 / COLS, 1 / ROWS); } // the wall takes the photo's own shape, so nothing is cut off
  }

  // Once the blocks have landed they close up: a photo becomes one whole picture, a colour becomes a seamless studio wall.
  const whole = new Mesh(new T.BufferGeometry(), printMat()); whole.material.depthWrite = false; whole.visible = false; whole.renderOrder = 2; world.add(whole);
  const pool = (() => { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 128; const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, '#fff'); g.addColorStop(.5, '#777'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c); })();
  const studio = new Mesh(new T.PlaneGeometry(1, 1), new T.MeshStandardMaterial({ roughness: .8, envMapIntensity: .5, transparent: true, opacity: 0, emissiveMap: pool, emissiveIntensity: .3 })); studio.receiveShadow = true; studio.visible = false; studio.renderOrder = 1; world.add(studio);

  // The wall goes on: blank blocks around the fifteen, darker the further out they are
  const MORE = 150, more = new T.InstancedMesh(plateOf(1), bodyMat(true), MORE), slot = new T.Object3D(); more.frustumCulled = false; more.visible = false; more.count = 0; world.add(more); let spots = [], spotsFor = '';
  function layMore(w, gc, gr, A) { // same grid as the tools, carried on to the edges of the screen
    const id = [w.map(Math.round), gc, gr, W, H].join(); if (id === spotsFor) return; spotsFor = id; spots = []; more.geometry = plateOf(A);
    const cwp = w[2] / gc, chp = w[3] / gr, l = Math.ceil(w[0] / cwp) + 1, r = Math.ceil((W - w[0] - w[2]) / cwp) + 1, t = Math.ceil(w[1] / chp) + 1, b = Math.ceil((H - w[1] - w[3]) / chp) + 1;
    for (let y = -t; y < gr + b; y++) for (let x = -l; x < gc + r; x++) if (x < 0 || y < 0 || x >= gc || y >= gr) { const out = Math.hypot(Math.max(0, -x, x - gc + 1), Math.max(0, -y, y - gr + 1)); if (out < 3.6) spots.push([(w[0] - W / 2) / U + (x + .5) * cwp / U, (H / 2 - w[1]) / U - (y + .5) * chp / U, out, x * .8 + y * 1.3]); }
    spots.sort((a, b) => a[2] - b[2]); spots.length = Math.min(MORE, spots.length); more.count = spots.length;
  }

  const behind = new Mesh(new T.PlaneGeometry(1, 1), glowMat(true)); behind.position.z = -.75; world.add(behind); // the lamp room behind the wall
  // dust that only shows where the light is
  const dust = (() => { const n = 240, p = new Float32Array(n * 3), s = new Float32Array(n); for (let i = 0; i < n; i++) { p.set([Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random()], i * 3); s[i] = Math.random(); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('seed', new T.Float32BufferAttribute(s, 1));
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...shared, uT: L.time, uBox: { value: new Vector3(5, 5, 3) }, uTint: { value: new Color(LIME) }, uDpr: { value: 1 }, uShow: { value: 1 } }, vertexShader: `${LIGHT} attribute float seed; uniform float uT,uDpr; uniform vec3 uBox; varying float vK; void main(){ vec3 p=position; p.x+=sin(uT*.07+seed*40.)*.12; p.y=mod(p.y+1.+uT*(.008+seed*.018),2.)-1.; vec3 w=p*uBox; w.z=.6+position.z*uBox.z; vK=max(0.,lightAt(vec3(w.xy,0.))-uBase*uOn)*(.4+.6*sin(uT*(.6+seed)+seed*30.)); vec4 v=viewMatrix*vec4(w,1.); gl_Position=projectionMatrix*v; gl_PointSize=(1.2+seed*2.6)*uDpr; }`,
      fragmentShader: 'varying float vK; uniform vec3 uTint; uniform float uShow; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(uTint*1.4,smoothstep(.5,.1,d)*clamp(vK,0.,1.)*.55*uShow); }' }); const o = new T.Points(g, m); o.frustumCulled = false; world.add(o); return o; })();

  /* ================= the devices ================= */
  const hard = (c, r = .4, m = .2, o) => new T.MeshPhysicalMaterial({ color: c, roughness: r, metalness: m, clearcoat: .35, clearcoatRoughness: .3, ...o });
  const solid = (g, m) => { const o = new Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };
  const slab = (w, h, d, r, m, b = .02) => { const g = lift(round(w, h, r), d - b, b, 4); g.translate(0, 0, -(d - b) / 2); return solid(g, m); };
  const lay = o => (o.geometry.rotateX(-Math.PI / 2), o), at = (o, x, y, z) => (o.position.set(x, y, z), o);
  // A screen that plays: it blends between two parts of a sheet of real captures
  const film = () => new T.ShaderMaterial({ uniforms: { uMap: { value: white }, uA: { value: new Vector4(0, 0, 1, 1) }, uB: { value: new Vector4(0, 0, 1, 1) }, uMix: { value: 0 }, uLit: { value: 0 }, uSwipe: { value: 0 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 vUv; uniform sampler2D uMap; uniform vec4 uA,uB; uniform float uMix,uLit,uSwipe; vec3 at(vec4 r,vec2 p){ return texture2D(uMap,r.xy+clamp(p,0.,1.)*r.zw).rgb; }
      void main(){ vec3 a=at(uA,vUv), b=at(uB,vUv); vec3 c=mix(a,b,uMix); if(uSwipe>.5){ float e=1.-uMix; c=vUv.x<e? at(uA,vUv+vec2(uMix*.35,0.))*(1.-uMix*.5) : at(uB,vUv-vec2(e,0.)); } gl_FragColor=vec4(c*uLit*.98,1.); }` });
  const glass = new T.MeshPhysicalMaterial({ color: '#000', roughness: .04, metalness: 0, transparent: true, opacity: .1, clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: 1.6 });
  function phone() {
    const g = new Group(), f = film(); g.add(slab(1.56, 3.22, .19, .285, hard('#5a585f', .26, .9), .034), at(new Mesh(flat(1.485, 3.145, .25), hard('#050506', .15, 0)), 0, 0, .0965)); g.add(at(new Mesh(flat(1.4, 3.03, .205), f), 0, 0, .098), at(new Mesh(flat(1.485, 3.145, .25), glass), 0, 0, .101));
    for (const [y, h] of [[.62, .34], [.16, .52]]) g.add(at(slab(.034, h, .06, .012, hard('#6d6b73', .3, .9), .005), .79, y, 0)); g.film = f; return g;
  }
  function laptop(color) {
    const g = new Group(), f = film(), m = hard(color, .34, .75); g.add(at(lay(slab(3.5, 2.3, .1, .13, m, .02)), 0, .05, 0), at(lay(slab(3.05, 1.12, .012, .05, hard('#121114', .6), .004)), 0, .104, -.36), at(lay(slab(1.24, .7, .006, .05, hard('#8b898f', .3, .7), .002)), 0, .1015, .7));
    const keys = new T.InstancedMesh(new T.BoxGeometry(.186, .022, .146), hard('#3b3840', .5), 84), o = new T.Object3D(); for (let i = 0; i < 84; i++) { o.position.set((i % 14 - 6.5) * .213, .116, -.81 + Math.floor(i / 14) * .178); o.updateMatrix(); keys.setMatrixAt(i, o.matrix); } g.add(keys);
    const lid = new Group(); lid.position.set(0, .09, -1.13); lid.add(at(slab(3.5, 2.24, .07, .13, m, .018), 0, 1.12, 0), at(new Mesh(flat(3.44, 2.18, .11), hard('#050506', .15, 0)), 0, 1.12, .0355), at(new Mesh(flat(3.28, 2.05, .035), f), 0, 1.125, .037), at(new Mesh(flat(3.44, 2.18, .11), glass), 0, 1.12, .04)); g.add(lid); g.lid = lid; g.film = f; return g;
  }
  function telly() {
    const g = new Group(), f = film(), m = hard('#2a2a2e', .3, .8); g.add(slab(4, 2.3, .09, .07, m, .02), at(new Mesh(flat(3.96, 2.26, .055), hard('#050506', .15, 0)), 0, 0, .0455)); g.add(at(new Mesh(flat(3.88, 2.1825, .03), f), 0, .012, .047), at(new Mesh(flat(3.96, 2.26, .055), glass), 0, 0, .05));
    g.add(at(slab(.34, .34, .05, .02, m, .01), 0, -1.27, -.04), at(lay(slab(1.5, .62, .045, .1, m, .012)), 0, -1.43, .04)); g.film = f; return g;
  }
  const cell = (c, r, cols, rows) => new Vector4(c / cols, 1 - (r + 1) / rows, 1 / cols, 1 / rows);
  const SHOW = {
    happily: { sheet: 'happily', yaw: -.04, sway: 1, parts: [phone(), phone()], w: 3.6, h: 3.75 }, fitness: { sheet: 'fitness', yaw: -.12, sway: -1, parts: [laptop('#4a4a50')], w: 3.9, h: 3.2 },
    movie: { sheet: 'movie', yaw: .13, sway: 1, parts: [laptop('#dedade')], w: 3.9, h: 3.2 }, mithi: { sheet: 'mithi', yaw: -.13, sway: -1, parts: [laptop('#c8b7a2')], w: 3.9, h: 3.2 },
    play: { sheet: 'play', yaw: .1, sway: 1, parts: [telly(), phone()], tv: true, w: 4.3, h: 3.25 },
    habit: { sheet: 'habit', yaw: -.16, sway: -1, parts: [phone()], w: 1.95, h: 3.5 }, common: { sheet: 'common', yaw: .05, sway: 1, parts: [phone(), phone()], w: 3.6, h: 3.75 },
  };
  for (const k in SHOW) { const s = SHOW[k]; s.name = k; s.g = new Group(); s.spin = new Group(); s.g.add(s.spin); s.parts.forEach(p => s.spin.add(p)); world.add(s.g); s.in = 0; s.v = 0; s.from = 1; s.a = s.av = 0; s.g.visible = false; s.step = STATES.findIndex(x => x.show === k); }
  for (const k of ['common', 'happily']) { SHOW[k].parts[0].position.set(-.88, .2, -.3); SHOW[k].parts[1].position.set(.88, -.2, .3); }
  { const [a, c] = SHOW.play.parts; a.position.set(-.02, .28, -.2); c.scale.setScalar(.52); c.position.set(1.46, -.62, .95); c.rotation.y = -.16; }
  const onTV = [0, 1, 2, 3].map(i => new Vector4(0, 1 - (i + 1) / 4, 1024 / 1856, .25)), inHand = [0, 1, 2, 3].map(i => new Vector4((1024 + i % 2 * 416) / 1856, 1 - (Math.floor(i / 2) + 1) * 900 / 2304, 416 / 1856, 900 / 2304));
  const flow = (f, list, t, swipe) => { const x = clamp(t, 0, 1) * (list.length - 1), i = Math.min(list.length - 2, Math.floor(x)), u = f.uniforms; u.uA.value.copy(list[i]); u.uB.value.copy(list[i + 1]); u.uMix.value = ease(clamp((x - i - .25) / .5, 0, 1)); u.uSwipe.value = swipe ? 1 : 0; };
  function play(s, t) { // the products run as you scroll
    if (s.name === 'movie') { const f = s.parts[0].film.uniforms, h = .625 * (TEX.movie?.ratio || 1), y = ease(clamp((t - .44) / .5, 0, 1)) * (1 - h); f.uA.value.set(0, 1 - h - y, 1, h); f.uMix.value = 0; }
    else if (s.name === 'mithi') flow(s.parts[0].film, [0, 1, 2, 3, 4].map(i => cell(0, i, 1, 5)), (t - .4) / .55);
    else if (s.name === 'play') { flow(s.parts[0].film, onTV, (t - .3) / .6); flow(s.parts[1].film, inHand, (t - .36) / .6); }
    else if (s.name === 'habit') flow(s.parts[0].film, [0, 1, 2, 3, 4].map(i => cell(i % 3, Math.floor(i / 3), 3, 2)), (t - .12) / .72);
    else if (s.name === 'fitness') flow(s.parts[0].film, [0, 1, 2, 3].map(i => cell(0, i, 1, 4)), (t - .4) / .52);
    else if (s.name === 'happily') s.parts.forEach((p, i) => flow(p.film, [cell(i, 0, 2, 1), cell(i, 0, 2, 1)], 0));
    else s.parts.forEach((p, i) => flow(p.film, [0, 1, 2].map(c => cell(c, i, 3, 2)), (t - .3 - i * .08) / .55, true));
  }

  /* ================= wet floor: the same view, mirrored ================= */
  const quad = new T.PlaneGeometry(2, 2), flatCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), post = new T.Scene(), sheet = new Mesh(quad); sheet.frustumCulled = false; post.add(sheet);
  const target = (w, h, o) => new T.WebGLRenderTarget(Math.max(2, Math.round(w)), Math.max(2, Math.round(h)), { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, ...o });
  const floor = new Mesh(new T.PlaneGeometry(80, 40), new T.ShaderMaterial({ uniforms: { uMap: { value: null }, uRes: { value: new Vector2() }, uFade: { value: 1 }, uFar: { value: 6 } }, vertexShader: 'varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `varying vec3 vW; uniform sampler2D uMap; uniform vec2 uRes; uniform float uFade,uFar;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){ vec2 uv=gl_FragCoord.xy/uRes; float d=max(0.,vW.z+.4), wet=smoothstep(.3,.75,n(vW.xz*.9)*.65+n(vW.xz*2.7)*.35); float b=(.0015+d*.0045)*mix(1.6,.7,wet); vec3 c=vec3(0.); float s=0.;
        for(int i=0;i<9;i++){ float a=(float(i)-4.)/4., w=1.-abs(a)*.7; c+=min(texture2D(uMap,uv+vec2((h(uv*913.+float(i))-.5)*b*.8,a*b*3.2)).rgb,vec3(6.))*w; s+=w; }
        c/=s; gl_FragColor=vec4(c*mix(.12,.42,wet)*exp(-d/uFar)*uFade+vec3(.0035),1.); }` })); floor.rotation.x = -Math.PI / 2; scene.add(floor);

  /* ================= film stock: bloom, light shafts, tone, grain ================= */
  const pass = (fs, u) => new T.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'varying vec2 vUv; uniform sampler2D uMap; uniform vec2 uPx; ' + fs });
  const down = pass('uniform float uCut; void main(){ vec3 c=(texture2D(uMap,vUv+uPx*vec2(-1,-1)).rgb+texture2D(uMap,vUv+uPx*vec2(1,-1)).rgb+texture2D(uMap,vUv+uPx*vec2(-1,1)).rgb+texture2D(uMap,vUv+uPx*vec2(1,1)).rgb)*.25; float m=max(c.r,max(c.g,c.b)); c*=mix(1.,smoothstep(uCut,uCut+.9,m),step(.01,uCut)); gl_FragColor=vec4(min(c,vec3(9.)),1.); }', { uMap: { value: null }, uPx: { value: new Vector2() }, uCut: { value: 0 } });
  const up = pass('uniform sampler2D uAdd; uniform float uK; void main(){ vec3 c=texture2D(uMap,vUv).rgb*4.; vec2 o=uPx; c+=(texture2D(uMap,vUv+vec2(o.x,0)).rgb+texture2D(uMap,vUv-vec2(o.x,0)).rgb+texture2D(uMap,vUv+vec2(0,o.y)).rgb+texture2D(uMap,vUv-vec2(0,o.y)).rgb)*2.; c+=texture2D(uMap,vUv+o).rgb+texture2D(uMap,vUv-o).rgb+texture2D(uMap,vUv+vec2(o.x,-o.y)).rgb+texture2D(uMap,vUv+vec2(-o.x,o.y)).rgb; gl_FragColor=vec4(texture2D(uAdd,vUv).rgb+c/16.*uK,1.); }', { uMap: { value: null }, uAdd: { value: null }, uPx: { value: new Vector2() }, uK: { value: .85 } });
  const shaft = pass('uniform vec2 uSun; uniform float uSeed; float h(vec2 p){ return fract(sin(dot(p,vec2(12.98,78.23))+uSeed)*43758.5); } void main(){ vec2 d=(uSun-vUv)*.62/28.; vec2 p=vUv+d*h(gl_FragCoord.xy); vec3 c=vec3(0.); float w=1.; for(int i=0;i<28;i++){ c+=texture2D(uMap,p).rgb*w; w*=.945; p+=d; } gl_FragColor=vec4(c/28.,1.); }', { uMap: { value: null }, uPx: { value: new Vector2() }, uSun: { value: new Vector2(.5, .5) }, uSeed: { value: 0 } });
  const finish = pass(`uniform sampler2D uBloom,uShaft; uniform float uB,uS,uT,uV; float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233))+uT)*43758.5453); }
    vec3 tone(vec3 c){ float x=min(c.r,min(c.g,c.b)), o=x<.08? x-6.25*x*x : .04; c-=o; float p=max(c.r,max(c.g,c.b)); if(p<.76) return c; float d=.24, n=1.-d*d/(p+d-.76); c*=n/p; float g=1.-1./(.15*(p-n)+1.); return mix(c,vec3(n),g); }
    void main(){ vec2 q=vUv-.5; float r=dot(q,q); vec2 ca=q*r*.006; vec3 c=vec3(texture2D(uMap,vUv+ca).r,texture2D(uMap,vUv).g,texture2D(uMap,vUv-ca).b); c+=texture2D(uBloom,vUv).rgb*uB+texture2D(uShaft,vUv).rgb*uS; c*=1.-uV*smoothstep(.12,.75,r); c=tone(c*1.04); c=mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,c)); c+=(h(gl_FragCoord.xy*.7)-.5)*.022; gl_FragColor=vec4(c,1.); }`,
    { uMap: { value: null }, uPx: { value: new Vector2() }, uBloom: { value: null }, uShaft: { value: null }, uB: { value: .5 }, uS: { value: .9 }, uT: { value: 0 }, uV: { value: .5 } });
  let W = 0, H = 0, D = 10, main, mirror, chain = [], ups = [], rays, veil, quality = 1, small = false; const tall = matchMedia('(max-width:639px),(max-width:899px) and (orientation:portrait)');
  function size(force) {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h || (!force && w === W && h === H)) return; W = w; H = h; small = tall.matches;
    const dpr = Math.min(devicePixelRatio || 1, small ? 2 : 1.6) * quality; renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); const rw = Math.round(W * dpr), rh = Math.round(H * dpr);
    [main, mirror, rays, veil, ...chain, ...ups].forEach(t => t?.dispose()); main = target(rw, rh, { depthBuffer: true, samples: 4 }); mirror = target(rw * .4, rh * .4, { depthBuffer: true, samples: 0 }); chain = []; ups = [];
    for (let i = 1; i <= 6; i++) { chain.push(target(rw / 2 ** i, rh / 2 ** i)); ups.push(target(rw / 2 ** i, rh / 2 ** i)); } rays = target(rw / 4, rh / 4); veil = target(rw / 4, rh / 4);
    camera.aspect = W / H; D = H / U / 2 / Math.tan(camera.fov * Math.PI / 360); camera.far = D + 40; camera.updateProjectionMatrix(); floor.material.uniforms.uRes.value.set(rw, rh); dust.material.uniforms.uDpr.value = dpr; dust.material.uniforms.uBox.value.set(W / U * .6, H / U * .6, 3); wants = null;
  }
  const blit = (m, src, dst, px) => { m.uniforms.uMap.value = src; if (px) m.uniforms.uPx.value.set(1 / px.width, 1 / px.height); sheet.material = m; renderer.setRenderTarget(dst); renderer.render(post, flatCam); };

  /* ================= where the wall stands at each step ================= */
  let wants = null;
  function places() { // a rectangle in CSS pixels for every step
    const h = PAGE.view(), pad = small ? 14 : clamp(W * .044, 24, 64), bleed = [-W * .03, -h * .03, W * 1.06, h * 1.06], photo = TEX.pavan?.ratio || .753;
    const text = PAGE.panels.map(p => p.querySelector('.t').offsetHeight), years = Math.max(...PAGE.panels.map((_, i) => STATES[i].hot === undefined ? 0 : text[i]));
    const all = STATES.map((st, i) => {
      if (st.kind === 'plain') return bleed; const own = st.hot === undefined ? text[i] ?? text[0] : years;
      let r; if (st.live && small) { const top = PAGE.writing ? PAGE.writing.getBoundingClientRect().bottom + 14 : 150, seen = Math.min(PAGE.keys?.() ? h * .57 : h, window.visualViewport?.height || h); // stay above the phone's keyboard, which a framed page cannot measure
        return [pad, top, W - pad * 2, clamp(seen - top - 16, 150, W * 1.35)]; }
      if (st.at) r = PAGE.nameRect(W, h);
      else if (small) r = [pad, 62, W - pad * 2, clamp(h - own - (st.kind === 'words' ? 92 : 40), 200, W * (st.kind === 'words' ? 1.32 : 1.45))]; else r = [W * .43, 88, W * .57 - pad, h - 88 - Math.max(70, h * .1)];
      if (st.kind === 'image') { const hh = Math.min(r[3], r[2] / photo), ww = hh * photo; r = [r[0] + (r[2] - ww) * (small ? .5 : .62), r[1] + (small ? (r[3] - hh) / 2 : 0), ww, hh]; }
      return r;
    }); all[GAME] = all[STATES.findIndex(s => s.start)]; return all;
  }
  const rectOf = n => (wants ||= places())[n], shapeOf = n => { const w = rectOf(n); return Math.round(clamp((w[3] / rows(n)) / (w[2] / cols(n)), .3, 2.3) * 20) / 20; };

  /* ================= hands on: light, taps, turning a device ================= */
  const hand = { x: 0, y: 0, on: 0, until: 0, down: false, dx: 0 }, rings = [], ray = new T.Raycaster(), ptr = new Vector2();
  const wake = () => idleAt = performance.now() + 2500; let idleAt = 0;
  addEventListener('pointermove', e => { if (e.target.closest?.('.lamp')) return; hand.x = e.clientX; hand.y = e.clientY; hand.until = performance.now() + (e.pointerType === 'mouse' ? 1e9 : 2600); wake(); if (hand.down) { const s = SHOW[STATES[PAGE.step].show]; if (s) { const d = (e.clientX - hand.dx) * .009; s.a += d; s.av = d * 60; } hand.dx = e.clientX; hand.moved += Math.abs(e.movementX || 1); } else if (e.pointerType === 'mouse' && STATES[PAGE.step].words && !e.target.closest?.('a,button') && performance.now() - PAGE.moved > 350) { const b = hit(e.clientX, e.clientY); if (b) pick(b); } }, { passive: true });
  addEventListener('touchmove', e => { hand.x = e.touches[0].clientX; hand.y = e.touches[0].clientY; hand.until = performance.now() + 2600; }, { passive: true });
  document.querySelector('.pin').addEventListener('pointerdown', e => { if (e.target.closest('a,button,.lamp')) return; hand.down = true; hand.dx = hand.x = e.clientX; hand.y = e.clientY; hand.moved = 0; hand.t = e.timeStamp; hand.until = performance.now() + (e.pointerType === 'mouse' ? 1e9 : 2600); });
  addEventListener('pointerup', e => { if (hand.down && hand.moved < 8 && e.timeStamp - hand.t < 500) tap(e.clientX, e.clientY); hand.down = false; }); addEventListener('pointercancel', () => hand.down = false);
  function hit(x, y) { ptr.set(x / W * 2 - 1, 1 - y / H * 2); ray.setFromCamera(ptr, camera); const o = ray.intersectObjects(blocks.map(b => b.g), true)[0]; if (!o) return null; let g = o.object; while (g.parent !== wall) g = g.parent; return blocks.find(b => b.g === g); }
  PAGE.relight = wave => { asLight(hueTo.set(PAGE.hue)); wake(); hand.x = W * .5; hand.y = H / 2 - blocks[7].y * U; hand.until = performance.now() + 2600; /* the light comes to the middle of the wall, so the colour can be seen */ if (wave && !intro.on) rings.push({ x: blocks[7].x, y: blocks[7].y, t: 0 }); };
  PAGE.ripple = i => { const b = blocks[i]; rings.push({ x: b.x, y: b.y, t: 0 }); wake(); };
  const pick = b => PAGE.said(STATES[PAGE.step].words[b.i]); let litFor = null; // page.js answers with the names to light
  function tap(x, y) {
    const s = SHOW[STATES[PAGE.step].show]; if (s) { ptr.set(x / W * 2 - 1, 1 - y / H * 2); ray.setFromCamera(ptr, camera); if (ray.intersectObject(s.g, true).length) PAGE.goTo(PAGE.step + 1); return; }
    const b = hit(x, y); if (!b) return; if (PAGE.playing) { wake(); return PAGE.tapBlock(b.r, b.c); } if (STATES[stepNow()].start) return PAGE.startGame(); rings.push({ x: b.x, y: b.y, t: 0 }); wake();
    if (STATES[stepNow()].kind === 'words') pick(b); else if (STATES[stepNow()].beats) PAGE.goBeat(b.r);
  }

  /* ================= the opening ================= */
  // One light in a dark room. Fifteen blocks tumble in and close around it, the middle one last.
  // A short dark beat, then the light sweeps from left to right and the name turns over behind it.
  const intro = { on: !calm && PAGE.step === 0, k: 0, sealed: false }, FLIPS = 1.36; intro.k = +intro.on;
  for (const b of blocks) {
    const q = s => { const v = Math.sin((b.i + 1) * s) * 43758.5453; return v - Math.floor(v) - .5; }, far = Math.hypot(b.c - 2, (b.r - 1) * 1.2);
    b.from = { x: b.c === 2 ? [-.9, .25, .9][b.r] : (b.c - 2) * .8 + q(12.9) * .7, y: b.c === 2 ? [2.1, 2.7, -2.1][b.r] : (b.r - 1) * -1.2 + q(78.2) * .7, z: far ? .2 + (q(39.4) + .5) * .18 : .4, rx: q(4.1) * 3.6, ry: q(9.7) * 3.6, rz: q(23.3) * 1.8, at: .1 + (2.34 - far) * .15 };
  }
  // the lamp's strength over time: up, almost out as the last block lands, then a flash that settles
  const glowAt = t => t < 1.12 ? 1 : t < FLIPS ? mix(1, .3, ease((t - 1.12) / (FLIPS - 1.12))) : 1 + .7 * Math.exp(-(t - FLIPS) * 2.4) - .7 * Math.exp(-(t - FLIPS) * 14);

  /* ================= every frame ================= */
  let time = 0, first = true, burst = 0, lastStep = 0, born = 0; const R = [0, 0, 1, 1], room = { full: 0, img: 0, wide: 0, gap: 1 }, cam = { x: 0, y: 0 }, lp = new Vector3(0, 0, 0);
  function flip(b, to, from, quick) { b.next = to; dress(b.back, b, to); b.t = 0; const w = STATES[to].kind === 'plain' || STATES[b.now]?.kind === 'plain'; b.axis = w ? 0 : STATES[to].grid || STATES[b.now]?.grid ? 1 : (to % 2); b.dir = from; b.quick = quick; b.wait = calm || quick ? 0 : (Math.hypot(b.c - 2 - hx, (b.r - 1 - hy) * 1.2) * .075); b.back.g.rotation.set(b.axis ? Math.PI : 0, b.axis ? 0 : Math.PI, 0); }
  let hx = 0, hy = 0, clearing = 0, wasAny = false, wasSettled = false; const joined = { photo: 0, wall: 0 };
  function frame(dt, draw = true) {
    size(); time += dt; born += dt; L.time.value = time;
    if (intro.on && (stepNow() !== 0 || born > 3.1)) { intro.on = false; PAGE.lit(); } if (!intro.on && intro.k) intro.k = born > 3 ? 0 : near(intro.k, 0, 11, dt); // scrolling on ends it at once
    if (intro.on && !intro.sealed && born > 1.24) { intro.sealed = true; rings.push({ x: blocks[7].x, y: blocks[7].y, t: 0 }); } if (intro.on && born > FLIPS + .3) PAGE.lit();
    LIME.lerp(hueTo, calm ? 1 : 1 - Math.exp(-dt * 7));
    if (PAGE.playing) STATES[GAME].rows = PAGE.playing.rows; const n = stepNow(), st = STATES[n], full = st.kind === 'plain';
    if (st.beats && st.beat !== PAGE.beat) { if (PAGE.beat > st.beat && !calm) { const b = blocks[PAGE.beat * COLS + 2]; rings.push({ x: b.x, y: b.y, t: 0 }); } st.beat = PAGE.beat; } // the next row lights up with a ripple
    // the wall eases to its place
    const w = rectOf(n), gc = cols(n), gr = rows(n), tw = w[2] / gc / U, th = w[3] / gr / U; for (let i = 0; i < 4; i++) R[i] = first ? w[i] : near(R[i], w[i], 5.5, dt);
    const cw = R[2] / COLS / U, chh = R[3] / ROWS / U, cx = (R[0] + R[2] / 2 - W / 2) / U, cy = (H / 2 - R[1] - R[3] / 2) / U;
    if (n !== lastStep) { const l = hit((lp.x + W / 2 / U) * U, (H / 2 / U - lp.y) * U); hx = l ? l.c - 2 : 0; hy = l ? l.r - 1 : 0; blocks.forEach(b => b.want = 0); litFor = null; }
    if (st.words && litFor !== PAGE.lights) { litFor = PAGE.lights; blocks.forEach(b => b.want = !litFor ? 0 : litFor.includes(st.words[b.i]) ? 1 : -1); }
    const goDir = n >= lastStep ? 1 : -1; lastStep = n; room.full = first ? +full : near(room.full, +full, 5, dt); room.img = near(room.img, +(st.kind === 'image'), 4, dt); room.wide = first ? +!!st.grid : near(room.wide, +!!st.grid, st.grid ? 2.6 : 9, dt);

    // the light: your pointer, or a slow wander
    const held = performance.now() < hand.until; hand.on = near(hand.on, held && !calm ? 1 : 0, 3.5, dt); const wx = cx + Math.sin(time * .5) * cw * 1.9, wy = cy + Math.sin(time * .37 + 1) * chh * 1.1;
    if (intro.on) { const s = ease(clamp((born - FLIPS + .1) / 1.1, 0, 1)); hand.on = 0; lp.x = cx + (born < FLIPS - .1 ? 0 : mix(-2.3, 1.2, s)) * cw; lp.y = cy + (born < FLIPS - .1 ? 0 : Math.sin(s * Math.PI) * .7) * chh; }
    lp.x = near(lp.x, intro.on ? lp.x : mix(wx, (hand.x - W / 2) / U, hand.on), 7, dt); lp.y = near(lp.y, intro.on ? lp.y : mix(wy, (H / 2 - hand.y) / U, hand.on), 7, dt); L.pos.value.copy(lp); L.radius.value = Math.max(cw * 1.5, 1.05) * mix(1, 1.6, room.img); L.base.value = near(L.base.value, st.kind === 'text' ? .36 : .16, 4, dt);
    const strike = intro.on ? glowAt(born) : calm || full ? 1 : clamp(.35 + born * 1.6, 0, 1); L.on.value = strike;
    const dawnUp = intro.on ? Math.min(strike, ease(clamp(born / .5, 0, 1))) : strike; key.intensity = mix(.12, 2.5, room.full) * dawnUp; fillL.intensity = mix(.05, .75, room.full) * dawnUp; scene.environmentIntensity = mix(.85, .8, room.full) * dawnUp;

    // the blocks
    const pull = mix(1, .3, room.full), gap = mix(.045, .006, room.full), turning = [0]; for (const r of rings) r.t += dt; while (rings[0]?.t > 2) rings.shift();
    for (const b of blocks) {
      { const c = b.i % gc, r = Math.floor(b.i / gc), x = (w[0] - W / 2) / U + (c + .5) * tw, y = (H / 2 - w[1]) / U - (r + .5) * th; if (first) { b.x = x; b.y = y; b.w = tw; b.h = th; } else { b.x = near(b.x, x, 5.5, dt); b.y = near(b.y, y, 5.5, dt); b.w = near(b.w, tw, 5.5, dt); b.h = near(b.h, th, 5.5, dt); } }
      if (b.now < 0) { b.now = intro.on ? BLANK : n; dress(b.front, b, b.now); }
      if (b.next < 0 && b.now !== n && same(b.now, n)) { b.now = b.front.state = n; } // same face: only the light moves
      if (b.next < 0 && b.now !== n && (b.now !== BLANK || born > FLIPS || !intro.on)) { flip(b, n, goDir); if (intro.on) b.wait = b.c * .1 + b.r * .13; }
      if ((st.live || st.game) && b.next < 0 && b.now === n && b.front.ch !== st.rows[b.r][b.c]) flip(b, n, 1, true); // a new letter was typed
      let turn = 0, out = 0;
      if (b.next >= 0) {
        if (b.wait > 0) b.wait -= dt; else { b.t += dt / (calm ? .01 : b.quick ? .5 : .85); }
        const t = clamp(b.t, 0, 1), k = 1.35, q = t < .5 ? 4 * t * t * t : 1 + Math.pow(2 * t - 2, 3) / 2; turn = q + Math.sin(t * Math.PI) * Math.max(0, t - .6) * .16 * k; out = Math.sin(Math.min(1, t) * Math.PI) * (STATES[b.next].kind === 'plain' ? .12 : 1); turning[0] += out / 15;
        if (b.t >= 1) { [b.front, b.back] = [b.back, b.front]; b.now = b.next; b.next = -1; b.front.g.rotation.set(0, 0, 0); turn = 0; out = 0; }
      }
      if (b.next < 0 && b.front.A !== shapeOf(b.now)) dress(b.front, b, b.now, b.front.ch);
      b.front.g.visible = turn < .5 || b.next < 0; b.back.g.visible = b.next >= 0 && turn > .02;
      const cu = Math.min(b.w, b.h * 1.25), sx = b.w * (1 - gap), dx = lp.x - b.x, dy = lp.y - b.y, press = Math.exp(-(dx * dx + dy * dy) / (cu * cu * 2.2)) * hand.on * pull;
      let wave = 0; for (const r of rings) { const d = Math.hypot(b.x - r.x, b.y - r.y) / cu, u = r.t * 6 - d; if (u > 0) wave += Math.sin(Math.min(u, 6.28) * 1.6) * Math.exp(-u * .75) * .42; }
      const rest = calm ? 0 : Math.sin(time * .9 + b.c * .8 + b.r * 1.3) * .025 * pull * (1 - Math.max(joined.photo, joined.wall)), tz = (-press * .2 + rest + wave * pull + out * .9 + Math.max(0, b.pick) * .16) * cu; b.z = near(b.z, tz, 14, dt); b.rx = near(b.rx, -dy / cu * press * .2, 10, dt); b.ry = near(b.ry, dx / cu * press * (gc < 5 ? .1 : .24), 10, dt);
      const p = b.from, fly = intro.k ? Math.pow(1 - clamp((born - p.at) / .92, 0, 1), 2.6) * intro.k : 0; // how far it still is from its place
      const no = st.game && b.r === 0 ? (performance.now() - PAGE.playing.no) / 1000 : 9, shake = no < .6 ? Math.sin(no * 44) * Math.exp(-no * 6) * .13 * cu : 0; // a wrong word shakes its head
      b.g.position.set(b.x + shake + p.x * cw * 1.7 * fly, b.y + p.y * chh * 1.5 * fly, b.z + p.z * D * fly); b.g.scale.set(sx, sx, sx); b.g.rotation.set(b.rx + (b.axis ? turn * Math.PI * -b.dir : 0) + p.rx * fly, b.ry + (b.axis ? 0 : turn * Math.PI * b.dir) + p.ry * fly, p.rz * fly);
      for (const f of [b.front, b.back]) { if (f.state < 0) continue; const s = STATES[f.state], tall = (b.h - gap * b.w) / (f.A * sx); f.body.scale.y = f.glow.scale.y = f.print.scale.y = tall; const pw = s.game ? PAGE.playing?.glow[b.i] ?? 1 : (s.beats ? b.r <= s.beat : s.hot === undefined || s.hot === b.r) ? s.gain || 1 : .1; f.pow = near(f.pow, pw, 6, dt); f.body.material.uni.uPow.value = f.glow.material.uniforms.uPow.value = f.print.material.uniforms.uPow.value = f.pow; if (s.tint === LIME) for (const u of [f.body.material.uni, f.glow.material.uniforms, f.print.material.uniforms]) u.uTint.value.copy(LIME); }
      b.pick = near(b.pick, b.want || 0, 9, dt); b.front.print.material.uniforms.uPick.value = b.pick;
    }
    burst = near(burst, turning[0], 8, dt); behind.position.set(cx, cy, -.75); { // inside a lone wall the light dies away just before the edge; behind the wide wall it runs on past it
      const e = clamp(room.wide * 1.6 - .3, 0, 1), hw = R[2] / U / 2, hh = R[3] / U / 2, sm = Math.min(cw, chh); behind.scale.set(mix(hw * 2, W / U * 2.2, e > 0 ? 1 : 0), mix(hh * 2, H / U * 2.2, e > 0 ? 1 : 0), 1);
      const open = intro.on ? ease(clamp((born - .25) / .85, 0, 1)) : 1; // the lamp is a point first, and spreads as the wall closes
      F.uCen.value.set(cx, cy); F.uHalf.value.set(mix(hw - sm * .75, hw - tw * .1, e), mix(hh - sm * .75, hh - th * .1, e)); F.uFall.value.set(mix(sm * .72, tw * (small ? .9 : 1.25), e), mix(sm * .72, small ? Math.min(th * 1.7, room.gap) : th * 1.7, e)); F.uTop.value = mix(1, 1.9, open); if (open < 1) { F.uHalf.value.multiplyScalar(open); F.uFall.value.set(mix(sm * 1.9, F.uFall.value.x, open), mix(sm * 1.9, F.uFall.value.y, open)); } } behind.material.uniforms.uTint.value.lerp(tmp.set(st.tint || st.color), first ? 1 : 1 - Math.exp(-dt * (st.tint === LIME ? 9 : 5))); behind.material.uniforms.uPow.value = mix(((st.kind === 'text' ? .5 : .62) + burst * .5) * mix(1, .55, room.img), 0, room.full) * (1 - joined.photo * .92) + (intro.on ? .72 * (1 - ease(clamp((born - .5) / .7, 0, 1))) : 0);
    dust.material.uniforms.uTint.value.copy(behind.material.uniforms.uTint.value); dust.material.uniforms.uShow.value = 1 - room.full; dust.visible = room.full < .6;

    // landed: the blocks close up into one picture, or one wall
    const still = blocks.every(b => b.next < 0 && b.now === n), deep = HALF * (w[2] / COLS / U) * (1 - gap);
    joined.photo = near(joined.photo, still && st.kind === 'image' && !rings.length ? 1 : 0, still ? 5 : 16, dt); joined.wall = near(joined.wall, still && full ? 1 : 0, still ? 7 : 18, dt);
    whole.visible = joined.photo > .01; if (whole.visible) { const k = STATES.findIndex(s => s.kind === 'image'), q = rectOf(k), id = Math.round(q[2]) + 'x' + Math.round(q[3]); if (whole.id2 !== id) { whole.id2 = id; whole.geometry = flat(q[2] / U, q[3] / U, .06); whole.material.uniforms.uMap.value = TEX.pavan || white; } whole.position.set(cx, cy, deep + .016); whole.material.uniforms.uAlpha.value = joined.photo; }
    studio.visible = joined.wall > .01; if (studio.visible) { if (full) { studio.material.color.set(st.color); studio.material.emissive.set(st.color); } studio.material.opacity = joined.wall; studio.position.set(small ? 0 : W / U * .16, small ? H / U * .12 : 0, deep + .016); studio.scale.set(W / U * 1.6, H / U * 1.6, 1); }

    if (st.grid) room.gap = Math.max(.3, (H - PAGE.panels[n].querySelector('.t').offsetHeight + 46 - w[1] - w[3]) / U + th * .1); // the fade is over before the heading starts
    const grow = clamp(room.wide * 2 - 1, 0, 1); more.visible = grow > .01;
    if (more.visible) {
      if (st.grid) layMore(w, gc, gr, shapeOf(n)); const cwp = spots.length ? w[2] / gc / U : 1, u = more.material.uni; u.uPow.value = grow; u.uTint.value.set(st.tint || LIME);
      if (st.grid) more.userData = { s: tw * (1 - gap), t: (th - gap * tw) / (shapeOf(n) * tw * (1 - gap)), u: Math.min(tw, th * 1.25) }; const m = more.userData; void cwp;
      spots.forEach((q, i) => { let wave = 0; for (const r of rings) { const d = Math.hypot(q[0] - r.x, q[1] - r.y) / m.u, k = r.t * 6 - d; if (k > 0) wave += Math.sin(Math.min(k, 6.28) * 1.6) * Math.exp(-k * .75) * .42; } slot.position.set(q[0], q[1], ((calm ? 0 : Math.sin(time * .9 + q[3]) * .025) + wave) * m.u - (1 - grow) * (.5 + q[2] * .35)); slot.scale.set(m.s, m.s * m.t, m.s); slot.updateMatrix(); more.setMatrixAt(i, slot.matrix); }); more.instanceMatrix.needsUpdate = true;
    }

    // the devices, held clear of any tile that is still swinging
    clearing = near(clearing, turning[0] > .02 ? cw * .75 : 0, 6, dt); let any = false; const local = PAGE.local;
    for (const k in SHOW) {
      const s = SHOW[k], want = s.step === n ? 1 : 0; if (want && s.in < .02) s.from = goDir; if (!want && s.in > .98) s.from = -goDir; const z0 = s.in; s.v += ((want - s.in) * (want ? 46 : 60) - s.v * (want ? 11.5 : 14)) * dt; s.in = calm ? want : clamp(s.in + s.v * dt, 0, 1.08); if (!want && s.in < .004) s.in = 0; void z0;
      s.g.visible = s.in > .003; if (!s.g.visible) continue; any = true; const t = want ? local : (n > s.step ? 1 : 0), e = s.in; s.t = near(s.t ?? t, t, 8, dt); if (!hand.down || !want) { s.a += s.av * dt; s.av *= Math.exp(-dt * 3); s.a = near(s.a, 0, Math.abs(s.av) < .4 ? 1.6 : 0, dt); }
      const h = PAGE.view(), tH = PAGE.panels[s.step].querySelector('.t').offsetHeight, bx = small ? [W * .5, (62 + h - tH + 12) / 2, W * .94, h - tH - 50] : [W * .685, h * .53, W * .51, h * .82], lapt = !!s.parts[0].lid, s0 = Math.min(bx[2] / U / s.w, bx[3] / U / s.h), zf = .5 + s0 * (lapt ? 1.75 : 1) + clearing, per = (D - zf) / D, sc = s0 * per;
      s.g.scale.setScalar(sc); s.g.position.set((bx[0] - W / 2) / U * per, (H / 2 - bx[1]) / U * per - (1 - e) * s.from * h / U * 1.05 - (lapt ? sc * 1.05 : 0), zf + (1 - Math.min(1, e)) * 1.2);
      const sway = s.t - .36, m = mx.x * .12; s.g.rotation.x = (lapt ? .2 : -.02) + sway * (lapt ? .08 : -.08) + (1 - e) * .5 * s.from - mx.y * .1; s.spin.rotation.y = s.yaw - sway * s.sway * .26 + s.a + m + (1 - e) * 1.1 * s.sway; if (k === 'habit') s.spin.rotation.z = .03;
      if (lapt) s.parts[0].lid.rotation.x = mix(Math.PI / 2 - .03, -.16, ease(clamp((e - .45) / .55, 0, 1))); else if (s.tv) { s.parts[1].position.y = -.62 - sway * .22; s.parts[1].rotation.z = -.03; } else if (s.parts[1]) { s.parts[0].position.y = .16 + sway * .3; s.parts[1].position.y = -.16 - sway * .3; s.parts[0].rotation.y = .08; s.parts[1].rotation.y = -.07; }
      /* the screen comes on once its picture is here */ s.on = near(s.on || 0, TEX[s.sheet] ? 1 : 0, 6, dt); s.parts.forEach(p => p.film.uniforms.uLit.value = s.on * (lapt ? ease(clamp((e - .6) / .35, 0, 1)) : clamp((e - .25) / .5, 0, 1))); play(s, s.t);
    }
    { // the studio light stands in one place, with or without a device
      key.target.position.set(0, 0, 0); key.position.set(-W / U * .32 - 2.2, H / U * .5 + 3.2, 8.5); const c = key.shadow.camera, q = Math.max(W, H) / U * .62 + 1; c.left = c.bottom = -q; c.right = c.top = q; c.near = .5; c.far = 30; c.updateProjectionMatrix(); }

    // the camera leans with your hand
    mx.x = near(mx.x, hand.on * (hand.x / W - .5) * 2, 3, dt); mx.y = near(mx.y, hand.on * (hand.y / H - .5) * 2, 3, dt); const lean = calm ? 0 : mix(1, .35, room.full), yaw = (mx.x * .1 + Math.sin(time * .23) * .035 - (small ? 0 : .06) * (1 - room.full)) * lean, pit = (-mx.y * .05 + Math.sin(time * .19) * .012) * lean;
    camera.position.set(Math.sin(yaw) * D, Math.sin(pit) * D, Math.cos(yaw) * Math.cos(pit) * D); camera.lookAt(0, 0, 0); camera.updateMatrixWorld(); const fy = cy - chh * ROWS / 2 - .1; floor.position.y = fy; floor.visible = room.full < .97 && room.wide < .5; floor.material.uniforms.uFade.value = (1 - room.full) * clamp(1 - room.wide * 2, 0, 1); floor.material.uniforms.uFar.value = small ? 3.4 : 4.2;
    first = false; if (!draw) return;

    /* draw: mirror, scene, bloom, shafts, finish */
    const fresh = !ready; if (fresh) { ready = true; renderer.shadowMap.needsUpdate = true; }
    if (floor.visible) {
      floor.visible = dust.visible = false; world.scale.y = -1; world.position.y = 2 * fy; L.mirror.value.set(1, 2 * fy); renderer.setRenderTarget(mirror); renderer.clear(); renderer.render(scene, camera);
      world.scale.y = 1; world.position.y = 0; L.mirror.value.set(0, 0); floor.visible = true; dust.visible = room.full < .6; floor.material.uniforms.uMap.value = mirror.texture;
    }
    const settled = still && full; renderer.shadowMap.needsUpdate = fresh || any || wasAny || settled !== wasSettled || room.full > .02 && turning[0] > 0; wasAny = any; wasSettled = settled; renderer.setRenderTarget(main); renderer.clear(); renderer.render(scene, camera);
    down.uniforms.uCut.value = mix(.75, 1.05, room.full); blit(down, main.texture, chain[0], main); down.uniforms.uCut.value = 0; for (let i = 1; i < 6; i++) blit(down, chain[i - 1].texture, chain[i], chain[i - 1]);
    let top = chain[5]; for (let i = 4; i >= 0; i--) { up.uniforms.uAdd.value = chain[i].texture; blit(up, top.texture, ups[i], top); top = ups[i]; }
    if (quality > .7) { const v = tv.copy(lp).setZ(-.5).project(camera); shaft.uniforms.uSun.value.set(v.x * .5 + .5, v.y * .5 + .5); shaft.uniforms.uSeed.value = time % 7; blit(shaft, chain[1].texture, rays, chain[1]); up.uniforms.uAdd.value = white; blit(up, rays.texture, veil, rays); }
    const f = finish.uniforms; f.uBloom.value = top.texture; f.uShaft.value = veil.texture; f.uB.value = mix(.12, .03, room.full); f.uS.value = quality > .7 ? mix(.5 + burst * .45, 0, room.full) * mix(1, .6, room.img) : 0; f.uT.value = time % 11; f.uV.value = mix(.75, .22, room.full); blit(finish, main.texture, null);
  }
  let ready = false; const mx = new Vector2(), tmp = new Color(), tv = new Vector3();

  /* ================= start ================= */
  // The wall needs only the letters and its own materials. Pictures come in afterwards, so the light is never kept waiting.
  const wait = ms => new Promise(r => setTimeout(r, ms));
  size(); addEventListener('resize', () => wants = null); lp.set(0, 0, 0);
  PAGE.write = rows => { STATES[WRITE].rows = full(rows); wake(); }; PAGE.refit = () => { wants = null; wake(); };
  const face = fetch('fonts/mona-sans-blocks.woff2').then(r => r.arrayBuffer()).then(b => new FontFace('Block Sans', b).load()).then(f => document.fonts.add(f)).catch(() => {});
  STATES[0].rows.join('').split('').forEach(ch => letterOf(ch, shapeOf(0))); // cut before they are needed
  const warm = (...list) => Promise.all(list.map(o => renderer.compileAsync(o, camera, scene).catch(() => {}))); renderer.setRenderTarget(main);
  for (const m of [down, up, shaft, finish]) { sheet.material = m; renderer.compile(post, flatCam); }
  for (const k in SHOW) SHOW[k].parts.forEach(p => p.film.uniforms.uMap.value = white);
  await Promise.race([Promise.all([face, warm(wall, behind, dust, floor)]), wait(4000)]);
  window.wall3d = { frame, renderer, camera, blocks, STATES, hand, intro, get D() { return D; }, get born() { return born; }, set born(v) { born = v; } };
  frame(.016); document.documentElement.classList.remove('flat'); document.documentElement.classList.add('live');
  document.fonts.ready.then(() => wants = null); face.then(() => STATES.forEach(st => { for (const k in st) if (k.startsWith('sheet')) delete st[k]; }));
  (async () => { // the photo first, since it is the next screen, then the rest in page order
    const left = ['pavan', 'movie', 'play', 'mithi', 'habit', 'common', 'happily', 'fitness'], at = n => STATES.findIndex(x => x.show && SHOW[x.show].sheet === n || x.tex === n); left.forEach(got);
    while (left.length) { // whichever section you are at or heading to comes first
      const n = PAGE.step, near = left.slice().sort((a, b) => (at(a) < n ? 99 : at(a) - n) - (at(b) < n ? 99 : at(b) - n))[0], name = n ? near : left[0];
      if (intro.on && left.length < 8) { await wait(60); continue; } // only the first one while the opening plays, so nothing stutters
      left.splice(left.indexOf(name), 1); try { await load(name); } catch { continue; }
      renderer.initTexture(TEX[name]); for (const k in SHOW) if (SHOW[k].sheet === name) SHOW[k].parts.forEach(p => p.film.uniforms.uMap.value = TEX[name]);
      if (name === 'pavan') { wants = null; whole.id2 = ''; blocks.forEach(b => [b.front, b.back].forEach(f => { if (STATES[f.state]?.kind === 'image') f.print.material.uniforms.uMap.value = TEX.pavan; })); }
      PAGE.pictures = (PAGE.pictures || 0) + 1; wake(); await wait(16);
    }
    warm(world);
    for (const ch of '_•ABCDEFGHILMNOPQRSTUVXY0123') { await wait(40); letterOf(ch, shapeOf(GAME)); } // the round's letters, cut before they are needed
  })();
  if (window.stillScene) return;
  // full speed while anything moves, half when the page rests; and if the phone struggles, draw fewer pixels
  let last = 0, odd = false, slow = 0, count = 0; addEventListener('scroll', wake, { passive: true }); wake();
  renderer.setAnimationLoop(t => {
    if (document.hidden) { last = t; return; } odd = !odd; const busy = performance.now() < idleAt || blocks.some(b => b.next >= 0); if (!busy && odd) return;
    const dt = Math.min(.05, (t - last) / 1000 || .016); last = t; if (busy && born > 2) { slow += dt; if (++count === 50) { if (slow / 50 > .025 && quality > .55) { quality = quality > .85 ? .8 : .6; size(true); } slow = count = 0; } } frame(dt);
  });
})().catch(e => { console.error(e); window.PAGE?.flat(); }); // no 3D, or something in it failed: show the name as tiles
