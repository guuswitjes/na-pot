// Plays on the live address through the real public message servers. Runs on GitHub, see .github/workflows/detour.yml.
const { chromium } = require('playwright'), U = 'https://guuswitjes.github.io/na-pot/';
const say = (ok, s) => { console.log(`::${ok ? 'notice' : 'error'}::${s}`); if (!ok) process.exitCode = 1; };
const phone = { viewport: { width: 375, height: 667 }, screen: { width: 375, height: 667 }, isMobile: true, hasTouch: true, locale: 'nl-NL' };
(async () => {
  const b = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] });
  const host = async (q) => { const p = await (await b.newContext({ viewport: { width: 1366, height: 768 } })).newPage(); await p.goto(U + q); await p.waitForTimeout(4000); return [p, await p.evaluate(() => game.S.code)]; };
  const join = async (code, q, name, blocked) => { const c = await b.newContext(phone);
    if (blocked) await c.addInitScript(() => { const O = RTCPeerConnection; window.RTCPeerConnection = class extends O { constructor() { super({ iceServers: [], iceTransportPolicy: 'relay' }); } }; });
    const p = await c.newPage(); await p.goto(U + '?c=' + code + q); await p.fill('#name', name); const t = Date.now(); await p.tap('form .big'); const ok = await p.waitForSelector('header', { timeout: 25000 }).then(() => true, () => false); return { p, ok, s: ((Date.now() - t) / 1000).toFixed(1) }; };
  // Each server on its own, with the detour only.
  await Promise.all(['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'].map(async (w) => { const q = 'relay=' + encodeURIComponent(w), [, code] = await host('?' + q), r = await join(code, '&detour&' + q, 'Solo'); say(r.ok, `${new URL(w).hostname}: ${r.ok ? 'joined in ' + r.s + ' s' : 'NOT joined'}`); }));
  // Twelve phones, seven of them cannot connect directly.
  const [h, code] = await host(''), all = await Promise.all(Array.from({ length: 12 }, (_, i) => join(code, '', 'Player' + i, i >= 5))), times = (l) => l.map((r) => r.ok ? r.s : 'NO').join(' ');
  say(all.every((r) => r.ok), `12 phones: direct ${times(all.slice(0, 5))} | blocked ${times(all.slice(5))} (seconds)`);
  await h.click('[data-do=start]'); const got = await Promise.all(all.map((r) => r.p.waitForSelector('.answers button', { timeout: 15000 }).then(() => r.p.tap('.answers button >> nth=1')).then(() => 1, () => 0)));
  await h.waitForTimeout(2000); const n = await h.evaluate(() => Object.keys(game.S.answers).length); say(n === 12, `answers received: ${n} of 12 (questions shown ${got.reduce((a, c) => a + c)})`);
  await h.waitForFunction(() => game.S.phase === 'reveal', null, { timeout: 30000 }); for (let i = 0; i < 9 && await h.evaluate(() => game.S.phase !== 'race'); i++) { await h.evaluate(() => game.next()); await h.waitForTimeout(500); }
  await h.waitForTimeout(13000); const pr = await h.evaluate(() => Object.values(game.S.prog).map(Math.round)), lost = (await Promise.all(all.map((r) => r.p.locator('#banner').count()))).reduce((a, c) => a + c);
  say(pr.length === 12 && pr.every((x) => x > 0), `race progress: ${pr.join(' ')} | connection lost: ${lost}`);
  await b.close();
})().catch((e) => { say(false, e.message.split('\n')[0]); process.exit(1); });
