// Shared by the big screen and the phones: helpers, language, connection options and scoring.
'use strict';
const $ = (s, w = document) => w.querySelector(s), $$ = (s, w = document) => [...w.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const store = { get(k) { try { return JSON.parse(localStorage.getItem('napot-' + k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem('napot-' + k, JSON.stringify(v)); } catch { /* full or private mode */ } } };
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const num = (n) => n.toFixed(1).replace('.', lang === 'en' ? '.' : ',');
const PREFIX = 'na-pot-slo-', LETTERS = ['A', 'B', 'C', 'D'], MAX = 12;
let lang = store.get('lang') || ({ nl: 'nl', sl: 'sl' }[(navigator.language || '').slice(0, 2)] || 'en');
const tx = (v) => (Array.isArray(v) ? v[LANGS.indexOf(lang)] : v), t = (k) => tx(UI[k]);
const langBar = () => `<div class="langs" role="group" aria-label="Taal, language, jezik">${LANGS.map((l) => `<button data-lang="${l}" aria-pressed="${l === lang}">${{ nl: 'NL', en: 'EN', sl: 'SLO' }[l]}</button>`).join('')}</div>`;
document.addEventListener('click', (e) => { const b = e.target.closest('[data-lang]'); if (!b) return; lang = b.dataset.lang; store.set('lang', lang); document.documentElement.lang = lang; dispatchEvent(new Event('langchange')); });
document.documentElement.lang = lang;
// ?peer=host:port points at another signalling server (used by the tests).
const query = new URLSearchParams(location.search);
const peerOptions = () => { const p = query.get('peer'); if (!p) return { debug: 0 }; const [host, port] = p.split(':'); return { host, port: +port, path: '/', secure: false, debug: 0, config: { iceServers: [] } }; };
const badge = (p, cls = '') => `<span class="badge ${cls}" style="--c:${COLOURS[p.av]}">${BUDDIES[p.av]}</span>`;
// Knowing it matters most: speed adds at most 200 to 800, so a slower reader still keeps up.
const quizPoints = (ok, leftShare, double) => (ok ? Math.round((800 + 200 * clamp(leftShare)) / 10) * 10 * (double ? 2 : 1) : 0);
// Half of the points follow your place, half how close you came to the winner's time.
const racePoints = (place, n, close) => (n < 2 ? 1000 : Math.round((300 + 350 * (1 - place / (n - 1)) + 350 * close) / 10) * 10);
