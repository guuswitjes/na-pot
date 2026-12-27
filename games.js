// The races. On the phone: playGame, which reports progress from 0 to 100 through onMove and keeps its own time.
// On the big screen: raceView, which shows everyone side by side.
'use strict';
const SKINS = {
  ski: { near: '#f7faff', far: '#dfe9fa', a: '#e9f0fc', road: '#ffffff', road2: '#f1f6ff', edge: '#2d62d8', side: ['fir', 'fir', 'fir', 'snowrock', 'fir'], bad: ['snowman', 'snowrock', 'fir'], fog: '#e8eef9', dust: '#ffffff' },
  xc: { near: '#f7faff', far: '#dfe9fa', a: '#e8effb', road: '#fbfdff', road2: '#f1f6fe', edge: '#b9cbea', side: ['fir', 'fir', 'house', 'fir', 'snowman'], bad: [], fog: '#e8eef9', dust: '#ffffff' },
  bike: { near: '#8dbb5e', far: '#b5cf8c', a: '#82b155', road: '#d9c39a', road2: '#d0b98e', edge: '#f5efe0', side: ['cypress', 'olive', 'bush', 'cypress', 'house', 'olive'], bad: ['sheep', 'barrier', 'rock'], fog: '#dce8c4', dust: '#cdb88f' },
  row: { near: '#1f86ab', far: '#7cc7d6', a: '#2790b4', road: '#2a97ba', road2: '#2389ad', edge: '#ffffff', side: ['reed', 'swan', 'reed', 'buoy'], bad: [], fog: '#a7dbe2', dust: '#eafaff' },
};
const UNITS = 8; // metres of track per percent of progress

function playGame(el, { kind, skin, ed, av, seed, from = 0, practice, unit, goal, onMove, onDone, rivals = () => [] }) {
  const W = ed === 'winter';
  let p = from, v = 0, done = false, last = performance.now(), raf = 0, fx = null, clock = 0, shake = 0, place = 0;
  el.innerHTML = `<div class="game"><div class="stage"><canvas></canvas><div class="gbar"><i></i></div><div class="place"></div></div><div class="keys">${kind === 'jump' ? `<button data-k="J">${t('jump')}</button>` : `<button data-k="L"><b>◀</b>${t('left')}</button><button data-k="R"><b>▶</b>${t('right')}</button>`}</div></div>`;
  const cv = $('canvas', el), g = cv.getContext('2d'), bar = $('.gbar i', el), keys = $$('.keys button', el), posEl = $('.place', el), dots = particles();
  let box, pano = null;
  const size = () => { const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); cv.width = r.width * d; cv.height = r.height * d; g.setTransform(d, 0, 0, d, 0, 0); box = r; pano = r.width ? panorama(r.width, kind === 'jump' ? r.height * .7 : r.height * .42, ed, skin) : null; };
  size(); addEventListener('resize', size);
  const buzz = (ms) => { try { navigator.vibrate?.(ms); } catch { /* not supported */ } };
  const move = (d) => { if (done) return; p = clamp(p + d, 0, 100); bar.style.width = p + '%'; if (p >= 100) { if (practice) { p = 0; next = 0; hits.clear(); return; } done = true; onMove(100); Snd.play('cheer'); buzz(120); onDone(); } else if (!practice) onMove(p); };
  const say = (text, good) => { fx = { text, good, t: 1 }; };

  // Rowing and cross-country: alternate left and right.
  let side = 'L', phase = 0, phaseTo = 0, tapped = 0, streak = 0;
  const light = () => keys.forEach((b) => b.classList.toggle('on', kind === 'stroke' && b.dataset.k === side));
  const strokeKey = (k) => {
    if (k !== side) { v *= .55; streak = 0; say('✕', false); Snd.play('miss'); return; } const gap = performance.now() - tapped; tapped = performance.now(); v += 1.5 * clamp(gap / 260); side = side === 'L' ? 'R' : 'L'; phaseTo += Math.PI * (skin === 'row' ? 2 : 1); streak++; buzz(12); light(); Snd.play(skin === 'row' ? 'oar' : 'glide');
    const w = box.width, h = box.height; dots.add(10, (i) => ({ x: w / 2 + (i % 2 ? 1 : -1) * w * (skin === 'row' ? .3 : .13), y: h * .86, vx: (i % 2 ? 1 : -1) * Math.random() * 90, vy: -60 - Math.random() * 110, gy: 420, r: 2 + Math.random() * 4, c: SKINS[skin].dust }));
    if (streak === 12) { say('⚡ ' + t('nice'), true); streak = 0; Snd.play('star'); }
  };
  // Downhill and cycling: three lanes, the same course for everyone.
  let lane = 1, laneX = 1, slow = 0, boost = 0, next = 0; const hits = new Set(), course = [];
  if (kind === 'steer') { const r = rng(seed); for (let y = 9; y < 96; y += 4.6) { const l = Math.floor(r() * 3), k = r(); if (k < .24) course.push({ y, l, star: 1 }); else { course.push({ y, l, e: r() }); if (k > .62) course.push({ y, l: (l + 1 + Math.floor(r() * 2)) % 3, e: r() }); } } }
  // Jumps: run up by yourself, tap at the edge.
  const RUN = skin === 'rock' ? 1.15 : 1.35; let jt = 0, power = -1, air = 0, airLen = 1, hop = 0, land = 0, best = 0, cam = { x: -300, y: -160 };
  const leap = (q) => { power = q; hop = 5 + 11 * Math.pow(q, 1.5); air = .0001; airLen = .75 + .55 * q; Snd.play('leap'); buzz(15); };
  const press = (k) => {
    if (done) return;
    if (kind === 'stroke') strokeKey(k);
    if (kind === 'steer') { const to = clamp(lane + (k === 'L' ? -1 : 1), 0, 2); if (to !== lane) { Snd.play(skin === 'ski' ? 'turn' : 'swerve'); const w = box.width, h = box.height, q = k === 'L' ? 1 : -1; dots.add(14, () => ({ x: laneScreen(laneX), y: h * .88, vx: q * (50 + Math.random() * 160), vy: -40 - Math.random() * 130, gy: 380, r: 2 + Math.random() * 5, c: SKINS[skin].dust })); } lane = to; buzz(10); }
    if (kind === 'jump' && !air && !land && jt > .35) leap(clamp(1 - Math.abs(jt - RUN) / (jt < RUN ? .5 : .2)));
  };
  keys.forEach((b) => b.addEventListener('pointerdown', (e) => { e.preventDefault(); press(b.dataset.k); }));
  const onKey = (e) => { if (e.repeat) return; const k = { ArrowLeft: 'L', ArrowRight: 'R', ' ': 'J' }[e.key]; if (k && (kind === 'jump') === (k === 'J')) { e.preventDefault(); press(k); } }; addEventListener('keydown', onKey);
  light();

  // The track in perspective. d = metres ahead of the camera.
  const D0 = 4.2, YOU = 1.35, bend = (z) => 26 * Math.sin(z * .0135) + 11 * Math.sin(z * .031 + 1), hash = (n) => { const s = Math.sin(n * 127.1 + seed * .37) * 43758.5453; return s - Math.floor(s); };
  let road = 200, hz = 0, baseX = 0, slope = 0, zero = 0;
  const at = (d) => { const s = D0 / (d + D0), c = (bend(zero + d) - baseX - slope * d) * s; return { s, y: hz + (box.height * 1.06 - hz) * s, x: box.width / 2 + c * road * .16 }; };
  const laneScreen = (l) => { const q = at(YOU); return q.x + (l - 1) * road * .62 * q.s; };
  function track(dt) {
    const w = box.width, h = box.height, K = SKINS[skin], water = skin === 'row', pos = p * UNITS; hz = h * (skin === 'ski' ? .3 : .36); road = Math.min(w * .62, h * .62); zero = pos; baseX = bend(pos); slope = (bend(pos + 1) - bend(pos - 1)) / 2;
    if (pano) { const pw = w * 1.8, off = clamp(.5 + slope * .9, 0, 1) * (pw - w); g.drawImage(pano, -off, hz - h * .42 + 1, pw, h * .42); if (skin === 'row') island(g, w * .5 - slope * w * .5, hz + 3, 20 + p * .75 * Math.min(1.2, w / 380)); }
    const sky = g.createLinearGradient(0, hz, 0, h); sky.addColorStop(0, K.far); sky.addColorStop(.5, K.near); g.fillStyle = sky; g.fillRect(0, hz, w, h - hz);
    // Ground, from far to near
    const LEN = 3.2, first = Math.floor(pos / LEN), N = 40;
    for (let i = N; i >= 0; i--) { const n = first + i, d1 = Math.max(-1.2, n * LEN - pos), d2 = (n + 1) * LEN - pos; if (d2 < -1) continue; const a = at(d1), b = at(d2), r1 = road * a.s, r2 = road * b.s, odd = n % 2; g.globalAlpha = 1 - (i / N) * .85;
      if (odd) { g.fillStyle = K.a; g.fillRect(0, b.y, w, a.y - b.y + 1); }
      const strip = (o1, o2, c) => poly(g, c, [[a.x + r1 * o1, a.y + .6], [a.x + r1 * o2, a.y + .6], [b.x + r2 * o2, b.y], [b.x + r2 * o1, b.y]]);
      if (water) { strip(-1, 1, odd ? K.road : K.road2); if (hash(n) > .3) for (let j = 0; j < 4; j++) { const q = (hash(n * 9 + j) - .5) * 5, l = .1 + hash(n + j * 7) * .3; g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(a.x + r1 * q + Math.sin(clock * 2 + n + j) * 4 * a.s, a.y - 2, r1 * l, Math.max(1, 3.4 * a.s)); } }
      else { strip(-1.09, 1.09, odd ? K.edge : '#fff'); strip(-1, 1, odd ? K.road : K.road2); if (skin === 'ski') for (const q of [-.62, 0, .62]) strip(q - .01, q + .01, 'rgba(120,155,215,.35)'); if (skin === 'xc') for (const o of [-.62, 0, .62]) for (const q of [-.075, .05]) strip(o + q, o + q + .035, 'rgba(110,145,205,.5)'); if (skin === 'bike' && odd) for (const q of [-.31, .31]) strip(q - .014, q + .014, 'rgba(255,255,255,.7)'); }
    }
    g.globalAlpha = 1; const mist = g.createLinearGradient(0, hz - 6, 0, hz + (h - hz) * .22); mist.addColorStop(0, K.fog); mist.addColorStop(1, 'rgba(255,255,255,0)'); g.globalAlpha = .75; g.fillStyle = mist; g.fillRect(0, hz - 1, w, h * .2); g.globalAlpha = 1;
    // Everything that stands on it, far to near
    const things = [], far = N * LEN; for (let n = Math.floor(pos / 5) - 1; n * 5 < pos + far; n++) for (const q of [-1, 1]) { const r = hash(n * 2 + q), o = hash(n * 5 + q * 3); if (r > .82) continue; const name = K.side[Math.floor(hash(n * 3 + q) * K.side.length)]; things.push({ d: n * 5 - pos + o * 3, name, x: q * (water && name === 'buoy' ? 1.12 : 1.55 + o * 2.3), s: name === 'house' ? 2.1 : ['swan', 'buoy', 'snowman', 'snowrock', 'rock'].includes(name) ? .75 : name === 'reed' ? 1.1 : 1.45 + o * .9 }); }
    if (skin === 'ski') for (let n = Math.floor(pos / 20); n * 20 < pos + far; n++) for (const q of [-1, 1]) things.push({ d: n * 20 - pos, name: 'gate' + (n & 1), x: q * 1.18, s: .8 });
    course.forEach((o, i) => { const d = (o.y - p) * UNITS + YOU; if (d > far || d < -1 || (o.star && hits.has(i))) return; things.push({ d, name: o.star ? 'star' : K.bad[Math.floor(o.e * K.bad.length)], x: (o.l - 1) * .62, s: o.star ? .62 : K.bad[Math.floor(o.e * K.bad.length)] === 'fir' ? .85 : .58, up: o.star ? .06 + Math.sin(clock * 5 + i) * .04 : 0 }); });
    { const d = (100 - p) * UNITS + YOU; if (d < far) things.push({ d, arch: 1 }); }
    const others = rivals(); others.forEach((o, i) => { const d = (o.p - p) * UNITS + YOU; if (d > -.4 && d < far * .7) things.push({ d: d + .01 * i, av: o.av, x: (i % 2 ? .3 : -.3) * (1 + (i % 3) * .5), o }); });
    things.push({ d: YOU, me: 1 }); things.sort((a, b) => b.d - a.d);
    const tall = road * .92, rows = kind === 'stroke' ? .9 : .82;
    for (const o of things) { if (o.d < -D0 * .72) continue; const q = at(o.d), x = q.x + (o.x || 0) * road * q.s; g.globalAlpha = clamp((far - o.d) / 30);
      if (o.arch) { const r = road * q.s, H = r * 1.5; limb(g, '#33415c', r * .09, [[q.x - r * 1.1, q.y], [q.x - r * 1.1, q.y - H]]); limb(g, '#33415c', r * .09, [[q.x + r * 1.1, q.y], [q.x + r * 1.1, q.y - H]]); const cw = r * 2.4 / 14, ch = r * .16; for (let i = 0; i < 14; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? '#1b2a41' : '#fff'; g.fillRect(q.x - r * 1.2 + i * cw, q.y - H + j * ch, cw + 1, ch + 1); } for (let i = 0; i < 14; i++) { g.fillStyle = i % 2 ? '#1b2a41' : '#fff'; g.fillRect(q.x - r + i * r / 7, q.y - r * .05, r / 7 + 1, r * .07); } }
      else if (o.me) { const lean = clamp((lane - laneX) * 1.3, -1, 1) + (slow > .6 ? Math.sin(clock * 38) * .35 : 0); if (boost) for (const s of [-1, 1]) dots.add(1, () => ({ x: laneScreen(laneX) + s * 16, y: q.y - 4, vx: s * 30, vy: 60 + Math.random() * 50, r: 5, c: '#ffd23f', fade: 3 })); riderBack(g, skin, kind === 'steer' ? laneScreen(laneX) : q.x, q.y, tall * rows * q.s * 1.28, av, skin === 'bike' ? clock * (11 - 6 * slow) : kind === 'stroke' ? phase : 0, lean); }
      else if (o.av) { const H = tall * rows * q.s * 1.28; riderBack(g, skin, x, q.y, H, o.av, clock * 7 + o.d, 0, true); }
      else { const H = tall * o.s * q.s * 1.25; if (q.y - H > h + 40 || x < -H * 2 || x > w + H * 2) continue; if (o.up !== undefined && o.up) g.drawImage(stamp(o.name), x - H * .5, q.y - H - o.up * H * 3, H, H); else g.drawImage(stamp(o.name), x - H * .5, q.y - H * .97, H, H); }
    } g.globalAlpha = 1;
    // Speed: streaks and driving snow
    const speed = kind === 'steer' ? (1 - .75 * slow) * (boost ? 1.8 : 1) : clamp(v * 1.2, 0, 1.6);
    if (speed > 1.15) { g.strokeStyle = 'rgba(255,255,255,.65)'; g.lineWidth = 2.5; for (let i = 0; i < 16; i++) { const q = i * TAU / 16 + (clock * 9 % 1), r1 = w * (.38 + ((clock * 3 + i * .37) % 1) * .3); g.beginPath(); g.moveTo(w / 2 + Math.cos(q) * r1, hz + Math.sin(q) * r1 * 1.25); g.lineTo(w / 2 + Math.cos(q) * (r1 + 34), hz + Math.sin(q) * (r1 + 34) * 1.25); g.stroke(); } }
    if (W && Math.random() < .7) dots.add(1, () => { const q = Math.random() * TAU; return { x: w / 2 + Math.cos(q) * 40, y: hz + 10 + Math.sin(q) * 24, vx: Math.cos(q) * (120 + 190 * speed), vy: Math.sin(q) * (120 + 190 * speed), r: 1 + Math.random() * 2.6, fade: .75 }; });
    const ahead = 1 + others.filter((o) => o.p > p).length; if (others.length && !practice) { if (place && ahead < place) Snd.play('pass'); if (ahead !== place) { place = ahead; posEl.textContent = `${ahead} / ${others.length + 1}`; } }
  }

  // The jumps, seen from the side. World: x to the right, y down, the edge is at 0,0.
  const rockSkin = skin === 'rock', WATER = 250, rampY = (x) => (rockSkin ? 0 : x > -60 ? 0 : -.0011 * (x + 60) * (x + 60) - 0), hillY = (x) => (x < 0 ? 0 : 34 + (x < 620 ? .0000 * x + .42 * x : 260.4 + .42 * (x - 620) - .00055 * (x - 620) * (x - 620)));
  const spanTo = () => (rockSkin ? 90 + 190 * power : 150 + 470 * power);
  function jump(dt) {
    const w = box.width, h = box.height, z = Math.min(1.15, w / 430) * (rockSkin ? 1.05 : .95); let x, y, tilt = 0, flying = false;
    if (land) { land += dt; x = spanTo() + (rockSkin ? 0 : land * 190); y = rockSkin ? WATER + 40 + land * 60 : hillY(x); if (!rockSkin) tilt = .4; if (land > .75) { land = 0; jt = 0; power = -1; cam.x = -300; cam.y = rockSkin ? -10 : -110; } }
    if (!land && air) { air += dt; const f = clamp(air / airLen), X = spanTo(), endY = rockSkin ? WATER : hillY(X), up = (rockSkin ? 70 : 38) + 50 * power; x = X * f; y = endY * f * f - up * 4 * f * (1 - f) * .8; flying = true; tilt = rockSkin ? f * TAU * (power > .6 ? 2 : 1) : -.12 + f * .42;
      if (f >= 1) { air = 0; land = .001; const m = Math.round(hop * goal / 100); best = Math.max(best, m); say(`${power > .8 ? t('perfect') : power > .4 ? t('nice') : t('short')} ${m} m`, power > .4); shake = power > .4 ? .25 : .12; Snd.play(rockSkin ? 'splash' : 'snow'); if (power > .8) Snd.play('star'); buzz(40); const s = toScreen(X, endY, z);
        dots.add(rockSkin ? 60 : 40, () => ({ x: s[0] + (Math.random() - .5) * 30, y: s[1], vx: (Math.random() - .5) * 280 + (rockSkin ? 0 : 70), vy: -90 - Math.random() * (rockSkin ? 380 : 200), gy: 620, r: 2 + Math.random() * 6, c: rockSkin ? ['#fff', '#c8f3ee', '#7fd8cf'][Math.floor(Math.random() * 3)] : '#fff', fade: 1.1 })); move(hop); if (done) return; } }
    if (!land && !air) { jt += dt; const f = jt / RUN; x = (rockSkin ? -210 : -330) * (1 - (rockSkin ? f : Math.pow(f, 1.7))); if (jt > RUN) x = (jt - RUN) * 150; y = x < 0 ? rampY(x) : (jt - RUN) * 60; tilt = rockSkin || x > -60 ? 0 : Math.atan(-.0022 * (x + 60)); if (jt > RUN + .2) leap(0); }
    if (cam.x < -290 && jt < .05) { cam.x = x + 90; cam.y = y - 10; } const k = Math.min(1, dt * 7); cam.x += (x + 70 - cam.x) * k; cam.y += ((rockSkin ? y * .75 + 10 : y + 20) - cam.y) * k;
    // Backdrop
    g.fillStyle = W ? '#dbe6f7' : '#4b7a66'; g.fillRect(-20, -20, w + 40, h + 40);
    if (pano) { const pw = w * 1.8, off = clamp((cam.x + 330) / 1100) * (pw - w); g.drawImage(pano, -off, -h * .04 - clamp(cam.y / 900, -.05, .1) * h, pw, h * .7); } const S = (a, b) => toScreen(a, b, z), left = cam.x - w / z, right = cam.x + w / z;
    if (rockSkin) {
      const [, wy] = S(0, WATER + 26), far = S(cam.x, WATER - 60)[1]; g.fillStyle = '#7d9a86'; g.fillRect(0, h * .6, w, h); // far bank with trees
      for (let i = Math.floor(left / 46) - 1; i * 46 < right; i++) { const q = S(i * 46, WATER - 34); g.drawImage(stamp(hash(i) > .3 ? 'firs' : 'rock'), q[0] - 45, q[1] - 84 - hash(i + 9) * 26, 90, 90); }
      const wt = g.createLinearGradient(0, far, 0, h); wt.addColorStop(0, '#8fe6d8'); wt.addColorStop(.35, '#33bfb4'); wt.addColorStop(1, '#0c7f92'); g.fillStyle = wt; g.fillRect(0, wy - 62 * z, w, h); for (let i = 0; i < 26; i++) { const q = ((i * 83 - clock * (20 + i * 2) - cam.x * z) % (w + 90) + w + 90) % (w + 90) - 60, yy = wy - 54 * z + i * 9; g.fillStyle = `rgba(255,255,255,${.5 - i * .013})`; g.fillRect(q, yy, 26 + i * 2, 2 + i * .1); }
      const cliff = [[-900, 0], [0, 0], [14, 22], [-8, 70], [20, 118], [-4, 190], [16, WATER + 30], [-900, WATER + 30]].map(([a, b]) => S(a, b)); const cg = g.createLinearGradient(S(-160, 0)[0], 0, S(20, 0)[0], 0); cg.addColorStop(0, '#8d8f8a'); cg.addColorStop(1, '#d9d6c8'); poly(g, cg, cliff); for (const [a, b, c2, d2] of [[-300, 60, -20, 66], [-240, 118, 6, 122], [-280, 180, -14, 186]]) limb(g, 'rgba(70,74,72,.4)', 5 * z, [S(a, b), S((a + c2) / 2, b + 12), S(c2, d2)]);
      limb(g, '#6fae4c', 13 * z, [S(-900, 2), S(-8, 2)]); for (let i = -7; i < 0; i++) { const q = S(i * 66 - 10, 2), H = (hash(i) > .5 ? 130 : 80) * z; g.drawImage(stamp(hash(i) > .5 ? 'firs' : 'bush'), q[0] - H / 2, q[1] - H * .97, H, H); }
      if (land) for (let i = 0; i < 3; i++) { const r = (land * 130 - i * 22) * z; if (r > 0) { g.strokeStyle = `rgba(255,255,255,${.9 - land})`; g.lineWidth = 3; g.beginPath(); const q = S(spanTo(), WATER); g.ellipse(q[0], q[1], r, r * .26, 0, 0, TAU); g.stroke(); } }
    } else {
      const hill = [S(-1000, 900)], top = []; for (let a = 0; a <= Math.max(700, right); a += 40) top.push(S(a, hillY(a))); for (let i = 0; i * 85 < right + 200; i++) { const a = i * 85 - 340, q = S(a, hillY(Math.max(0, a)) - 6), H = (120 + hash(i) * 50) * z; if (q[0] > -90 && q[0] < w + 90) g.drawImage(stamp('fir'), q[0] - H / 2, q[1] - H * .97, H, H); }
      const sg = g.createLinearGradient(0, h * .3, 0, h); sg.addColorStop(0, '#ffffff'); sg.addColorStop(1, '#c3d5f1'); poly(g, sg, [S(-1000, 60), S(0, 34), ...top, S(Math.max(700, right), 1500), S(-1000, 1500)]); limb(g, '#fff', 5, top);
      for (const [m, c2] of [[80, '#2d62d8'], [160, '#e03c3c'], [240, '#1d9a55']]) { const q = clamp(((m * 100 / goal) - 5) / 11), X = 150 + 470 * Math.pow(q, 1 / 1.5), a = S(X, hillY(X)), b = S(X - 16, hillY(X) + 60); limb(g, c2, 4 * z, [a, b]); limb(g, c2, 3, [a, [a[0], a[1] - 34 * z]]); g.fillStyle = c2; g.font = `700 ${17 * z + 3}px Fredoka, sans-serif`; g.textAlign = 'center'; g.strokeStyle = '#fff'; g.lineWidth = 4; g.strokeText(m + ' m', a[0], a[1] - 40 * z); g.fillText(m + ' m', a[0], a[1] - 40 * z); }
      const ramp = []; for (let a = -520; a <= 0; a += 20) ramp.push(S(a, rampY(a))); for (let i = 0; i < 6; i++) { const a = -470 + i * 85; limb(g, '#8d6a49', 7 * z, [S(a, rampY(a) + 10), S(a, 900)]); limb(g, '#a8825c', 4 * z, [S(a, rampY(a) + 40), S(a + 85, rampY(a + 85) + 95)]); } limb(g, '#7b5a3c', 19 * z, ramp.map(([a, b]) => [a, b + 11 * z])); limb(g, '#fff', 9 * z, ramp.map(([a, b]) => [a, b + 3 * z]));
    }
    // The spot to aim for
    if (!air && !land) { const glow = .55 + .45 * Math.sin(clock * 12); for (const [a, b, c2] of [[-104, -52, '#ffc21f'], [-52, 0, '#2ecc71']]) limb(g, c2, (rockSkin ? 11 : 8) * z, [S(a, rampY(a) + 3), S(b, rampY(b) + 3)]); g.globalAlpha = glow; const f = S(0, -4); poly(g, '#2ecc71', [[f[0] - 11, f[1] - 74 * z], [f[0] + 11, f[1] - 74 * z], [f[0], f[1] - 52 * z]]); g.globalAlpha = 1; }
    const me = S(x, y); if (!(rockSkin && land)) { g.save(); g.translate(me[0], me[1]); g.rotate(tilt); riderSide(g, skin, 0, rockSkin && flying ? 0 : 1, (rockSkin ? 82 : 104) * z, av, clock * 15, flying); g.restore(); if (!rockSkin && !flying && Math.random() < .8) dots.add(2, () => ({ x: me[0] - 20, y: me[1], vx: -80 - Math.random() * 90, vy: -30 - Math.random() * 60, gy: 200, r: 2 + Math.random() * 3 })); if (flying && power > .8) dots.add(1, () => ({ x: me[0], y: me[1] - 14, vx: -40, vy: (Math.random() - .5) * 60, r: 3, c: '#ffe99a', fade: 2.6 })); }
    if (W && Math.random() < .5) dots.add(1, () => ({ x: Math.random() * w * 1.3, y: -5, vx: -60, vy: 110 + Math.random() * 60, r: 1 + Math.random() * 2.5, fade: .35 }));
    if (best) { posEl.textContent = '★ ' + best + ' m'; }
  }
  const toScreen = (x, y, z) => [box.width * .42 + (x - cam.x) * z, box.height * .5 + (y - cam.y) * z];

  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000), w = box.width, h = box.height; last = now; clock += dt; if (!w) { size(); raf = requestAnimationFrame(frame); return; }
    if (kind === 'stroke') { const d = v * Math.min(1, dt * 5); v -= d; if (d > .0005) move(d); phase += (phaseTo - phase) * Math.min(1, dt * 9); }
    if (kind === 'steer') {
      slow = Math.max(0, slow - dt / 1.1); boost = Math.max(0, boost - dt / 1.3); move(3.9 * (1 - .75 * slow) * (1 + .6 * (boost > 0 ? 1 : 0)) * dt); laneX += (lane - laneX) * Math.min(1, dt * 13);
      course.forEach((o, i) => { if (hits.has(i) || Math.abs(o.y - p) >= .55 || Math.abs(laneX - o.l) >= .5) return; hits.add(i); const x = laneScreen(laneX), y = h * .7; if (o.star) { boost = 1; buzz(20); say('⚡', true); Snd.play('star'); dots.add(26, () => { const q = Math.random() * TAU; return { x, y, vx: Math.cos(q) * 210, vy: Math.sin(q) * 210, r: 3 + Math.random() * 4, c: '#ffd23f' }; }); } else { slow = 1; boost = 0; shake = .4; buzz(90); Snd.play('crash'); dots.add(34, () => { const q = Math.random() * TAU; return { x, y, vx: Math.cos(q) * 260, vy: Math.sin(q) * 240 - 90, gy: 500, r: 3 + Math.random() * 6, c: SKINS[skin].dust }; }); } });
    }
    shake = Math.max(0, shake - dt); g.save(); if (shake) g.translate(Math.sin(clock * 71) * shake * 22, Math.cos(clock * 57) * shake * 16);
    if (kind === 'jump') jump(dt); else track(dt); dots.draw(g, dt); g.restore();
    if (fx) { fx.t -= dt * 1.1; const q = 1 - fx.t; g.save(); g.globalAlpha = clamp(fx.t * 2.5); g.translate(w / 2, h * (kind === 'jump' ? .3 : .24) - q * 18); const z = q < .12 ? .5 + q * 5 : 1.1 - Math.min(.1, q * .3); g.scale(z, z); g.font = `700 ${Math.min(42, w * .11)}px Fredoka, sans-serif`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = '#1b2a41'; g.fillStyle = fx.good ? '#ffd23f' : '#ff8f7d'; g.strokeText(fx.text, 0, 0); g.fillText(fx.text, 0, 0); g.restore(); if (fx.t <= 0) fx = null; }
    if (!done) raf = requestAnimationFrame(frame);
  }
  bar.style.width = p + '%'; raf = requestAnimationFrame(frame);
  return () => { done = true; cancelAnimationFrame(raf); removeEventListener('resize', size); removeEventListener('keydown', onKey); };
}

// The big screen during a race. players() gives [{ name, av, p, place }].
function raceView(cv, { kind, skin, players }) {
  const g = cv.getContext('2d'), dots = particles(), now = {}, W = ['ski', 'xc', 'skijump'].includes(skin); let raf = 0, last = performance.now(), clock = 0, w = 0, h = 0, bg = null;
  const COL = { ski: ['#ffffff', '#e3ecfb'], xc: ['#ffffff', '#e3ecfb'], skijump: ['#ffffff', '#dfe9fa'], bike: ['#dcc79f', '#cfb789'], row: ['#3aa5c6', '#2089ae'], rock: ['#ece5d2', '#cfc6ae'] }[skin];
  const size = () => { const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); w = r.width; h = r.height; cv.width = w * d; cv.height = h * d; g.setTransform(d, 0, 0, d, 0, 0); bg = null; };
  size(); addEventListener('resize', size);
  function frame(t0) {
    if (!cv.isConnected) { removeEventListener('resize', size); return; } const dt = Math.min(.05, (t0 - last) / 1000); last = t0; clock += dt; const L = players(), n = Math.max(1, L.length), top = h * .05, rowH = (h * .93 - top) / n, H = Math.min(rowH * (n > 6 ? 1.25 : 1), h * .3, w * .13), x0 = w * .1 + H * .5, x1 = w * .93 - H * .35;
    const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, COL[1]); s.addColorStop(1, COL[0]); g.fillStyle = s; g.fillRect(0, 0, w, h);
    if (skin === 'bike') { g.fillStyle = '#8dbb5e'; g.fillRect(0, 0, w, top); g.fillRect(0, h * .985, w, h); }
    for (let i = 0; i < n * 7; i++) { const y = top + ((i * 61) % 100) / 100 * (h - top), q = ((i * 173 + (skin === 'row' ? clock * 14 : 0)) % (w + 80)) - 40; g.fillStyle = W ? 'rgba(150,178,225,.35)' : skin !== 'row' ? 'rgba(140,110,60,.25)' : 'rgba(255,255,255,.4)'; g.fillRect(q, y, 24 + (i * 7) % 40, Math.max(2, h * .006)); }
    for (let i = 0; i < 2; i++) for (let j = 0; j * h * .035 < h; j++) { g.fillStyle = (i + j) % 2 ? '#1b2a41' : '#fff'; g.fillRect(x1 + H * .42 + i * h * .035, j * h * .035, h * .035, h * .035); }
    L.forEach((o, i) => { const y = top + rowH * (i + .86), q = now[o.id] ||= { x: o.p, from: o.p, to: o.p, t: 1, won: o.p >= 100 }; if (kind === 'jump') { if (o.p !== q.to) { q.from = q.x; q.to = o.p; q.t = 0; } q.t = Math.min(1, q.t + dt / .8); q.x = q.from + (q.to - q.from) * q.t; } else q.x += (o.p - q.x) * Math.min(1, dt * 5);
      const x = x0 + (x1 - x0) * q.x / 100, c = COLOURS[o.av], arc = kind === 'jump' ? Math.sin(q.t * Math.PI) * Math.min(rowH * .8, H * .8) : 0; if (i) { g.strokeStyle = W ? 'rgba(130,160,215,.5)' : 'rgba(255,255,255,.55)'; g.lineWidth = 2; g.setLineDash([12, 12]); g.beginPath(); g.moveTo(0, top + rowH * i); g.lineTo(w, top + rowH * i); g.stroke(); g.setLineDash([]); }
      const tr = g.createLinearGradient(x0 - H * .5, 0, x, 0); tr.addColorStop(0, 'rgba(255,255,255,0)'); tr.addColorStop(1, c); g.globalAlpha = .5; g.fillStyle = tr; g.fillRect(x0 - H * .5, y - H * .07, x - x0 + H * .3, H * .1); g.globalAlpha = 1; blob(g, x, y, H * .36, H * .06, 'rgba(20,40,80,.22)');
      const go = Math.abs(o.p - q.x) > .3 || kind === 'steer'; if (o.p > 0 && o.p < 100 && go && Math.random() < .5) dots.add(1, () => ({ x: x - H * .35, y: y - 3, vx: -60 - Math.random() * 60, vy: -30 - Math.random() * 50, gy: 160, r: 2 + Math.random() * H * .04, c: skin === 'bike' ? '#b89c66' : '#fff', fade: 2 }));
      if (o.p >= 100 && !q.won) { q.won = 1; dots.add(40, (k) => ({ x, y: y - H * .5, vx: (Math.random() - .5) * 420, vy: -Math.random() * 320, gy: 420, r: 3 + Math.random() * 4, c: ['#ffd23f', '#e2452f', '#2d62d8', '#2ecc71'][k % 4], fade: .8 })); }
      riderSide(g, skin, x, y - arc, H * .92, o.av, skin === 'bike' || skin === 'xc' || skin === 'row' ? clock * (skin === 'bike' ? 9 : 6) * (o.p > 0 && o.p < 100 ? 1 : 0) + i : clock * 8, arc > 4);
      const fs = clamp(rowH * .3, 11, h * .055); g.font = `600 ${fs}px Fredoka, sans-serif`; const tw = g.measureText(o.name).width + fs * 1.1; g.fillStyle = c; g.beginPath(); g.roundRect ? g.roundRect(-20, top + rowH * (i + .5) - fs * .75, tw + 20, fs * 1.5, fs * .75) : g.rect(0, top + rowH * (i + .5) - fs * .75, tw, fs * 1.5); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(o.name, fs * .45, top + rowH * (i + .5) + fs * .06);
      if (o.place) { g.font = `700 ${fs * 1.6}px Fredoka, sans-serif`; g.textAlign = 'right'; g.fillStyle = '#1b2a41'; g.lineWidth = 5; g.strokeStyle = '#fff'; g.strokeText(o.place, w - fs * .4, top + rowH * (i + .5)); g.fillText(o.place, w - fs * .4, top + rowH * (i + .5)); } g.textBaseline = 'alphabetic';
    });
    dots.draw(g, dt); raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
}
