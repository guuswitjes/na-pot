// The detour for phones that cannot reach the big screen directly, which is common on mobile networks.
// Messages then travel through a public MQTT server over a normal web socket. The game code encrypts them.
'use strict';
const Relay = (() => {
  const enc = new TextEncoder(), dec = new TextDecoder(), own = query.get('relay');
  const SERVERS = own ? own.split(',') : query.get('peer') ? [] : ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
  const able = !!globalThis.crypto?.subtle,  rnd = () => Math.random().toString(36).slice(2, 12);
  const str = (s) => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
  const packet = (type, head, body = []) => { let n = head.length + body.length; const len = []; do { let b = n % 128; n = Math.floor(n / 128); if (n) b |= 128; len.push(b); } while (n); const out = new Uint8Array(1 + len.length + head.length + body.length); out.set([type, ...len, ...head]); out.set(body, 1 + len.length + head.length); return out; };

  // One connection to one server, listening to one topic. Reconnects by itself until closed.
  function mqtt(url, topic, onUp, onMessage, onDown) {
    let ws, up = false, closed = false, buf = new Uint8Array(0), ping = 0, wait = 1000;
    const open = () => {
      if (closed) return; buf = new Uint8Array(0); try { ws = new WebSocket(url, 'mqtt'); } catch { return; } ws.binaryType = 'arraybuffer';
      ws.onopen = () => ws.send(packet(0x10, [...str('MQTT'), 4, 2, 0, 40, ...str('napot' + rnd())]));
      ws.onmessage = (e) => {
        const add = new Uint8Array(e.data), all = new Uint8Array(buf.length + add.length); all.set(buf); all.set(add, buf.length); buf = all;
        while (buf.length > 1) { let n = 0, k = 1, m = 1, b; do { b = buf[k++]; n += (b & 127) * m; m *= 128; } while (b & 128 && k < buf.length); if (b & 128 || buf.length < k + n) return; const type = buf[0] >> 4, body = buf.slice(k, k + n); buf = buf.slice(k + n);
          if (type === 2) { if (body[1]) { ws.close(); return; } ws.send(packet(0x82, [0, 1, ...str(topic), 0])); } if (type === 9) { up = true; wait = 1000; onUp(); } if (type === 3) { const t = body[0] * 256 + body[1]; onMessage(body.slice(2 + t)); } }
      };
      ws.onclose = () => { const was = up; up = false; if (was) onDown?.(); if (!closed) setTimeout(open, wait = Math.min(15000, wait * 2)); };
    };
    open(); ping = setInterval(() => { if (up) ws.send(packet(0xC0, [])); }, 25000);
    return { get up() { return up; }, publish: (to, bytes) => { if (up && ws.readyState === 1) ws.send(packet(0x30, str(to), bytes)); }, close: () => { closed = true; up = false; clearInterval(ping); try { ws?.close(); } catch { /* gone */ } } };
  }
  const hash = (s) => crypto.subtle.digest('SHA-256', enc.encode(s));
  async function room(code) { const key = await crypto.subtle.importKey('raw', await hash('na-pot key ' + code), 'AES-GCM', false, ['encrypt', 'decrypt']), name = [...new Uint8Array(await hash('na-pot room ' + code))].slice(0, 12).map((b) => b.toString(16).padStart(2, '0')).join(''); return { key, base: 'napot/' + name }; }
  const seal = async (key, d) => { const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(d)))), out = new Uint8Array(12 + c.length); out.set(iv); out.set(c, 12); return out; };
  const unseal = async (key, b) => JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, key, b.slice(12))));
  // Encrypting takes a moment, so jobs queue up to stay in order.
  const queue = () => { let q = Promise.resolve(); return (job) => { q = q.then(job).catch(() => {}); }; };

  // Big screen: got(line, message). A line behaves like a direct connection.
  function host(code, got) {
    if (!able) return { close() {} }; let closed = false; const links = [];
    room(code).then(({ key, base }) => { if (closed) return; const serve = (make) => { const lines = {}, into = queue(); const m = make((b) => into(async () => {
      const { s, d } = await unseal(key, b); if (typeof s !== 'string' || !/^[a-z0-9]{4,12}$/.test(s)) return; const l = lines[s] ||= (() => { const out = queue(); return { relay: true, pace: 2, last: 0, get open() { return m.up && Date.now() - this.last < 15000; }, send: (x) => { const c = JSON.parse(JSON.stringify(x)); out(async () => m.publish(base + '/' + s, await seal(key, c))); } }; })(); l.last = Date.now(); if (Object.keys(lines).length > 200) for (const k in lines) if (!lines[k].open) delete lines[k]; got(l, d); })); links.push(m); };
      for (const url of SERVERS) serve((on) => mqtt(url, base + '/host', () => {}, on)); });
    return { close: () => { closed = true; links.forEach((m) => m.close()); } };
  }
  // Phone: calls on all servers at once and stays with the first one that answers.
  function phone(code, hello, got, down) {
    if (!able) return null; const s = rnd().padEnd(6, '0'), out = queue(); let closed = false, chosen = null, links = [], send = () => {}, again = 0;
    room(code).then(({ key, base }) => { if (closed) return; const to = (m, d) => out(async () => m.publish(base + '/host', await seal(key, { s, d }))); send = (d) => { if (chosen) to(chosen, d); };
      const call = (make) => { const into = queue(), m = make((b) => into(async () => { const d = await unseal(key, b); if (closed || (chosen && chosen !== m)) return; if (!chosen) { chosen = m; links.forEach((x) => x !== m && x.close()); clearInterval(again); to(m, hello()); } got(d); }), () => to(m, hello()), () => { if (chosen === m && !closed) down(); }); links.push(m); };
      for (const url of SERVERS) call((on, up, gone) => mqtt(url, base + '/' + s, up, on, gone));
      again = setInterval(() => links.forEach((m) => m.up && to(m, hello())), 2500); });
    return { relay: true, pace: 350, get open() { return !closed && !!chosen?.up; }, send: (d) => send(JSON.parse(JSON.stringify(d))), close: () => { closed = true; clearInterval(again); links.forEach((m) => m.close()); } };
  }
  return { host, phone };
})();
