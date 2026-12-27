// Drawings for the races: the twelve travel buddies on skis, bikes and boats, the scenery and the particles. All vector, no image files.
'use strict';
const TAU = Math.PI * 2;
const FUR = { dragon: ['#43b56d', 'horn'], bear: ['#a0683c', 'round'], horse: ['#96643f', 'tall'], bee: ['#f5bb2c', 'feel'], fox: ['#ee7a34', 'point'], wolf: ['#8b98a7', 'point'], owl: ['#a07a54', 'tuft'], sheep: ['#f6f0e6', 'side'], fish: ['#45b4e0', 'fin'], eagle: ['#f3eee2', 'none'], cat: ['#eda94c', 'point'], frog: ['#7cc94b', 'eyes'] };
const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = (v) => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };
const blob = (g, x, y, rx, ry, c, a = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), a, 0, TAU); g.fill(); };
const poly = (g, c, pts) => { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
const limb = (g, c, w, pts) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };

// A head of about 2r wide. face: 0 from behind, 1 towards us, 2 looking right.
function head(g, x, y, r, av, face, winter) {
  const [fur, ear] = FUR[av], dark = shade(fur, -.3), team = COLOURS[av]; g.save(); g.translate(x, y);
  const ears = () => { for (const s of [-1, 1]) {
    if (ear === 'round') { blob(g, s * r * .78, -r * .68, r * .34, r * .34, dark); blob(g, s * r * .78, -r * .66, r * .2, r * .2, fur); }
    if (ear === 'point' || ear === 'tall') { const h = ear === 'tall' ? 1.75 : 1.5; poly(g, dark, [[s * r * .95, -r * .35], [s * r * .82, -r * h], [s * r * .2, -r * .8]]); poly(g, face ? '#f7c9b6' : fur, [[s * r * .82, -r * .5], [s * r * .77, -r * (h - .3)], [s * r * .4, -r * .8]]); }
    if (ear === 'horn') poly(g, '#ffe39a', [[s * r * .75, -r * .5], [s * r * 1.05, -r * 1.5], [s * r * .3, -r * .85]]);
    if (ear === 'feel') { limb(g, '#33291c', r * .1, [[s * r * .3, -r * .8], [s * r * .6, -r * 1.5]]); blob(g, s * r * .62, -r * 1.55, r * .16, r * .16, '#33291c'); }
    if (ear === 'tuft') poly(g, dark, [[s * r * .95, -r * .3], [s * r * 1.0, -r * 1.25], [s * r * .25, -r * .85]]);
    if (ear === 'side') blob(g, s * r * 1.05, -r * .1, r * .4, r * .2, '#d9cbb8', s * .5);
    if (ear === 'fin') poly(g, dark, [[s * r * .8, -r * .1], [s * r * 1.55, -r * .5], [s * r * 1.35, r * .3]]);
    if (ear === 'eyes') { blob(g, s * r * .5, -r * .95, r * .36, r * .36, fur); if (face) { blob(g, s * r * .5, -r * .98, r * .25, r * .25, '#fff'); blob(g, s * r * .52, -r * .95, r * .13, r * .13, '#16202e'); } }
  } };
  if (ear === 'none' || ear === 'fin') limb(g, dark, r * .3, [[0, -r * .8], [-r * .15, -r * 1.2]]);
  const gr = g.createRadialGradient(-r * .3, -r * .4, r * .1, 0, 0, r * 1.15); gr.addColorStop(0, shade(fur, .28)); gr.addColorStop(.65, fur); gr.addColorStop(1, dark); if (ear === 'side') for (let i = 0; i < 9; i++) blob(g, Math.cos(i * TAU / 9) * r * .8, Math.sin(i * TAU / 9) * r * .8, r * .38, r * .38, '#e9dfd0');
  blob(g, 0, 0, r, r * .96, gr);
  if (face) { const o = face === 2 ? r * .34 : 0, beak = ['eagle', 'owl'].includes(av);
    if (ear !== 'eyes') for (const s of [-1, 1]) { blob(g, s * r * .38 + o, -r * .02, r * .2, r * .25, '#fff'); blob(g, s * r * .38 + o * 1.25, r * .02, r * .11, r * .15, '#16202e'); blob(g, s * r * .38 + o * 1.25 - r * .04, -r * .04, r * .04, r * .05, '#fff'); }
    if (beak) poly(g, '#f0a11e', [[o - r * .22, r * .22], [o * 1.9 + r * .22, r * .24], [o * 1.7, r * .62]]);
    else { blob(g, o * 1.4, r * .45, r * .46, r * .32, shade(fur, .5)); blob(g, o * 1.8, r * .3, r * .15, r * .1, '#2a1f1c'); g.strokeStyle = '#2a1f1c'; g.lineWidth = r * .07; g.beginPath(); g.arc(o * 1.6, r * .42, r * .2, .3, Math.PI - .3); g.stroke(); }
  } else if (av === 'bee') for (const yy of [.15, .55]) limb(g, '#33291c', r * .17, [[-r * .8, r * yy], [r * .8, r * yy]]);
  // Hat or helmet in the player's colour
  g.save(); g.beginPath(); g.rect(-r * 1.3, -r * 1.3, r * 2.6, r * (face ? .95 : 1.25)); g.clip(); const hg = g.createLinearGradient(-r, -r, r, 0); hg.addColorStop(0, shade(team, .35)); hg.addColorStop(1, shade(team, -.2)); blob(g, 0, -r * .06, r * 1.07, r * 1.04, hg); if (!winter) for (const s of [-.45, 0, .45]) blob(g, s * r, -r * .75, r * .1, r * .24, '#00000055', s); g.restore();
  if (winter) { limb(g, '#fff', r * .3, face ? [[-r * .92, -r * .36], [0, -r * .46], [r * .92, -r * .36]] : [[-r, -r * .05], [0, r * .04], [r, -r * .05]]); }
  ears(); if (winter && ear !== 'none') blob(g, 0, -r * 1.12, r * .3, r * .3, '#fff'); g.restore();
}

// Riders seen from behind (the rower faces us). s = height of the figure, a = animation phase, lean = -1..1.
function riderBack(g, skin, x, y, s, av, a, lean = 0, ghost = false) {
  const c = COLOURS[av], d = shade(c, -.35), W = skin === 'ski' || skin === 'xc', u = s / 10; g.save(); g.translate(x, y); if (ghost) g.globalAlpha *= .85;
  if (skin !== 'row') blob(g, 0, 0, u * 3.4, u * .7, 'rgba(20,35,70,.22)');
  const jacket = g.createLinearGradient(-u * 2, 0, u * 2, 0); jacket.addColorStop(0, shade(c, .25)); jacket.addColorStop(.6, c); jacket.addColorStop(1, d);
  if (W) { const xc = skin === 'xc', k = xc ? Math.sin(a) : 0;
    g.rotate(lean * .32); for (const q of [-1, 1]) { const f = q * k * u * 1.1, sx = q * u * (xc ? .85 : 1.15); poly(g, '#17305c', [[sx - u * .42, u * 1.7 + f], [sx + u * .42, u * 1.7 + f], [sx + u * .5 + q * u * .25, -u * 1.5 + f], [sx - u * .5 + q * u * .25, -u * 1.5 + f]]); poly(g, '#ffd23f', [[sx - u * .42, u * 1.7 + f], [sx + u * .42, u * 1.7 + f], [sx + u * .43, u * 1.25 + f], [sx - u * .43, u * 1.25 + f]]);
      limb(g, '#2b3a55', u * 1.05, [[sx, -u * .2 + f], [sx + q * u * .15, -u * 1.9 + f * .5], [q * u * .5, -u * 3.4]]); }
    for (const q of [-1, 1]) { const f = xc ? q * k * u * 1.5 : 0, hx = q * u * 2.7, hy = -u * 3.4 - f; limb(g, '#5d6a80', u * .17, [[hx, hy], [hx + q * u * .5, u * .5]]); limb(g, d, u * .95, [[q * u * 1.25, -u * 5.5], [q * u * 2.4, -u * 4.5 - f * .4], [hx, hy]]); blob(g, hx, hy, u * .5, u * .5, '#fff'); }
  }
  if (skin === 'bike') { const k = Math.sin(a), k2 = Math.cos(a); g.rotate(lean * .3); limb(g, '#1d2430', u * .62, [[0, -u * .3], [0, -u * 2.7]]); limb(g, '#e8edf2', u * .14, [[0, -u * .4], [0, -u * 2.6]]); limb(g, c, u * .3, [[0, -u * 2.4], [0, -u * 3.6]]); limb(g, '#1d2430', u * .3, [[-u * 2, -u * 4.4], [u * 2, -u * 4.4]]);
    for (const q of [-1, 1]) { const f = q * k * u * .75; blob(g, q * u * .8, -u * .9 + f, u * .5, u * .28, '#fff'); limb(g, FUR[av][0], u * .72, [[q * u * .75, -u * 1.1 + f], [q * u * (1.05 + .1 * k2), -u * 2.3 + f * .6]]); limb(g, '#27303f', u * 1.05, [[q * u * (1.05 + .1 * k2), -u * 2.4 + f * .6], [q * u * .5, -u * 3.6]]); limb(g, d, u * .85, [[q * u * 1.2, -u * 5.6], [q * u * 2, -u * 5], [q * u * 1.8, -u * 4.4]]); }
    blob(g, 0, -u * 3.6, u * 1, u * .45, '#141a24'); }
  if (skin === 'row') { const k = Math.sin(a), dip = Math.cos(a) > 0; g.rotate(lean * .1);
    blob(g, 0, u * .55, u * 4, u * .75, 'rgba(10,50,80,.28)');
    for (const q of [-1, 1]) { const ox = q * u * (5.7 - k * .4), oy = dip ? u * .5 : -u * 1.9; limb(g, '#d9b27c', u * .26, [[q * u * 1.1, -u * 2.6], [ox, oy]]); blob(g, ox, oy, u * .75, u * .32, c, q * (dip ? .5 : -.3)); }
    const h = g.createLinearGradient(-u * 3, 0, u * 3, 0); h.addColorStop(0, '#d79a5b'); h.addColorStop(.5, '#b8733a'); h.addColorStop(1, '#7d4a22'); g.fillStyle = '#6b3f1d'; g.beginPath(); g.ellipse(0, -u * 1.5, u * 2.7, u * .7, 0, 0, TAU); g.fill();
    limb(g, d, u * .9, [[-u * 1.1, -u * 4.4], [-u * 1.7, -u * 3.4 + k * u * .4], [-u * 1.1, -u * 2.6]]); limb(g, d, u * .9, [[u * 1.1, -u * 4.4], [u * 1.7, -u * 3.4 + k * u * .4], [u * 1.1, -u * 2.6]]); }
  const by = (skin === 'row' ? -3.3 : skin === 'bike' ? -4.7 : -4.5) * u, bob = Math.abs(Math.sin(a)) * u * .15; g.save(); g.translate(0, -bob);
  g.fillStyle = jacket; g.beginPath(); g.ellipse(0, by, u * 1.6, u * 1.85, 0, 0, TAU); g.fill(); limb(g, 'rgba(255,255,255,.75)', u * .3, [[-u * 1.35, by + u * .15], [0, by + u * .4], [u * 1.35, by + u * .15]]);
  head(g, 0, by - u * 2.75, u * 1.65, av, skin === 'row' ? 1 : 0, W); g.restore();
  if (skin === 'row') { const h = g.createLinearGradient(0, -u * 1.6, 0, u); h.addColorStop(0, '#d79a5b'); h.addColorStop(1, '#8a5226'); g.fillStyle = h; g.beginPath(); g.moveTo(-u * 2.8, -u * 1.5); g.quadraticCurveTo(0, -u * .5, u * 2.8, -u * 1.5); g.quadraticCurveTo(u * 2.3, u * .7, 0, u * .75); g.quadraticCurveTo(-u * 2.3, u * .7, -u * 2.8, -u * 1.5); g.fill(); limb(g, c, u * .3, [[-u * 2.5, -u * .95], [-u * 1.3, -u * .38], [0, -u * .22], [u * 1.3, -u * .38], [u * 2.5, -u * .95]]); }
  g.restore();
}

// Riders seen from the side, going right. Used for the jumps and on the big screen.
function riderSide(g, skin, x, y, s, av, a, pose = 0) {
  const c = COLOURS[av], d = shade(c, -.35), fur = FUR[av][0], u = s / 10, k = Math.sin(a), W = !['row', 'bike', 'rock'].includes(skin); g.save(); g.translate(x, y);
  const body = (x1, y1, x2, y2, w = 2.5) => { limb(g, d, u * (w + .3), [[x1 * u, y1 * u + u * .15], [x2 * u, y2 * u + u * .15]]); limb(g, c, u * w, [[x1 * u, y1 * u], [x2 * u, y2 * u]]); };
  const L = (col, w, ...p) => limb(g, col, w * u, p.map(([a1, b1]) => [a1 * u, b1 * u])), pants = '#2b3a55';
  if (skin === 'ski') { L('#26364f', .4, [-3.6, -.1], [3.4, -.1], [4.3, -.6]); L('#5d6a80', .18, [1.8, -4], [-3, -3.4]); L(pants, 1.2, [-1.6, -3.4], [.9, -2.6], [-.3, -.6]); body(-1.6, -3.8, 1, -5.2); L(d, .9, [.8, -5], [2.2, -3.8]); head(g, 2.2 * u, -6.7 * u, 1.75 * u, av, 2, true); }
  if (skin === 'xc') { L('#26364f', .34, [-3.8 + k, -.1], [2.6 + k, -.1], [3.4 + k, -.5]); L(pants, 1.05, [-.6, -3.7], [-.4 - k * 1.1, -2], [-.9 - k * 1.9, -.4]); L(pants, 1.05, [-.6, -3.7], [.5 + k * 1.1, -2], [.1 + k * 1.9, -.4]); L('#5d6a80', .17, [2 - k * 2, -4.4], [.6 - k * 2.6, 0]); body(-.6, -4, .6, -6); L(d, .85, [.5, -5.9], [1.2 - k, -4.6], [2 - k * 2, -4.4]); head(g, 1.4 * u, -8 * u, 1.7 * u, av, 2, true); }
  if (skin === 'bike') { for (const wx of [-2.6, 2.7]) { g.strokeStyle = '#1d2430'; g.lineWidth = u * .42; g.beginPath(); g.arc(wx * u, -1.7 * u, 1.55 * u, 0, TAU); g.stroke(); g.lineWidth = u * .08; g.strokeStyle = '#c8d0d8'; for (let i = 0; i < 4; i++) { const q = a + i * Math.PI / 4; g.beginPath(); g.moveTo(wx * u - Math.cos(q) * 1.4 * u, -1.7 * u - Math.sin(q) * 1.4 * u); g.lineTo(wx * u + Math.cos(q) * 1.4 * u, -1.7 * u + Math.sin(q) * 1.4 * u); g.stroke(); } }
    L(c, .34, [-2.6, -1.7], [-.1, -1.6], [1.9, -4], [-1, -3.9], [-.1, -1.6]); L(c, .34, [-2.6, -1.7], [-1, -3.9], [-1.1, -4.5]); L(c, .34, [2.7, -1.7], [1.9, -4], [1.8, -4.8]); L('#141a24', .5, [-1.7, -4.6], [-.5, -4.6]); const px = Math.cos(a) * .7, py = Math.sin(a) * .7; L('#27303f', 1, [-1, -4.7], [.8 + px * .5, -3.8 + py * .5]); L(fur, .7, [.8 + px * .5, -3.8 + py * .5], [px, -1.5 + py]); body(-.9, -5.2, .5, -6.8, 2.2); L(d, .8, [.5, -6.6], [1.4, -5.6], [1.9, -4.9]); head(g, 1.1 * u, -8.8 * u, 1.7 * u, av, 2, false); }
  if (skin === 'row') { L(d, .9, [.2, -3.7], [-1 + k, -3]); body(0, -2, .3 + k * .5, -4, 2.3); head(g, (.6 + k * .7) * u, -5.9 * u, 1.65 * u, av, 2, false); const h = g.createLinearGradient(0, -2 * u, 0, .3 * u); h.addColorStop(0, '#d79a5b'); h.addColorStop(1, '#8a5226'); g.fillStyle = h; g.beginPath(); g.moveTo(-4.6 * u, -2 * u); g.quadraticCurveTo(0, -1.2 * u, 4.9 * u, -2.3 * u); g.quadraticCurveTo(3.4 * u, .4 * u, 0, .4 * u); g.quadraticCurveTo(-3.8 * u, .4 * u, -4.6 * u, -2 * u); g.fill(); L(c, .3, [-4.2, -1.3], [0, -.7], [4.3, -1.4]); L('#d9b27c', .25, [-.6 + k, -3], [.8 - k * 2.6, Math.cos(a) > 0 ? .5 : -.9]); }
  if (skin === 'skijump') { if (pose) { g.rotate(-.12); L('#26364f', .38, [-3.4, .2], [4.6, -1.3], [5.2, -1.8]); L(pants, 1.05, [-1.4, -1], [1.2, -2.2]); body(1.2, -2.3, 3.4, -3.4, 2); L(d, .75, [3, -3.1], [.6, -2.9]); head(g, 5 * u, -4.3 * u, 1.6 * u, av, 2, true); } else { L('#26364f', .38, [-3.4, -.1], [3.6, -.1], [4.3, -.5]); L(pants, 1.2, [-1.6, -2.8], [1, -2.3], [-.2, -.6]); body(-1.5, -3.2, 1.1, -3.9, 2.2); L(d, .75, [1, -3.8], [-1.8, -3.6]); head(g, 2.6 * u, -4.7 * u, 1.6 * u, av, 2, true); } }
  if (skin === 'rock') { const tr = shade(c, -.1); if (pose) { L(fur, 1, [-.8, .9], [1.3, 1.1], [.4, 2.6]); body(-.9, .3, .5, -1.2, 2.4); L(fur, .8, [.4, -.9], [1.8, .6]); L(tr, 1.3, [-.9, .7], [.2, 1]); head(g, 1.1 * u, -2.8 * u, 1.65 * u, av, 2, false); } else { L(fur, .95, [-.2, -3.4], [.6 - k * 1.4, -1.8], [-k * 2.2, -.3]); L(fur, .95, [-.2, -3.4], [.6 + k * 1.4, -1.8], [k * 2.2, -.3]); L(tr, 1.5, [-.2, -3.5], [.1, -3]); body(-.1, -4, .5, -5.7, 2.2); L(fur, .75, [.5, -5.6], [1.3 + k, -4.6], [2.2 + k, -5]); head(g, 1.1 * u, -7.7 * u, 1.7 * u, av, 2, false); } }
  if (skin === 'stork' || skin === 'drake') { const bird = skin === 'stork', m = bird ? '#ffffff' : '#9a6be0', dm = bird ? '#cfdae6' : '#6b41b0', tip = bird ? '#1e2430' : '#c9a8ff', fl = Math.sin(a) * 3.4;
    const wing = (dx, col) => { poly(g, col, [[(dx + 1.6) * u, -3.6 * u], [(dx - .6) * u, (-3.6 - fl) * u], [(dx - 3.4) * u, (-3.4 - fl * 1.25) * u], [(dx - 2.4) * u, (-3.3 - fl * .55) * u], [(dx - 1.6) * u, -3 * u]]); poly(g, tip, [[(dx - .6) * u, (-3.6 - fl) * u], [(dx - 3.4) * u, (-3.4 - fl * 1.25) * u], [(dx - 2.4) * u, (-3.3 - fl * .55) * u]]); };
    wing(1.2, dm); if (bird) { L('#e2452f', .28, [-2.4, -2.4], [-5.8, -1.7]); L('#e2452f', .28, [-2.2, -2.2], [-5.5, -1.3]); poly(g, tip, [[-2.6 * u, -3.5 * u], [-4.9 * u, -3 * u], [-2.6 * u, -2.2 * u]]); } else { L(m, 1, [-2.4, -2.8], [-4.4, -2.2], [-6, -3.1]); poly(g, tip, [[-5.7 * u, -3.7 * u], [-7.3 * u, -3.9 * u], [-6 * u, -2.5 * u]]); L(dm, .7, [-1.2, -2], [-2.2, -1.1]); }
    blob(g, 0, -2.85 * u, 3.1 * u, 1.35 * u, dm); blob(g, 0, -3.05 * u, 3.05 * u, 1.2 * u, m); L(m, bird ? .8 : 1.3, [2.3, -3.3], [3.7, -4.1], [4.4, -5]); blob(g, 4.6 * u, -5.2 * u, u * (bird ? .85 : 1.15), u * (bird ? .75 : .95), m);
    if (bird) poly(g, '#e2452f', [[5.2 * u, -5.6 * u], [8.2 * u, -4.8 * u], [5.2 * u, -4.8 * u]]); else { blob(g, 5.6 * u, -4.95 * u, u * .95, u * .6, m); blob(g, 6.1 * u, -5.1 * u, u * .12, u * .12, '#2a1f3c'); poly(g, '#ffe39a', [[4 * u, -5.9 * u], [3.3 * u, -7 * u], [4.6 * u, -6.1 * u]]); } blob(g, 4.9 * u, -5.4 * u, u * .17, u * .2, '#16202e');
    L(pants, .9, [-.4, -4.2], [.9, -3.6], [.7, -2.4]); body(-.4, -4.6, -.1, -6, 2); L(d, .7, [0, -5.8], [1.4, -5], [2.6, -4.2]); head(g, .4 * u, -7.8 * u, 1.55 * u, av, 2, false); wing(0, m); }
  g.restore();
}

// A name above a rider.
function tag(g, text, x, y, c, fs = 12) { if (!text) return; g.font = `600 ${fs}px Fredoka, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; const w = g.measureText(text).width + fs; g.fillStyle = shade(c, -.25); g.beginPath(); g.roundRect ? g.roundRect(x - w / 2, y - fs * .7, w, fs * 1.4, fs * .7) : g.rect(x - w / 2, y - fs * .7, w, fs * 1.4); g.fill(); g.fillStyle = '#fff'; g.fillText(text, x, y + fs * .05); g.textBaseline = 'alphabetic'; }

// Scenery is painted once and reused; that keeps old phones smooth.
const stamps = {};
function stamp(name) {
  if (stamps[name]) return stamps[name]; const c = document.createElement('canvas'), g = c.getContext('2d'), N = 200; c.width = c.height = N; g.translate(N / 2, N - 6); const b = (x, y, rx, ry, col) => blob(g, x, y, rx, ry, col);
  const firs = (snow) => { limb(g, '#5a3d28', 12, [[0, 0], [0, -30]]); for (let i = 0; i < 4; i++) { const y = -22 - i * 38, w = 58 - i * 12, h = 62; poly(g, ['#1c4a44', '#22574d', '#296555', '#31735e'][i], [[-w, y], [0, y - h], [w, y]]); poly(g, 'rgba(0,20,30,.2)', [[w * .15, y], [0, y - h], [w, y]]); if (snow) { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, y - h - 2); g.lineTo(-w * .72, y - 14); g.quadraticCurveTo(-w * .4, y - 26, -w * .2, y - 12); g.quadraticCurveTo(0, y - 28, w * .2, y - 14); g.quadraticCurveTo(w * .4, y - 28, w * .7, y - 15); g.closePath(); g.fill(); g.fillStyle = 'rgba(110,145,200,.3)'; g.beginPath(); g.moveTo(0, y - h); g.lineTo(w * .15, y - 18); g.lineTo(w * .7, y - 15); g.fill(); } } };
  const draw = {
    fir: () => firs(true), firs: () => firs(false),
    cypress: () => { limb(g, '#5a3d28', 9, [[0, 0], [0, -22]]); b(0, -95, 24, 84, '#2f5a3a'); b(-6, -100, 14, 70, '#3f7449'); },
    olive: () => { limb(g, '#7a5d43', 15, [[0, 0], [-6, -40], [12, -72]]); limb(g, '#7a5d43', 9, [[-4, -36], [-28, -70]]); for (const [x, y, r] of [[-34, -84, 30], [30, -88, 34], [0, -112, 36], [-8, -78, 28]]) b(x, y, r, r * .8, '#6f8a57'); for (const [x, y, r] of [[-38, -92, 18], [24, -98, 20], [-4, -124, 21]]) b(x, y, r, r * .7, '#90aa74'); },
    bush: () => { for (const [x, r, c2] of [[-30, 26, '#4a8a46'], [28, 24, '#4a8a46'], [0, 34, '#5ea054']]) b(x, -r * .8, r, r * .85, c2); for (let i = 0; i < 9; i++) b(-42 + i * 10, -18 - (i * 17) % 28, 4, 4, i % 2 ? '#e76f9b' : '#fff'); },
    house: () => { poly(g, '#f4e3c3', [[-62, 0], [-62, -66], [62, -66], [62, 0]]); poly(g, 'rgba(120,80,40,.18)', [[20, 0], [20, -66], [62, -66], [62, 0]]); poly(g, '#c8603c', [[-76, -62], [0, -122], [76, -62]]); poly(g, '#a94a2b', [[10, -114], [76, -62], [30, -62]]); for (const x of [-40, -4, 32]) { poly(g, '#4a6f8a', [[x, -28], [x, -50], [x + 16, -50], [x + 16, -28]]); poly(g, '#3f7f5b', [[x - 6, -28], [x - 6, -50], [x, -50], [x, -28]]); } },
    reed: () => { for (let i = 0; i < 13; i++) { const x = -50 + i * 8.5, h = 60 + (i * 31) % 50; limb(g, i % 2 ? '#5f8f45' : '#79a852', 4, [[x, 0], [x + (i % 3 - 1) * 9, -h]]); if (i % 3 === 0) limb(g, '#7a4a28', 9, [[x + (i % 3 - 1) * 9, -h], [x + (i % 3 - 1) * 9, -h - 18]]); } },
    buoy: () => { b(0, -2, 34, 8, 'rgba(0,50,80,.25)'); b(0, -22, 26, 24, '#e4502f'); b(-7, -30, 9, 9, '#ff9b7c'); limb(g, '#fff', 9, [[-24, -18], [0, -13], [24, -18]]); limb(g, '#33404f', 4, [[0, -44], [0, -74]]); poly(g, '#ffd23f', [[0, -74], [30, -64], [0, -54]]); },
    swan: () => { b(0, -2, 48, 8, 'rgba(0,50,80,.25)'); b(0, -20, 42, 20, '#fff'); poly(g, '#e6edf5', [[-20, -24], [-56, -44], [-30, -8]]); limb(g, '#fff', 11, [[30, -24], [40, -52], [28, -76], [40, -86]]); poly(g, '#ef7d22', [[42, -92], [62, -82], [42, -80]]); b(40, -88, 3, 3, '#111'); },
    gate0: () => { limb(g, '#4c5668', 6, [[-32, 0], [-32, -110]]); limb(g, '#4c5668', 6, [[32, 0], [32, -110]]); poly(g, '#e03c3c', [[-32, -106], [32, -106], [32, -58], [-32, -58]]); poly(g, '#ff7a70', [[-32, -106], [32, -106], [-32, -80]]); },
    gate1: () => { limb(g, '#4c5668', 6, [[-32, 0], [-32, -110]]); limb(g, '#4c5668', 6, [[32, 0], [32, -110]]); poly(g, '#2d62d8', [[-32, -106], [32, -106], [32, -58], [-32, -58]]); poly(g, '#7ba0ff', [[-32, -106], [32, -106], [-32, -80]]); },
    snowman: () => { b(0, -4, 54, 9, 'rgba(40,70,130,.22)'); for (const [y, r] of [[-38, 40], [-94, 29], [-134, 21]]) { b(0, y, r, r, '#cfdcf2'); b(-r * .12, y - r * .1, r * .87, r * .87, '#fff'); } limb(g, '#c43c3c', 11, [[-24, -114], [0, -108], [24, -114]]); limb(g, '#c43c3c', 10, [[12, -110], [20, -80]]); poly(g, '#ef8a2c', [[-2, -138], [30, -130], [-2, -128]]); b(-8, -142, 3.4, 4, '#111'); b(8, -142, 3.4, 4, '#111'); poly(g, '#22293a', [[-26, -150], [26, -150], [26, -156], [16, -156], [14, -184], [-14, -184], [-16, -156], [-26, -156]]); limb(g, '#6b4a31', 5, [[-26, -98], [-62, -122]]); limb(g, '#6b4a31', 5, [[26, -98], [62, -118]]); },
    rock: () => { b(4, -3, 72, 12, 'rgba(30,40,60,.22)'); poly(g, '#7d8796', [[-66, 0], [-56, -48], [-18, -82], [30, -74], [62, -34], [68, 0]]); poly(g, '#a3adba', [[-56, -48], [-18, -82], [30, -74], [4, -42], [-32, -34]]); poly(g, '#5f6978', [[4, -42], [30, -74], [62, -34], [68, 0], [20, 0]]); },
    snowrock: () => { stamps.rock || stamp('rock'); g.drawImage(stamps.rock, -N / 2, -N + 6); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-58, -44); g.quadraticCurveTo(-24, -96, 32, -78); g.quadraticCurveTo(54, -52, 40, -52); g.quadraticCurveTo(18, -66, 4, -50); g.quadraticCurveTo(-20, -62, -34, -38); g.closePath(); g.fill(); },
    sheep: () => { b(0, -3, 58, 9, 'rgba(60,50,20,.25)'); for (const x of [-28, -12, 14, 28]) limb(g, '#3a3330', 9, [[x, -22], [x, -2]]); for (let i = 0; i < 11; i++) b(Math.cos(i * TAU / 11) * 40, -54 + Math.sin(i * TAU / 11) * 22, 18, 18, i > 5 ? '#fff' : '#e4dccd'); b(0, -56, 44, 26, '#faf6ee'); b(0, -62, 20, 24, '#3a3330'); b(-24, -72, 11, 6, '#3a3330'); b(24, -72, 11, 6, '#3a3330'); b(-7, -66, 5, 6, '#fff'); b(7, -66, 5, 6, '#fff'); b(-7, -65, 2.5, 3, '#111'); b(7, -65, 2.5, 3, '#111'); b(0, -84, 18, 10, '#fff'); },
    barrier: () => { b(0, -2, 80, 9, 'rgba(60,50,20,.25)'); for (const x of [-56, 56]) limb(g, '#6d7580', 9, [[x, 0], [x, -78]]); for (const y of [-72, -40]) { poly(g, '#fff', [[-76, y], [76, y], [76, y + 24], [-76, y + 24]]); for (let i = 0; i < 4; i++) poly(g, '#e2452f', [[-70 + i * 40, y + 24], [-54 + i * 40, y], [-36 + i * 40, y], [-52 + i * 40, y + 24]]); } b(-56, -86, 9, 9, '#ffc21f'); b(56, -86, 9, 9, '#ffc21f'); },
    star: () => { const gl = g.createRadialGradient(0, -90, 10, 0, -90, 92); gl.addColorStop(0, 'rgba(255,225,90,.75)'); gl.addColorStop(1, 'rgba(255,225,90,0)'); g.fillStyle = gl; g.fillRect(-100, -190, 200, 200); const p = (r, col, dy = 0) => poly(g, col, Array.from({ length: 10 }, (_, i) => { const q = -Math.PI / 2 + i * Math.PI / 5, k = i % 2 ? r * .5 : r; return [Math.cos(q) * k, -90 + dy + Math.sin(q) * k]; })); p(66, '#d98a00', 5); p(64, '#ffcb1f'); p(44, '#ffe57a', -3); },
  };
  draw[name](); return (stamps[name] = c);
}

// Sky with sun, clouds and mountain ranges, painted once per race and slid sideways in the bends.
function panorama(w, h, ed, skin) {
  const c = document.createElement('canvas'), W = Math.ceil(w * 1.8), k = Math.min(2, devicePixelRatio || 1); c.width = W * k; c.height = Math.ceil(h * k); const g = c.getContext('2d'), snow = ed === 'winter', r = rng(skin.length * 31 + 7); g.scale(k, k);
  const s = g.createLinearGradient(0, 0, 0, h); (snow ? ['#3d7fd0', '#93c3ee', '#f6e4d6'] : ['#1f86d8', '#7cc6f2', '#fdeecb']).forEach((x, i) => s.addColorStop(i / 2, x)); g.fillStyle = s; g.fillRect(0, 0, W, h);
  const sx = W * .62, sy = h * .34, sun = g.createRadialGradient(sx, sy, 2, sx, sy, h * .75); sun.addColorStop(0, '#fffdf0'); sun.addColorStop(.12, '#fff3c0'); sun.addColorStop(.16, 'rgba(255,240,180,.5)'); sun.addColorStop(1, 'rgba(255,240,180,0)'); g.fillStyle = sun; g.fillRect(0, 0, W, h);
  for (let i = 0; i < 9; i++) { const x = r() * W, y = h * (.08 + r() * .35), q = h * (.04 + r() * .05); for (const [dx, dy, m] of [[-1.6, .2, .8], [0, 0, 1.2], [1.5, .25, .9], [2.6, .45, .5], [-2.6, .45, .5]]) blob(g, x + dx * q, y + dy * q, q * m * 1.3, q * m * .75, 'rgba(255,255,255,.75)'); }
  const ridge = (base, amp, step, col, dark, cap) => { let x = -step; while (x < W + step) { const p = amp * (.55 + r() * .45), wd = step * (1.1 + r() * .5), top = base - p; poly(g, col, [[x - wd, base + 2], [x, top], [x + wd, base + 2]]); poly(g, dark, [[x, top], [x + wd, base + 2], [x + wd * .1, base + 2], [x - wd * .08, top + p * .45]]);
    if (cap) { const q = cap * (.8 + r() * .4), e = wd * q; poly(g, '#fff', [[x, top], [x + e, top + p * q], [x + e * .5, top + p * q * .78], [x + e * .12, top + p * q * 1.1], [x - e * .3, top + p * q * .75], [x - e, top + p * q]]); poly(g, 'rgba(120,150,205,.45)', [[x, top], [x + e, top + p * q], [x + e * .5, top + p * q * .78], [x + e * .12, top + p * q * 1.1], [x - wd * .03, top + p * q * .4]]); } x += step * (.75 + r() * .5); } };
  const sea = skin === 'bike';
  if (sea) { g.fillStyle = '#2f9cc9'; g.fillRect(0, h * .8, W, h * .2); for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(r() * W, h * (.82 + r() * .16), 6 + r() * 16, 1.4); } for (let i = 0; i < 6; i++) { const x = r() * W, y = h * (.84 + r() * .08); poly(g, '#fff', [[x, y], [x, y - 17], [x + 11, y]]); poly(g, '#e8e0d0', [[x - 2, y], [x - 2, y - 13], [x - 9, y]]); poly(g, '#8a4b2a', [[x - 10, y + 1], [x + 12, y + 1], [x + 8, y + 5], [x - 7, y + 5]]); } ridge(h * .84, h * .12, W * .1, '#8fb3c9', '#7ba2bc', 0); }
  else if (skin === 'stork') { ridge(h * .8, h * .1, W * .16, '#9cc4c9', '#8cb6bd', 0); ridge(h * .84, h * .06, W * .09, '#79ad80', '#699e72', 0); const st = ['#e9c84f', '#7cb557', '#d9b545', '#93c465']; for (let i = 0; i < 26; i++) poly(g, st[i % 4], [[i * W / 24 - W * .05, h], [i * W / 24, h * .82], [(i + 1) * W / 24, h * .82], [(i + 1.4) * W / 24 - W * .05, h]]); }
  else { ridge(h, h * .72, W * .17, snow ? '#8ba6d6' : '#8ea6c4', snow ? '#6f8cc2' : '#7089ab', snow ? .75 : .42); ridge(h, h * .42, W * .12, snow ? '#b7c9ea' : '#5f8f78', snow ? '#93abd8' : '#4b7a66', snow ? .6 : 0); for (let x = 0; x < W; x += 5 + r() * 6) { const q = h * (.07 + r() * .09); poly(g, snow ? '#456b86' : '#2f6350', [[x - q * .35, h + 1], [x, h - q], [x + q * .35, h + 1]]); if (snow) poly(g, '#e8f0fb', [[x - q * .16, h - q * .5], [x, h - q], [x + q * .14, h - q * .55]]); } }
  return c;
}

// Bled island with its church, for the horizon of the rowing race.
function island(g, x, y, s) {
  blob(g, x, y, s * 1.25, s * .16, 'rgba(20,70,90,.35)'); blob(g, x, y - s * .06, s, s * .17, '#c9b58c'); for (let i = 0; i < 11; i++) { const q = -.9 + i * .18; blob(g, x + q * s, y - s * (.18 + .12 * Math.cos(q * 1.6)), s * .17, s * .2, i % 2 ? '#2f6e4a' : '#3b8258'); }
  poly(g, '#fff4df', [[x - s * .12, y - s * .25], [x - s * .12, y - s * .6], [x + s * .34, y - s * .6], [x + s * .34, y - s * .25]]); poly(g, '#b5533a', [[x - s * .16, y - s * .58], [x + s * .02, y - s * .76], [x + s * .3, y - s * .76], [x + s * .4, y - s * .58]]); poly(g, '#fff', [[x - s * .32, y - s * .25], [x - s * .32, y - s * .95], [x - s * .14, y - s * .95], [x - s * .14, y - s * .25]]); poly(g, '#3b4a5c', [[x - s * .35, y - s * .94], [x - s * .23, y - s * 1.42], [x - s * .11, y - s * .94]]);
  for (let i = 0; i < 8; i++) blob(g, x + (-.8 + i * .23) * s, y - s * .1, s * .13, s * .13, '#4d9a63'); poly(g, '#e6dcc5', [[x - s * .05, y - s * .24], [x + s * .05, y - s * .24], [x + s * .12, y + s * .03], [x - s * .1, y + s * .03]]);
}

// Paper confetti over the whole screen, for the finish.
function confetti() {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return; const c = document.createElement('canvas'), g = c.getContext('2d'), w = c.width = innerWidth, h = c.height = innerHeight, k = Math.max(5, Math.min(w, h) * .012); c.className = 'confetti'; document.body.append(c);
  const P = Array.from({ length: 170 }, (_, i) => ({ x: Math.random() * w, y: -Math.random() * h * 1.1, v: h * (.2 + Math.random() * .22), a: Math.random() * TAU, s: 2 + Math.random() * 5, c: ['#ffd23f', '#e2452f', '#2d62d8', '#2ecc71', '#ffffff', '#ff8fc0'][i % 6] })), t0 = performance.now(); let last = t0;
  requestAnimationFrame(function fall(now) { const dt = Math.min(.05, (now - last) / 1000); last = now; g.clearRect(0, 0, w, h); let left = 0; for (const p of P) { p.y += p.v * dt; p.a += p.s * dt; if (p.y > h + 20) { if (now - t0 > 4500) continue; p.y = -20; } left++; g.save(); g.translate(p.x + Math.sin(p.a * .7) * k * 3, p.y); g.rotate(p.a); g.scale(1, Math.cos(p.a * 1.7)); g.fillStyle = p.c; g.fillRect(-k, -k * .6, k * 2, k * 1.2); g.restore(); } if (left && now - t0 < 12000) requestAnimationFrame(fall); else c.remove(); });
}

// Small moving dots: snow, spray, dust and sparks.
function particles() {
  const P = []; return {
    add(n, f) { for (let i = 0; i < n && P.length < 260; i++) P.push({ life: 1, fade: 1.6, vx: 0, vy: 0, gy: 0, r: 3, c: '#fff', ...f(i) }); },
    draw(g, dt) { for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.life -= dt * p.fade; if (p.life <= 0) { P.splice(i, 1); continue; } p.vy += p.gy * dt; p.x += p.vx * dt; p.y += p.vy * dt; g.globalAlpha = Math.min(1, p.life * 1.6); blob(g, p.x, p.y, p.r * (.5 + p.life * .5), p.r * (.5 + p.life * .5), p.c); } g.globalAlpha = 1; },
  };
}
