// The phone: draws whatever the big screen sends and keeps reconnecting until it works.
'use strict';
function phone(code0) {
  document.body.className = 'phone'; const app = $('#app');
  let code = (code0 || store.get('code') || '').toUpperCase(), me = store.get('me') || {}; if (!me.id) { me.id = Math.random().toString(36).slice(2) + Date.now().toString(36); store.set('me', me); }
  let peer = null, line = null, active = false, tries = 0, timer = 0, seen = 0, V = null, key = '', stopGame = null, joined = false, progress = {}, doneMs = {}, raceStart = 0, waits = [], foes = [];
  const send = (m) => { try { if (line?.open) line.send(m); } catch { /* the watchdog reconnects */ } };
  // Inside the big screen's own page (Speel zelf mee) there is a direct line.
  const near = () => { try { return parent !== window && parent.game?.link ? parent.game : null; } catch { return null; } };
  // The detour: starts when the direct line takes too long, see relay.js. Whichever answers first is used.
  let detour = null, detourTimer = 0, detourFirst = false; const hello = () => ({ t: 'hello', id: me.id, name: me.name, av: me.av }), dropDetour = () => { clearTimeout(detourTimer); detour?.close(); detour = null; };
  const openDetour = () => { if (detour || !active || line?.open) return; const mine = detour = Relay.phone(code, hello, (d) => { if (detour !== mine) return; if (line !== mine) { if (line?.open) return keepDirect(); clearTimeout(timer); try { peer?.destroy(); } catch { /* gone */ } peer = null; line = mine; detourFirst = true; } seen = Date.now(); receive(d); }, () => { if (line === mine) { clearTimeout(timer); timer = setTimeout(connect, 500); } }); };
  const keepDirect = () => { clearTimeout(detourTimer); if (!detour) return; dropDetour(); send(hello()); };
  const end = () => { active = false; dropDetour(); if (line?.near) line.close(); clearTimeout(timer); try { peer?.destroy(); } catch { /* gone */ } peer = line = null; };
  function connect() {
    if (!active) return; clearTimeout(timer); if (line?.near) line.close();
    if (near()) { seen = Date.now(); line = near().link((d) => { seen = Date.now(); receive(d); }); send(hello()); return; }
    if (line === detour) dropDetour(); try { peer?.destroy(); } catch { /* gone */ } line = null; tries++; if (!detour) { clearTimeout(detourTimer); detourTimer = setTimeout(openDetour, detourFirst ? 0 : 2500); }
    if (query.has('detour')) { openDetour(); return; } // ?detour: a check that the detour works, without the direct line
    const mine = peer = new Peer(peerOptions()), again = (ms) => { if (mine !== peer || !active) return; clearTimeout(timer); timer = setTimeout(connect, ms); };
    again(9000);
    mine.on('open', () => { if (mine !== peer) return; const l = mine.connect(PREFIX + code, { reliable: true, serialization: 'json' });
      l.on('open', () => { if (mine !== peer) return; line = l; seen = Date.now(); send(hello()); again(7000); });
      l.on('data', (d) => { if (mine !== peer) return; clearTimeout(timer); keepDirect(); seen = Date.now(); receive(d); }); l.on('close', () => again(500)); l.on('error', () => again(1200)); });
    mine.on('error', (e) => { if (mine !== peer) return; if (e.type === 'peer-unavailable' && !joined && tries >= 4) { end(); if (!code0) { code = ''; store.set('code', ''); } form(t('notfound')); return; } again(1800); });
  }
  setInterval(() => { if (!active) return; if (line?.open) send({ t: 'hb' }); const quiet = Date.now() - seen; if (joined && quiet > 9000) { clearTimeout(timer); seen = Date.now(); connect(); } banner(joined && (quiet > 5000 || !line?.open) ? t('lost') : ''); }, 2000);
  const banner = (s) => { let b = $('#banner'); if (!s) return b?.remove(); if (!b) { b = document.createElement('div'); b.id = 'banner'; b.setAttribute('role', 'status'); document.body.append(b); } b.textContent = s; };
  addEventListener('visibilitychange', () => { if (!document.hidden && active && !line?.open) connect(); awake(); });
  let lock = null; const awake = async () => { try { if (active && !document.hidden) lock = await navigator.wakeLock?.request('screen'); } catch { /* not supported */ } };

  function form(error) {
    joined = false; key = ''; const draft = $('#name') ? { name: $('#name').value, code: $('#code')?.value } : {}; if (draft.code && !error) code = draft.code; me.av ||= Object.keys(BUDDIES)[Math.floor(Math.random() * 12)];
    app.innerHTML = `<main class="join">${langBar()}<h1>Na pot</h1><p>${t('tagline')}</p>${error ? `<p class="error" role="alert">${error}</p>` : ''}${(!code0 || error) && !near() ? `<a class="big alt host-here" href="?screen">${t('hostHere')}</a>` : ''}<form>
      ${code0 ? '' : `<label>${t('code')}<input id="code" maxlength="4" autocapitalize="characters" autocomplete="off" spellcheck="false" value="${esc(code)}"></label>`}
      <label>${t('name')}<input id="name" maxlength="12" autocomplete="given-name" value="${esc(draft.name ?? me.name ?? '')}"></label>
      <fieldset><legend>${t('pick')}</legend><div class="buddies">${Object.keys(BUDDIES).map((k) => `<button type="button" data-av="${k}" aria-label="${k}" aria-pressed="${k === me.av}" style="--c:${COLOURS[k]}">${BUDDIES[k]}</button>`).join('')}</div></fieldset>
      <button class="big">${t('join')}</button></form></main>`;
    $$('[data-av]').forEach((b) => b.onclick = () => { me.av = b.dataset.av; $$('[data-av]').forEach((x) => x.setAttribute('aria-pressed', x === b)); });
    $('form').onsubmit = (e) => { e.preventDefault(); me.name = $('#name').value.trim(); if ($('#code')) code = $('#code').value.trim().toUpperCase(); if (!me.name) return $('#name').focus(); if (code.length !== 4) return $('#code')?.focus();
      store.set('me', me); store.set('code', code); active = true; tries = 0; app.innerHTML = `<main class="wait"><div class="spin"></div><h2>${t('joining')}</h2></main>`; awake(); connect(); };
  }
  function receive(d) {
    if (d.t === 'full') { end(); form(t('full')); return; } if (d.t === 'bye') { end(); form(); return; } if (d.t === 'pos') { foes = d.all.map(([av, to, name], i) => { const o = foes[i]?.av === av && foes[i].to <= to ? foes[i] : { p: to, to }; return { av, to, name, p: o.p, hop: to - o.to > 4 ? to - o.to : o.hop }; }); return; } if (d.t !== 'view') return;
    joined = true; if (d.v) { V = d.v; if (V.you.av !== me.av) { me.av = V.you.av; store.set('me', me); } } if (V) { V.left = d.left; V.at = Date.now(); draw(); }
  }
  const head = () => `<header>${badge(V.you)}<div class="who"><b>${esc(V.you.name)}</b><span>${V.you.pts || V.step ? `<b class="at">${V.you.place}</b> ${t('of')} ${V.n} · ` : ''}${V.you.pts} pt</span></div>${V.phase === 'lobby' ? langBar() : `<button class="tongue" data-lang="${LANGS[(LANGS.indexOf(lang) + 1) % LANGS.length]}" aria-label="Taal, language, jezik">🌐 ${{ nl: 'NL', en: 'EN', sl: 'SLO' }[lang]}</button>`}<button class="mute" data-mute aria-label="${t('sound')}">${Snd.on ? '🔊' : '🔇'}</button></header>`;
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-mute]'); if (b) { Snd.on = !Snd.on; b.textContent = Snd.on ? '🔊' : '🔇'; Snd.play('tap'); } });
  const clearGame = () => { stopGame?.(); stopGame = null; waits.forEach(clearTimeout); waits = []; };
  // Everyone tapped Continue: the big screen moves on at once.
  const place = () => `<p class="rank">${t('rank')} <b>${V.you.place}</b> ${t('of')} ${V.n}${V.you.moved > 0 ? ` <em>▲ ${V.you.moved}</em>` : V.you.moved < 0 ? ` <s>▼ ${-V.you.moved}</s>` : ''}</p>`;
  // A long list is cut to the top three and the players around you.
  const short = (a) => { const i = a.findIndex((r) => r[4]); return a.length < 7 ? a : a.filter((_, k) => k < 3 || Math.abs(k - i) < 2); };
  const board = (whole) => `<ol class="board">${(whole ? V.table : short(V.table)).map(([n, name, av, pts, me]) => `<li class="${me ? 'me' : ''}"><i>${n}</i>${badge({ av })}<span>${esc(name)}</span><b>${pts}</b></li>`).join('')}</ol>`;
  setInterval(() => { const e = $('.qtime'); if (!e || V.paused) return; const l = Math.max(0, V.left - (Date.now() - V.at)); e.style.setProperty('--p', clamp(l / TIME.q)); e.firstElementChild.textContent = Math.ceil(l / 1000); }, 200);
  let was = '';
  function draw(force) { const okButton = `<button class="big ok-next">${t('cont')}</button>`;
    const s = STOPS[V.ed]?.[V.step], k = [V.game, V.phase, V.step, V.you.answer, V.you.gain, V.you.place, V.paused, V.phase === 'lobby' ? V.table.map((x) => x[1] + x[2]) : ''].join(); document.body.dataset.ed = V.ed;
    if (!force && k === key) return; if (!force && V.phase !== was) { was = V.phase; if (V.phase === 'reveal') Snd.play(V.you.gain > 0 ? 'good' : 'bad'); if (V.phase === 'lobby') Snd.play('join'); if (V.phase === 'race') foes = []; if (V.phase === 'final') { confetti(); if (V.you.place === 1) Snd.play('cheer'); } } key = k; clearGame(); let h = '';
    if (V.phase === 'lobby') h = `<main class="wait crewed">${scene(V.ed === 'winter' ? 'lake' : 'alplake', V.ed, 4)}${badge(V.you, 'huge')}<h2>${t('inn')}</h2><p>${t('soon')}. ${t('look')}.</p><div class="mates"><p>${t('aboard')}: ${V.n}</p><ul>${V.table.map(([, name, av, , me]) => `<li class="${me ? 'me' : ''}">${badge({ av })}<span>${esc(name)}</span></li>`).join('')}</ul></div></main>`;
    if (V.phase === 'travel') h = `<main class="wait"><p>${t('next')}</p><h2 class="sign">${s.name}</h2><p>${V.step === STOPS[V.ed].length - 1 ? t('dbl') : ''}</p>${V.step ? place() + board() : ''}</main>`;
    if (V.phase === 'q') { const q = s.qs[V.variant]; h = `<main class="ask"><div class="qtime"><b></b><i></i></div><h2>${tx(q.q)}</h2><div class="answers">${V.order.map((o, i) => `<button class="a${i}" data-i="${i}" ${V.you.answer === i ? 'data-mine' : ''}><b>${LETTERS[i]}</b><span>${tx(q.a[o])}</span></button>`).join('')}</div><p class="note" role="status">${V.you.answer !== null ? t('locked') : ''}</p></main>`; }
    if (V.phase === 'reveal') { const q = s.qs[V.variant], ok = V.you.gain > 0; h = `<main class="wait ${ok ? 'ok' : 'no'}"><h2>${ok ? t('good') : V.you.answer === null ? t('late') : t('bad')}</h2>${ok ? `<p class="plus">+${V.you.gain}</p>` : `<p>${t('answer')}<br><strong>${tx(q.a[0])}</strong></p>`}<p>${tx(q.w)}</p>${place()}${okButton}</main>`; }
    if (V.phase === 'intro') h = `<main class="play"><h2>${tx(s.title)}</h2><p>${tx(HOWTO[s.race]).join(' ')}</p><p class="tag">${t('practise')}</p><div id="game"></div>${okButton}</main>`;
    if (V.phase === 'race') h = `<main class="play"><h2 id="count">${tx(s.title)}</h2><div id="game"></div></main>`;
    if (V.phase === 'rres') h = `<main class="wait ok"><h2>${t('race')}: ${V.you.racePlace ?? '-'}</h2><p class="plus">+${V.you.gain}</p>${place()}${board()}${okButton}</main>`;
    if (V.phase === 'final') h = `<main class="wait party">${badge(V.you, 'huge')}<h2>${V.you.place === 1 ? t('youWin') : `${t('rank')} ${V.you.place} ${t('of')} ${V.n}`}</h2><p class="plus">${V.you.pts}</p>${V.you.awards.length ? `<ul class="won">${V.you.awards.map((k) => `<li>${AWARDS[k][0]} ${tx(AWARDS[k][1])}</li>`).join('')}</ul>` : ''}${board(true)}</main>`;
    if (V.paused && V.phase !== 'final') h = `<main class="wait"><h2>${t('pause')}</h2></main>`;
    app.innerHTML = head() + h; if (V.paused) return;
    $$('.answers button').forEach((b) => b.onclick = () => { if (V.you.answer === +b.dataset.i) return; V.you.answer = +b.dataset.i; Snd.play('lock'); send({ t: 'ans', step: V.step, i: V.you.answer }); draw(); });
    const nx = $('.ok-next'); if (nx) nx.onclick = () => { nx.disabled = true; nx.textContent = t('rest'); send({ t: 'ok', step: V.step, phase: V.phase }); };
    if (V.phase === 'intro') mount(s, true); if (V.phase === 'race') race(s);
  }
  const mount = (s, practice) => { stopGame?.(); const id = V.game + '-' + V.step, now = { at: 0 };
    stopGame = playGame($('#game'), { kind: s.race, skin: s.skin, ed: V.ed, av: V.you.av, seed: V.seed + V.step, from: practice ? 0 : progress[id] || 0, practice, unit: s.unit, goal: s.goal, rivals: (ease = true) => { if (ease) foes.forEach((o) => { o.p += (o.to - o.p) * .07; }); return foes; },
      onMove: (p) => { progress[id] = p; if (Date.now() - now.at > (line?.pace || 160)) { now.at = Date.now(); send({ t: 'prog', step: V.step, p }); } },
      onDone: () => { doneMs[id] = Math.round(performance.now() - raceStart); finish(id); } }); };
  const finish = (id) => { send({ t: 'done', step: V.step, ms: doneMs[id] }); const c = $('#count'); if (c) c.textContent = t('finished') + (foes.length ? `: ${1 + foes.filter((o) => o.to >= 100).length} ${t('of')} ${foes.length + 1}` : ''); };
  // left = time until the race closes; the first RACE_COUNT ms are the countdown.
  function race(s) {
    const id = V.game + '-' + V.step, wait = V.left - RACE_MS; raceStart = performance.now() + wait; if (doneMs[id]) return finish(id);
    const c = $('#count'); if (wait > 0) { $('#game').innerHTML = '<div class="count"></div>'; const n = $('.count'); for (let i = 0; i < 4; i++) { const at = wait - i * 1000; if (at > 0 || i === 0) waits.push(setTimeout(() => { if (i) n.textContent = i; else { c.textContent = t('go'); mount(s, false); } }, Math.max(0, at))); } } else mount(s, false);
  }
  addEventListener('langchange', () => { if (joined && V) { if (V.phase === 'race' && !V.paused) { $('#app header').outerHTML = head(); return; } draw(true); } else if (!active) form(); });
  // A game that restarts after a dropped line must be told again that this phone finished.
  setInterval(() => { if (V?.phase === 'race' && doneMs[V.game + '-' + V.step]) send({ t: 'done', step: V.step, ms: doneMs[V.game + '-' + V.step] }); }, 1500);
  form();
}
