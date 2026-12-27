// The big screen: knows the rules, keeps the score and sends every phone its own view.
'use strict';
const RACE_MS = 50000, RACE_COUNT = 4000, CHANGE = 3000; // CHANGE: time to switch after the last answer is in
const TIME = { travel: 4800, q: 40000, reveal: 8000, intro: 15000, race: RACE_MS + RACE_COUNT, rres: 7000 };
function host() {
  document.body.className = 'host'; const app = $('#app'), now = () => Date.now(), fast = query.has('fast') ? +query.get('fast') || 1 : 1;
  const fresh = () => ({ v: 1, code: null, ed: [11, 0, 1, 2].includes(new Date().getMonth()) ? 'winter' : 'summer', phase: 'lobby', step: 0, game: now().toString(36), players: {}, variant: { summer: 0, winter: 0 }, seed: 1, order: [0, 1, 2, 3], ends: 0, paused: 0, answers: {}, ready: {}, prog: {}, done: {}, scored: false, sound: true });
  let S = store.get('host'); if (!S || S.v !== 1) S = fresh(); S.stats ||= { quick: {}, right: {}, race: {} }; const lines = {}, seen = {}, sent = {}; let peer = null, note = '', drawn = '', busy = 0;
  const save = () => store.set('host', S), list = () => Object.entries(S.players).map(([id, p]) => ({ id, ...p })), stop = () => STOPS[S.ed][S.step], lastStep = () => S.step === STOPS[S.ed].length - 1;
  const on = (id) => lines[id]?.open && now() - (seen[id] || 0) < 9000, online = () => list().filter((p) => on(p.id));
  const table = () => list().sort((a, b) => b.pts - a.pts || a.since - b.since), placeOf = (id) => { const me = S.players[id].pts; return 1 + list().filter((p) => p.pts > me).length; };
  const raceOrder = () => list().filter((p) => p.id in S.prog || p.id in S.done).sort((a, b) => (S.done[a.id] ?? 1e9) - (S.done[b.id] ?? 1e9) || (S.prog[b.id] || 0) - (S.prog[a.id] || 0));
  const left = () => Math.max(0, S.paused ? S.paused : S.ends - now());

  // Connection. The code stays the same, so a phone always finds its way back.
  const newCode = () => Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPRSTUVWXYZ'[Math.floor(Math.random() * 23)]).join('');
  let detour = null, detourCode = '';
  function open() {
    if (!S.code) { S.code = newCode(); save(); } if (detourCode !== S.code) { detour?.close(); detourCode = S.code; detour = Relay.host(S.code, (l, d) => { try { receive(l, d); } catch (e) { console.error(e); } }); } try { peer?.destroy(); } catch { /* gone */ } const mine = peer = new Peer(PREFIX + S.code, peerOptions());
    mine.on('open', () => { if (mine !== peer) return; busy = 0; note = ''; render(true); }); mine.on('connection', (l) => { l.on('data', (d) => { try { receive(l, d); } catch (e) { console.error(e); } }); });
    mine.on('error', (e) => { if (mine !== peer) return; if (e.type === 'unavailable-id') { if (++busy > 4 && S.phase === 'lobby' && !list().length) { S.code = newCode(); busy = 0; } setTimeout(() => mine === peer && open(), 1500); } else if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type)) { note = t('nonet'); render(true); setTimeout(() => mine === peer && !mine.open && open(), 3000); } });
  }
  setInterval(() => { if (peer && !peer.destroyed && peer.disconnected) try { peer.reconnect(); } catch { open(); } }, 4000); addEventListener('pagehide', () => { save(); try { peer?.destroy(); } catch { /* gone */ } });
  function receive(l, d) {
    if (!d || typeof d !== 'object') return;
    if (d.t === 'hello') {
      const id = String(d.id || '').slice(0, 40), name = String(d.name || '').trim().slice(0, 12) || '?'; if (!id || ['__proto__', 'constructor', 'prototype'].includes(id)) return;
      if (!S.players[id]) { if (list().length >= MAX) { l.send({ t: 'full' }); return; } const taken = list().map((p) => p.av), av = Object.hasOwn(BUDDIES, d.av) && !taken.includes(d.av) ? d.av : Object.keys(BUDDIES).find((k) => !taken.includes(k)); S.players[id] = { name, av, pts: 0, gain: 0, since: now() }; play('join'); if (S.phase === 'lobby') setTimeout(() => all()); }
      else { S.players[id].name = name; if (S.phase === 'lobby' && Object.hasOwn(BUDDIES, d.av) && !list().some((p) => p.id !== id && p.av === d.av)) S.players[id].av = d.av; }
      l.pid = id; lines[id] = l; seen[id] = now(); delete sent[id]; save(); push(id); render(true); return;
    }
    const id = l.pid; if (!id || !S.players[id] || lines[id] !== l) return; seen[id] = now(); if (S.paused || d.step !== S.step) return;
    if (d.t === 'ans' && S.phase === 'q' && S.answers[id]?.i !== d.i && [0, 1, 2, 3].includes(d.i)) { S.answers[id] = { i: d.i, left: (left() + (S.cut || 0)) / TIME.q * fast }; save(); push(id); render(); }
    if (d.t === 'ok' && d.phase === S.phase) (S.ready ||= {})[id] = 1;
    if (S.phase === 'race' && left() < RACE_MS / fast + 500) { if (d.t === 'prog' && Number.isFinite(d.p)) S.prog[id] = Math.max(S.prog[id] || 0, clamp(d.p, 0, 99.9)); if (d.t === 'done' && Number.isFinite(d.ms) && !(id in S.done)) { S.done[id] = Math.max(1000, d.ms); S.prog[id] = 100; play('lock'); } }
  }
  const view = (id) => { const p = S.players[id], a = S.answers[id], r = S.phase === 'rres' ? raceOrder().findIndex((x) => x.id === id) : -1; return { game: S.game, ed: S.ed, phase: S.phase, step: S.step, variant: S.variant[S.ed], order: S.order, seed: S.seed, paused: !!S.paused, you: { name: p.name, av: p.av, pts: p.pts, gain: S.scored ? p.gain : 0, answer: a ? a.i : null, place: placeOf(id), moved: S.scored && p.was && S.step ? p.was - placeOf(id) : 0, racePlace: r < 0 ? null : r + 1, awards: S.phase === 'final' ? awards().filter((a) => a.ids.includes(id)).map((a) => a.key) : [] }, n: list().length, table: ['lobby', 'travel', 'rres', 'final'].includes(S.phase) ? table().map((x) => [placeOf(x.id), x.name, x.av, x.pts, x.id === id ? 1 : 0]) : [] }; };
  function push(id, force) { const l = lines[id]; if (!l?.open) return; const v = view(id), j = JSON.stringify(v); try { if (force || sent[id] !== j) { sent[id] = j; l.send({ t: 'view', v, left: left() }); } } catch { /* the phone reconnects */ } }
  const all = () => { for (const id in S.players) push(id); };
  const tell = () => { for (const id in S.players) try { if (lines[id]?.open) lines[id].send({ t: 'view', left: left() }); } catch { /* the phone reconnects */ } }; setInterval(tell, 2500);

  // Rules
  function go(phase) { S.phase = phase; S.ready = {}; S.cut = 0; S.ends = now() + (TIME[phase] || 0) / fast; S.paused = 0; if (phase === 'travel' || phase === 'race') { S.answers = {}; S.prog = {}; S.done = {}; S.scored = false; } if (phase === 'race') for (const p of online()) S.prog[p.id] = 0; if (phase === 'q') S.order = shuffle([0, 1, 2, 3]); score(); save(); all(); render(true); sfx(phase); if (phase === 'final') { confetti(); if (mine) showMine(false); } }
  function score() {
    if (S.scored || !['reveal', 'rres'].includes(S.phase)) return; S.scored = true; for (const id in S.players) S.players[id].was = placeOf(id); for (const id in S.players) S.players[id].gain = 0;
    if (S.phase === 'reveal') for (const id in S.answers) if (S.players[id]) S.players[id].gain = quizPoints(S.order[S.answers[id].i] === 0, S.answers[id].left, lastStep()), S.players[id].gain && (S.stats.right[id] = (S.stats.right[id] || 0) + 1, S.stats.quick[id] = Math.min(S.stats.quick[id] ?? 99, (1 - clamp(S.answers[id].left)) * TIME.q / 1000));
    if (S.phase === 'rres') { // Whoever did not finish gets the time they were heading for.
      const o = raceOrder(), ms = (p) => S.done[p.id] ?? RACE_MS / fast * 100 / Math.max(5, S.prog[p.id] || 0), best = Math.min(...o.map(ms)); o.forEach((p, i) => { S.players[p.id].gain = racePoints(i, o.length, 1 - clamp((ms(p) / best - 1) / .6)); }); if (o.length && S.prog[o[0].id] > 0) S.stats.race[stop().skin] = o[0].id; }
    for (const id in S.players) S.players[id].pts += S.players[id].gain;
  }
  // The prizes: [{ key, ids, note }], only for players who are still in the game.
  const awards = () => { const st = S.stats, best = (key, m, dir, note) => { const e = Object.entries(m).filter(([id]) => S.players[id]); if (!e.length) return []; const v = dir * Math.max(...e.map((x) => dir * x[1])); return [{ key, ids: e.filter((x) => x[1] === v).map((x) => x[0]), note: note(v) }]; }; return [...best('quick', st.quick, -1, (v) => num(v) + ' s'), ...best('most', st.right, 1, (v) => v + ' / ' + STOPS[S.ed].filter((s) => !s.race).length), ...STOPS[S.ed].filter((s) => s.race && S.players[st.race[s.skin]]).map((s) => ({ key: s.skin, ids: [st.race[s.skin]], note: '' }))]; };
  function next() {
    if (S.phase === 'travel') go(stop().race ? 'intro' : 'q'); else if (S.phase === 'q') go('reveal'); else if (S.phase === 'intro') go('race'); else if (S.phase === 'race') go('rres');
    else if (S.phase === 'reveal' || S.phase === 'rres') { if (lastStep()) go('final'); else { S.step++; go('travel'); } }
  }
  function start() { if (!online().length) return; S.game = now().toString(36); S.seed = Math.floor(Math.random() * 1e6); S.variant[S.ed] = 1 - S.variant[S.ed]; S.step = 0; S.stats = { quick: {}, right: {}, race: {} }; for (const id in S.players) if (!on(id)) delete S.players[id]; else Object.assign(S.players[id], { pts: 0, gain: 0, was: 0 }); go('travel'); document.documentElement.requestFullscreen?.().catch(() => {}); }
  const lobby = (ed) => { if (ed) S.ed = ed; S.step = 0; go('lobby'); };
  const pause = () => { if (['lobby', 'final'].includes(S.phase) || S.phase === 'race') return; if (S.paused) { S.ends = now() + S.paused; S.paused = 0; } else S.paused = Math.max(1, left()); save(); all(); render(true); };
  let beat = 0; setInterval(() => {
    if (['lobby', 'final'].includes(S.phase) || S.paused) return; const l = left(), o = online();
    if (S.phase === 'q' && !S.cut && o.length && o.every((p) => S.answers[p.id]) && l > CHANGE / fast) { S.cut = l - CHANGE / fast; S.ends = now() + CHANGE / fast; tell(); } if (['reveal', 'rres', 'intro'].includes(S.phase) && o.length && o.every((p) => S.ready?.[p.id])) return next(); if (S.phase === 'race' && o.length && o.every((p) => p.id in S.done) && l > 1500) S.ends = now() + 1500;
    const c = $('.clock'); if (c) { const total = TIME[S.phase] / fast; c.style.setProperty('--p', clamp(l / total)); const n = Math.ceil((S.phase === 'race' ? Math.min(l, RACE_MS / fast) : l) / 1000); if (c.textContent !== String(n)) c.textContent = n; if (S.phase === 'q' && n <= 5 && n !== beat && n > 0) play('tick'); beat = n; }
    if (S.phase === 'race') leaders(); const cd = $('.countdown'); if (cd) { const n = Math.ceil((l - RACE_MS / fast) / 1000); cd.textContent = n > 3 ? '' : n > 0 ? n : n > -1 ? t('go') : ''; } if (l <= 0) next();
  }, 150);

  // Sound: see audio.js. The countdown and the polka come from the big screen, so they are in time for everyone.
  let beats = []; const play = (n) => S.sound && Snd.play(n), sfx = (p) => { beats.forEach(clearTimeout); beats = []; Snd.music(false); play({ travel: 'travel', q: 'ask', reveal: 'lock', intro: 'ask', rres: 'cheer', final: 'final' }[p]); if (p === 'race') beats = [1, 2, 3, 4].map((n) => setTimeout(() => { play(n < 4 ? 'count' : 'go'); if (n === 4) Snd.music(S.sound); }, n * 1000)); };

  // The device with the big screen can play along: the player page runs in a frame on top.
  let mine = null; const showMine = (yes) => { if (yes && !mine) { mine = document.createElement('div'); mine.className = 'mine'; mine.innerHTML = `<button data-do="big"></button><iframe title="Na pot" src="${esc(location.pathname + '?c=' + S.code + (query.get('peer') ? '&peer=' + query.get('peer') : ''))}"></iframe>`; document.body.append(mine); } if (mine) { mine.classList.toggle('away', !yes); $('button', mine).textContent = '◀ ' + t('big'); } };

  // Screens
  const chips = () => `<ol class="scores">${table().map((p) => `<li class="${on(p.id) ? '' : 'off'} ${S.phase === 'q' && S.answers[p.id] ? 'ready' : ''}"><i>${table().some((x) => x.pts) ? placeOf(p.id) : ''}</i>${badge(p)}<span>${esc(p.name)}</span><b>${p.pts}</b>${S.scored && p.gain ? `<em>+${p.gain}</em>` : ''}</li>`).join('')}</ol>`;
  // Before and after the game everything is in sight. During the game one menu button keeps the picture quiet.
  let open_ = false; const tools = () => { const mineB = `<button data-do="mine">${mine ? t('mine') : t('playToo')}</button>`, soundB = `<button data-do="sound" aria-pressed="${S.sound}">${t('sound')} ${S.sound ? '●' : '○'}</button>`; if (['lobby', 'final'].includes(S.phase)) return `<nav class="tools">${langBar()}${mineB}${soundB}</nav>`;
    return `<nav class="tools">${mine ? mineB : ''}<button class="burger" data-do="menu" aria-expanded="${open_}">☰ ${t('menu')}</button><div class="panel" ${open_ ? '' : 'hidden'}>${langBar()}${S.phase === 'race' ? '' : `<button data-do="pause">${S.paused ? t('resume') : t('pause')}</button>`}<button data-do="skip">${t('skip')}</button>${mine ? '' : mineB}${soundB}<button data-do="quit">${t('quit')}</button></div></nav>`; };
  const menu = (yes) => { open_ = yes; const p = $('.panel'); if (p) { p.hidden = !yes; $('.burger').setAttribute('aria-expanded', yes); } };
  const sign = (s) => `<h1 class="sign">${s.name}</h1>`, clock = () => '<div class="clock" aria-hidden="true"></div>';
  const snow = () => (S.ed === 'winter' ? `<div class="snow" aria-hidden="true">${Array.from({ length: 34 }, (_, i) => `<i style="left:${(i * 37) % 100}%;--s:${4 + (i * 7) % 8}px;--d:${9 + (i * 5) % 9}s;--w:-${(i * 3) % 17}s"></i>`).join('')}</div>` : '');
  function render(full) {
    const k = [S.phase, S.step, S.ed, lang, S.paused ? 1 : 0].join(); if (!full && k === drawn) { const s = $('.scores'); if (s) s.outerHTML = chips(); const n = $('.count-in'); if (n) n.textContent = answered(); return; }
    const newScreen = k !== drawn; drawn = k; document.body.dataset.ed = S.ed; document.body.dataset.phase = S.phase; const s = stop(); document.body.dataset.stop = s.id; let h = '';
    if (S.phase === 'lobby') { const url = location.origin + location.pathname + '?c=' + S.code + (query.get('peer') ? '&peer=' + query.get('peer') : ''); const q = qrcode(0, 'M'); q.addData(url); q.make();
      h = `${scene(S.ed === 'winter' ? 'lake' : 'alplake', S.ed, 4)}<main class="lobby"><section class="title"><h1>Na pot</h1><p>${t('tagline')}</p><div class="eds" role="group">${['summer', 'winter'].map((e) => `<button data-ed="${e}" aria-pressed="${e === S.ed}">${e === 'summer' ? '☀️' : '❄️'} ${t(e)}</button>`).join('')}</div>
      <div class="crew"><h2>${list().length ? `${list().length} / ${MAX}` : t('waiting')}</h2><ul>${list().map((p) => `<li class="${on(p.id) ? '' : 'off'}"><button data-kick="${esc(p.id)}" title="${t('kick')}">${badge(p)}<span>${esc(p.name)}</span></button></li>`).join('')}</ul></div>
      <button class="big" data-do="start" ${online().length ? '' : 'disabled'}>${t('start')}</button></section><section class="qr"><h2>${t('scan')}</h2><a href="${esc(url)}" target="_blank" rel="noopener" aria-label="${t('join')}">${q.createSvgTag({ cellSize: 8, margin: 0, scalable: true })}</a><p>${t('orcode')}</p><strong>${S.code}</strong>${location.protocol === 'file:' ? `<p class="error">${t('file')}</p>` : ''}</section></main>`; }
    if (S.phase === 'travel') h = `<main class="travel"><div><p>${t('stop')} ${S.step + 1} / ${STOPS[S.ed].length}</p>${sign(s)}<p>${s.race ? t('race') + ': ' + tx(s.title) : lastStep() ? t('dbl') : ''}</p></div>${mapSvg(S.ed, S.step)}</main>${chips()}`;
    if (S.phase === 'q' || S.phase === 'reveal') { const q = s.qs[S.variant[S.ed]], rv = S.phase === 'reveal'; h = `${scene(s.scene, S.ed, S.step + 1)}<main class="quiz ${rv ? 'open' : ''}">${sign(s)}${clock()}<div class="card"><h2>${tx(q.q)}</h2>${rv ? `<p>${tx(q.w)}</p>` : `<p class="count-in">${answered()}</p>`}</div><div class="answers">${S.order.map((o, i) => `<div class="a${i} ${rv ? (o === 0 ? 'right' : 'wrong') : ''}"><b>${LETTERS[i]}</b><span>${tx(q.a[o])}</span>${rv ? `<i>${list().filter((p) => S.answers[p.id]?.i === i).map((p) => badge(p)).join('')}</i>` : ''}</div>`).join('')}</div></main>${chips()}`; }
    if (S.phase === 'intro') h = `${scene(s.scene, S.ed, S.step + 1)}<main class="intro">${sign(s)}${clock()}<div class="card"><p class="tag">${t('race')}</p><h2>${tx(s.title)}</h2>${tx(HOWTO[s.race]).map((x) => `<p>${x}</p>`).join('')}<p><b>${t('practise')}</b></p></div></main>${chips()}`;
    if (S.phase === 'race') h = `<main class="race"><canvas class="track"></canvas>${sign(s)}${clock()}<ol class="leaders"></ol><div class="trackbar" aria-hidden="true"></div><div class="countdown" aria-hidden="true"></div></main>`;
    if (S.phase === 'rres') h = `${scene(s.scene, S.ed, S.step + 1)}<main class="intro">${sign(s)}<div class="card"><h2>${tx(s.title)}</h2><ol class="result">${raceOrder().map((p) => `<li>${badge(p)}<span>${esc(p.name)}</span><small>${S.done[p.id] ? num(S.done[p.id] / 1000) + ' s' : Math.round((S.prog[p.id] || 0) * s.goal / 100) + ' ' + s.unit}</small><b>+${p.gain}</b></li>`).join('')}</ol></div></main>${chips()}`;
    if (S.phase === 'final') { const T = table(), pod = [T[1], T[0], T[2]], top = T.filter((p) => p.pts === T[0]?.pts), A = awards(), prize = (a) => `<li><em>${AWARDS[a.key][0]}</em><div><small>${tx(AWARDS[a.key][1])}</small><b>${esc(a.ids.map((id) => S.players[id].name).join(' + '))}</b></div>${a.note ? `<i>${a.note}</i>` : ''}</li>`;
      h = `${scene('alps', S.ed, 3)}<main class="final"><h1>${esc(top.map((p) => p.name).join(' + '))} ${t(top.length === 1 ? 'winner' : top.length === 2 ? 'winners2' : 'winners')}</h1><div class="honours"><ul class="prizes">${A.filter((_, i) => i % 2 === 0).map(prize).join('')}</ul><div class="podium">${pod.map((p) => (p ? `<div class="p${Math.min(3, placeOf(p.id))}">${badge(p, 'huge')}<b>${esc(p.name)}</b><span>${p.pts}</span><i>${placeOf(p.id)}</i></div>` : '<div></div>')).join('')}</div><ul class="prizes">${A.filter((_, i) => i % 2).map(prize).join('')}</ul></div>${T.length > 3 ? `<ol class="rest">${T.slice(3).map((p) => `<li><i>${placeOf(p.id)}</i>${badge(p)}<span>${esc(p.name)}</span><b>${p.pts}</b></li>`).join('')}</ol>` : ''}<div class="row"><button class="big" data-do="again">${t('again')}</button><button class="big alt" data-do="other">${t('other')}: ${t(S.ed === 'summer' ? 'winter' : 'summer')}</button></div></main>`; }
    app.innerHTML = h + (S.phase === 'q' || S.phase === 'final' || S.phase === 'race' ? '' : snow()) + tools() + (S.paused ? `<div class="paused">${t('pause')}</div>` : '') + (note ? `<div id="banner">${note}</div>` : '');
    if (S.phase === 'travel') { const a = $('.bus animateTransform'); if (newScreen) a.beginElement(); else $('.bus').setAttribute('transform', `translate(${proj(s.at).join(' ')})`); } if (S.phase === 'race') { raceView($('.track'), { kind: s.race, skin: s.skin, ed: S.ed, players: racers }); leaders(); }
  }
  // The top three and everyone's position, on top of the race.
  function leaders() { const L = $('.leaders'), bar = $('.trackbar'); if (!L) return; const o = raceOrder(), going = o.some((p) => S.prog[p.id] > 0), html = going ? o.slice(0, 3).map((p, i) => `<li><i>${i + 1}</i>${badge(p)}<span>${esc(p.name)}</span></li>`).join('') : ''; if (L.dataset.k !== html) { L.dataset.k = html; L.innerHTML = html; } if (bar.children.length !== o.length) bar.innerHTML = o.map((p) => `<span data-id="${esc(p.id)}">${badge(p)}</span>`).join(''); for (const e of bar.children) e.style.left = (S.prog[e.dataset.id] || 0) + '%'; }
  const answered = () => `${Object.keys(S.answers).length} / ${online().length} ${t('answered')}`;
  const racers = () => { const o = raceOrder().filter((p) => p.id in S.done).map((p) => p.id); return list().map((p) => ({ id: p.id, name: p.name, av: p.av, p: S.prog[p.id] || 0, place: o.indexOf(p.id) + 1 })); };
  // Phones show the others on the track.
  let round = 0; setInterval(() => { if (S.phase !== 'race') return; round++; for (const id in S.players) try { if (lines[id]?.open && round % (lines[id].pace || 1) === 0) lines[id].send({ t: 'pos', all: list().filter((p) => p.id !== id && p.id in S.prog).map((p) => [p.av, Math.round(S.prog[p.id] * 10) / 10, p.name]) }); } catch { /* the phone reconnects */ } }, 350);
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (b?.dataset.do === 'menu') return menu(!open_); if (!e.target.closest('.panel') || b) menu(false); if (!b) return; const d = b.dataset.do;
    if (b.dataset.ed) { S.ed = b.dataset.ed; save(); all(); render(true); } if (b.dataset.kick && confirm(`${S.players[b.dataset.kick]?.name}: ${t('remove')}`)) { const id = b.dataset.kick; try { lines[id]?.send({ t: 'bye' }); } catch { /* gone */ } delete S.players[id]; delete lines[id]; save(); render(true); }
    if (d === 'start') { start(); if (S.phase === 'travel') showMine(!!mine); } if (d === 'mine') { showMine(true); render(true); } if (d === 'big') showMine(false); if (d === 'pause') pause(); if (d === 'skip') next(); if (d === 'quit' && confirm(t('sure'))) lobby(); if (d === 'sound') { S.sound = !S.sound; Snd.on = true; Snd.music(S.sound && S.phase === 'race' && left() < RACE_MS / fast); save(); render(true); } if (d === 'again') lobby(); if (d === 'other') lobby(S.ed === 'summer' ? 'winter' : 'summer');
  });
  addEventListener('keydown', (e) => { if (e.target.closest?.('button,input')) return; if (e.key === ' ') { e.preventDefault(); pause(); } if (e.key === 'ArrowRight' && !['lobby', 'final'].includes(S.phase)) next(); });
  addEventListener('langchange', () => render(true));
  let wasOn = ''; setInterval(() => { const k = online().map((p) => p.id).join(); if (k !== wasOn) { wasOn = k; if (S.phase === 'lobby') render(true); else render(); } }, 1500);
  // After a reload, pick the round up again: a running race restarts, anything else gets its full time back.
  if (!['lobby', 'final'].includes(S.phase)) { if (S.paused) { /* stays paused */ } else if (S.phase === 'race') go('intro'); else S.ends = now() + TIME[S.phase] / fast; }
  try { navigator.wakeLock?.request('screen').catch(() => {}); } catch { /* not supported */ }
  render(true); open(); // The player page on this same device talks to us directly, without the internet in between.
  const link = (got) => { const copy = (d) => JSON.parse(JSON.stringify(d)), l = { open: true, send: (d) => { const c = copy(d); setTimeout(() => l.open && got(c)); } }; return { get open() { return l.open; }, near: true, send: (d) => { const c = copy(d); setTimeout(() => { try { if (l.open) receive(l, c); } catch (e) { console.error(e); } }); }, close: () => { l.open = false; } }; };
  window.game = { get S() { return S; }, next, link };
}
