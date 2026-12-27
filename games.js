// The three races, played on the phone. Each reports progress from 0 to 100 through onMove; the phone keeps its own time.
'use strict';
function playGame(el, { kind, skin, ed, av, seed, from = 0, practice, unit, goal, onMove, onDone }) {
  const W = ed === 'winter', C = PAL[ed];
  let p = from, v = 0, done = false, last = performance.now(), raf = 0, fx = null, clock = 0;
  el.innerHTML = `<div class="game"><canvas></canvas><div class="gbar"><i></i></div><div class="keys">${kind === 'jump' ? `<button data-k="J">${t('jump')}</button>` : `<button data-k="L"><b>◀</b>${t('left')}</button><button data-k="R"><b>▶</b>${t('right')}</button>`}</div></div>`;
  const cv = $('canvas', el), g = cv.getContext('2d'), bar = $('.gbar i', el), keys = $$('.keys button', el);
  const size = () => { const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); cv.width = r.width * d; cv.height = r.height * d; g.setTransform(d, 0, 0, d, 0, 0); return r; };
  let box = size(); const onSize = () => { box = size(); }; addEventListener('resize', onSize);
  const buzz = (ms) => { try { navigator.vibrate?.(ms); } catch { /* not supported */ } };
  const move = (d) => { if (done) return; p = clamp(p + d, 0, 100); bar.style.width = p + '%'; if (p >= 100) { if (practice) { p = 0; next = 0; hits.clear(); return; } done = true; onMove(100); onDone(); buzz(120); } else if (!practice) onMove(p); };
  const say = (text, good) => { fx = { text, good, t: 1 }; };
  const emoji = (e, x, y, s) => { g.font = `${s}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#000'; g.fillText(e, x, y); };
  const rider = (x, y, s, tilt = 0) => { g.save(); g.translate(x, y); g.rotate(tilt); g.fillStyle = COLOURS[av]; g.beginPath(); g.arc(0, 0, s * .62, 0, 7); g.fill(); g.lineWidth = 3; g.strokeStyle = '#fff'; g.stroke(); emoji(BUDDIES[av], 0, s * .04, s * .8); g.restore(); };
  const vehicle = new Image(); vehicle.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 40" width="300" height="120">${VEHICLE[skin]}</svg>`);
  const ride = (x, y, s) => { if (vehicle.complete && vehicle.naturalWidth) g.drawImage(vehicle, x - s, y, s * 2, s * .8); };

  // Rowing and cross-country: alternate left and right.
  let side = 'L', stroke = 0, tapped = 0;
  const strokeKey = (k) => { if (k !== side) { v *= .55; say('✕', false); return; } const gap = performance.now() - tapped; tapped = performance.now(); v += 1.3 * clamp(gap / 260); side = side === 'L' ? 'R' : 'L'; stroke = 1; buzz(12); light(); };
  const light = () => keys.forEach((b) => b.classList.toggle('on', kind === 'stroke' && b.dataset.k === side));
  // Downhill and cycling: three lanes, the same course for everyone.
  let lane = 1, laneX = 1, slow = 0, boost = 0, next = 0; const hits = new Set(), course = [];
  if (kind === 'steer') { const r = rng(seed); for (let y = 9; y < 96; y += 4.6) { const l = Math.floor(r() * 3), k = r(); if (k < .24) course.push({ y, l, star: 1 }); else { course.push({ y, l, e: r() }); if (k > .62) course.push({ y, l: (l + 1 + Math.floor(r() * 2)) % 3, e: r() }); } } }
  // Jumps: stop the marker in the green.
  let fly = 0, hop = 0, mt = 0, power = 0;
  const marker = () => .5 - .5 * Math.cos(mt * 2 * Math.PI / 1.9);
  const press = (k) => {
    if (done) return;
    if (kind === 'stroke') strokeKey(k);
    if (kind === 'steer') { lane = clamp(lane + (k === 'L' ? -1 : 1), 0, 2); buzz(10); }
    if (kind === 'jump' && !fly) { const q = clamp(1 - Math.abs(marker() - .5) / .5); power = q; hop = 3 + 9 * Math.pow(q, 1.5); fly = .001; buzz(15); }
  };
  keys.forEach((b) => b.addEventListener('pointerdown', (e) => { e.preventDefault(); press(b.dataset.k); }));
  const onKey = (e) => { if (e.repeat) return; const k = { ArrowLeft: 'L', ArrowRight: 'R', ' ': 'J' }[e.key]; if (k && (kind === 'jump') === (k === 'J')) { e.preventDefault(); press(k); } }; addEventListener('keydown', onKey);
  light();

  const backdrop = (h) => { const s = g.createLinearGradient(0, 0, 0, h); C.sky.forEach((c, i) => s.addColorStop([0, .6, 1][i], c)); g.fillStyle = s; g.fillRect(0, 0, box.width, h); };
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000), w = box.width, h = box.height; last = now; clock += dt;
    g.clearRect(0, 0, w, h);
    if (kind === 'stroke') {
      const d = v * Math.min(1, dt * 5); v -= d; if (d > .0005) move(d); stroke = Math.max(0, stroke - dt * 4);
      const hz = h * .42; backdrop(hz); g.fillStyle = C.mid; g.beginPath(); g.moveTo(0, hz);
      for (let i = 0; i <= 8; i++) g.lineTo((i / 8) * w, hz - 18 - 46 * Math.abs(Math.sin(i * 2.4 + Math.floor(p / 100)))); g.lineTo(w, hz); g.fill();
      g.fillStyle = W ? C.ground : C.water[0]; g.fillRect(0, hz, w, h - hz); g.fillStyle = W ? '#b9c9e6' : 'rgba(255,255,255,.45)';
      for (let i = 0; i < 14; i++) { const y = hz + 12 + (i % 7) * (h - hz) / 7, x = ((i * 137 - p * 26 * (1 + (i % 7) * .3)) % (w + 120) + w + 120) % (w + 120) - 60; g.fillRect(x, y, 46, 4); }
      const bob = Math.sin(clock * 5) * 2, x = w / 2 + stroke * 8, y = h * .68; rider(x, y - h * .07 + bob, Math.min(84, h * .3), stroke * .15); ride(x, y + bob, Math.min(78, w * .22));
    }
    if (kind === 'steer') {
      slow = Math.max(0, slow - dt / 1.6); boost = Math.max(0, boost - dt / 1.3); move(3.3 * (1 - .75 * slow) * (1 + .6 * (boost > 0 ? 1 : 0)) * dt);
      laneX += (lane - laneX) * Math.min(1, dt * 14);
      g.fillStyle = C.ground2; g.fillRect(0, 0, w, h); const rw = Math.min(w * .92, 460), x0 = (w - rw) / 2, lx = (l) => x0 + rw * (l + .5) / 3, you = h * .8, sy = (d) => you - d * (h / 17);
      g.fillStyle = W ? '#fff' : '#b9a27c'; g.fillRect(x0, 0, rw, h); g.strokeStyle = W ? '#d3dff2' : '#d8c7a5'; g.lineWidth = 4; g.setLineDash([22, 22]); g.lineDashOffset = -p * h / 17; for (const l of [1, 2]) { g.beginPath(); g.moveTo(x0 + rw * l / 3, 0); g.lineTo(x0 + rw * l / 3, h); g.stroke(); } g.setLineDash([]);
      const s = Math.min(rw / 4.2, h / 7); if (sy(100 - p) > -40) { for (let i = 0; i < 12; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? '#1b2a41' : '#fff'; g.fillRect(x0 + i * rw / 12, sy(100 - p) + j * 12, rw / 12, 12); } }
      course.forEach((o, i) => { const d = o.y - p; if (d > 15 || d < -4) return; if (o.star && hits.has(i)) return; emoji(o.star ? '⭐' : W ? (o.e < .6 ? '🌲' : '⛄') : (o.e < .6 ? '🐑' : '🚧'), lx(o.l), sy(d), s);
        if (!hits.has(i) && Math.abs(d) < .75 && Math.abs(laneX - o.l) < .5) { hits.add(i); if (o.star) { boost = 1; buzz(20); say('⚡', true); } else { slow = 1; boost = 0; buzz(90); say('💥', false); } } });
      rider(lx(laneX), you, s * 1.05, (lane - laneX) * .5 + (slow > .6 ? Math.sin(clock * 40) * .2 : 0));
    }
    if (kind === 'jump') {
      if (!fly) mt += dt; else { fly += dt / 1.05; if (fly >= 1) { fly = 0; mt = 0; const got = hop; say((power > .85 ? t('perfect') : power > .5 ? t('nice') : t('short')) + ` +${Math.round(got * goal / 100)} m`, power > .5); move(got); } }
      backdrop(h); const gy = h * .6, f = fly ? clamp((fly - .1) / .8) : 0, far = w * (.3 + .4 * hop / 12), sx = w * .2, x = fly ? sx + far * f : sx, y = gy - 26 - (fly ? Math.sin(f * Math.PI) * h * (.1 + .28 * power) : 0);
      g.fillStyle = W ? C.mid : C.near; g.beginPath(); g.moveTo(0, gy); g.lineTo(w * .3, gy - h * .3); g.lineTo(w * .55, gy - h * .12); g.lineTo(w * .8, gy - h * .34); g.lineTo(w, gy); g.fill();
      g.fillStyle = W ? '#eef3fb' : C.water[0]; g.fillRect(0, gy + 16, w, h); if (!W) { g.fillStyle = 'rgba(255,255,255,.4)'; for (let i = 0; i < 9; i++) g.fillRect(((i * 97 - clock * 60) % (w + 60) + w + 60) % (w + 60) - 30, gy + 30 + (i % 4) * 16, 40, 4); }
      const pad = (px, pw) => { g.fillStyle = W ? '#fff' : '#dfe5e4'; g.beginPath(); g.moveTo(px - pw, gy + 34); g.lineTo(px - pw * .7, gy); g.lineTo(px + pw * .7, gy - 2); g.lineTo(px + pw, gy + 34); g.fill(); if (W) { g.strokeStyle = '#9fb6dd'; g.lineWidth = 3; g.stroke(); } }; pad(sx, 42); if (fly) pad(sx + far, 42);
      if (skin === 'skijump') ride(x + 8, y + 12, 42); rider(x, y, 52, fly ? (W ? .35 : f * Math.PI * 2) : 0);
      const bx = w * .06, bw = w * .88, by = h - 58, m = fly ? null : marker(), gr = g.createLinearGradient(bx, 0, bx + bw, 0); [[0, '#d6493f'], [.28, '#f2b134'], [.42, '#3aa757'], [.58, '#3aa757'], [.72, '#f2b134'], [1, '#d6493f']].forEach(([o, c]) => gr.addColorStop(o, c));
      g.fillStyle = gr; g.beginPath(); g.roundRect ? g.roundRect(bx, by, bw, 34, 17) : g.rect(bx, by, bw, 34); g.fill(); if (m !== null) { g.fillStyle = '#fff'; g.strokeStyle = '#1b2a41'; g.lineWidth = 3; g.fillRect(bx + bw * m - 6, by - 11, 12, 56); g.strokeRect(bx + bw * m - 6, by - 11, 12, 56); }
    }
    if (fx) { fx.t -= dt; g.globalAlpha = clamp(fx.t * 2); g.font = `600 ${Math.min(38, w * .095)}px Fredoka, sans-serif`; g.textAlign = 'center'; g.lineWidth = 7; g.strokeStyle = '#fff'; g.fillStyle = fx.good ? '#1d6b3a' : '#a92b22'; g.strokeText(fx.text, w / 2, h * .17); g.fillText(fx.text, w / 2, h * .17); g.globalAlpha = 1; if (fx.t <= 0) fx = null; }
    if (!done) raf = requestAnimationFrame(frame);
  }
  bar.style.width = p + '%'; raf = requestAnimationFrame(frame);
  return () => { done = true; cancelAnimationFrame(raf); removeEventListener('resize', onSize); removeEventListener('keydown', onKey); };
}
