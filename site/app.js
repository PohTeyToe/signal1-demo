import { cases, planted, runs as raw } from './data.js';
import { tally, letThrough, allHold, pick, outcome, smallCheck } from './core.js';
import { SLOTS, start, toggle, fill, send, message } from './state.js';
const $ = s => document.querySelector(s);
const byId = Object.fromEntries(cases.map(c => [c.id, c]));
const Q = ['policy', 'unsupported', 'missing', 'quality'];
const runs = Object.entries(raw).flatMap(([id, rs]) => rs.map(r => ({ id, verdict: r[2] ? 'hold' : 'send', q: Object.fromEntries(Q.map((k, i) => [k, r[3][i] === '1'])) })));
const pile = letThrough(cases.map(c => c.id), runs, allHold), errors = pile.filter(id => planted[id]);
const doubted = pile.filter(id => tally(runs, id).split);
const still = matchMedia('(prefers-reduced-motion: reduce)');
const words = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'];
$('#intro').textContent = `An AI judge checked ${cases.length} made-up discharge summaries against their charts, ten times each. It always stopped ${cases.length - pile.length}. Of the ${pile.length} left, ${words[errors.length].toLowerCase()} carry a planted error.`;

let s = start(), L, demo = true, token = 0, paused = false;
const el = {};
for (const id of pile) {
  const b = document.createElement('button'); b.className = 'carrier'; b.type = 'button';
  b.innerHTML = `<svg viewBox="0 0 56 104" aria-hidden="true"><rect class="body" x="7" y="14" width="42" height="76" rx="6" fill="#f4fbff" fill-opacity=".9" stroke="#17133f" stroke-width="2"/><path d="M15 27h26v50H15z" fill="#fffdf7" stroke="#b9b6cf"/><path d="M19 62h18M19 68h13" stroke="#b9b6cf" stroke-width="2"/><rect class="cap" x="5" y="2" width="46" height="17" rx="8" stroke="#17133f" stroke-width="2"/><rect class="cap" x="5" y="85" width="46" height="17" rx="8" stroke="#17133f" stroke-width="2"/><path class="felt" d="M3 19h50v5H3zM3 80h50v5H3z"/><text x="28" y="51" text-anchor="middle" font-size="19" fill="#17133f">${id}</text></svg>`;
  b.onclick = () => { if (demo || s.sent) reset(); act(toggle(s, id)); peek(id); };
  b.onpointerenter = b.onfocus = () => peek(id);
  $('#carriers').append(b); el[id] = b;
}
function peek(id) {
  const c = byId[id], f = c.sum.follow[0], t = tally(runs, id);
  $('#peek').textContent = `${id}: ${f.name}, ${f.kind === 'referral' ? 'referral accepted' : f.state === 'booked' ? `${f.date}, booked` : 'not booked yet'}. ${t.n - t.hold} of ${t.n} said send.`;
}
function layout() {
  const W = $('#stage').clientWidth, m = W < 761, H = $('#stage').clientHeight;
  const cw = m ? 40 : 56, ch = m ? 74 : 104, cols = m ? 7 : 11, gx = m ? (W - 52) / 7 : 63, x0 = m ? 46 : 196, y0 = m ? 103 : 226, gy = m ? 78 : 122;
  const pipe = { x: m ? 22 : 104, y: m ? 26 : 56, r: m ? 17 : 34, mouth: m ? 330 : 455 };
  const home = Object.fromEntries(pile.map((id, i) => [id, { x: x0 + (i % cols) * gx + (gx - cw) / 2, y: y0 + Math.floor(i / cols) * gy, a: 0 }]));
  const sx = m ? 14 : W - 480, sg = m ? (W - 28) / 5 : 86, sy = m ? 350 : 356;
  const slot = Array.from({ length: SLOTS }, (_, i) => ({ x: sx + i * sg + (sg - cw) / 2, y: sy, a: 0 }));
  const park = errors.map((_, i) => ({ x: (m ? 62 : 330) + i * (m ? 116 : Math.min(340, (W - 480) / 2.6)) + (m ? 34 : 80), y: pipe.y }));
  return { W, H, m, cw, ch, cols, gx, x0, y0, gy, pipe, home, slot, park, sx, sg, sy };
}
const tf = p => `translate(${p.x}px,${p.y}px) rotate(${p.a}deg)`;
const at = (x, y, a) => ({ x: x - L.cw / 2, y: y - L.ch / 2, a });
function scene() {
  const { W, H, m, pipe: p, cols, gx, x0, y0, gy, sx, sg, sy, cw, ch } = L, rows = Math.ceil(pile.length / cols);
  const d = `M${p.x} ${p.mouth}V${p.y + p.r * 1.6}Q${p.x} ${p.y} ${p.x + p.r * 1.6} ${p.y}H${W + 60}`, w = p.r * 2;
  let o = `<rect x="${m ? 40 : 172}" y="${y0 - (m ? 7 : 16)}" width="${cols * gx + (m ? 8 : 46)}" height="${rows * gy + (m ? 8 : 20)}" rx="${m ? 12 : 22}" fill="#fff" stroke="#17133f" stroke-width="2.5"/>`;
  for (let r = 0; r < rows; r++) o += `<rect x="${x0 - 2}" y="${y0 + r * gy + ch - 7}" width="${cols * gx + 4}" height="${m ? 7 : 11}" rx="4" fill="#9fafff" stroke="#17133f" stroke-width="2"/>`;
  for (const pos of Object.values(L.home)) o += `<ellipse cx="${pos.x + cw / 2}" cy="${pos.y + ch - 9}" rx="${cw / 2.4}" ry="4" fill="#17133f" opacity=".25"/>`;
  o += `<rect x="${sx - (m ? 6 : 14)}" y="${sy - (m ? 8 : 22)}" width="${sg * 5 + (m ? 12 : 28)}" height="${ch + (m ? 14 : 44)}" rx="${m ? 12 : 22}" fill="#414abe" stroke="#17133f" stroke-width="2.5"/>`;
  L.slot.forEach((q, i) => { o += `<rect x="${q.x - 5}" y="${q.y - 4}" width="${cw + 10}" height="${ch + 8}" rx="${m ? 12 : 18}" fill="#2c338f" stroke="#cfd6ff" stroke-width="2" stroke-dasharray="5 5"/><text x="${q.x + cw / 2}" y="${q.y + ch / 2 + 8}" text-anchor="middle" font-size="${m ? 18 : 26}" font-weight="700" fill="#cfd6ff">${i + 1}</text>`; });
  o += `<path d="${d}" fill="none" stroke="#17133f" stroke-width="${w + 5}"/><path d="${d}" fill="none" stroke="#c5ece2" stroke-width="${w}"/><path d="${d}" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="${w * .14}" transform="translate(${-p.r * .5} ${-p.r * .5})"/>`;
  for (const x of (m ? [66, 240] : [250, 640, 1010, 1370])) o += `<rect x="${x}" y="${p.y - p.r - 6}" width="${m ? 7 : 13}" height="${w + 12}" rx="3" fill="#12a47f" stroke="#17133f" stroke-width="2"/>`;
  o += `<rect x="${p.x - p.r - 7}" y="${p.mouth - 12}" width="${w + 14}" height="${m ? 32 : 58}" rx="${m ? 8 : 14}" fill="#ff744e" stroke="#17133f" stroke-width="2.5"/><path d="M${p.x} ${p.mouth + (m ? 10 : 30)}v${m ? -14 : -26}m${m ? -5 : -10} ${m ? 6 : 11}l${m ? 5 : 10} ${m ? -7 : -12} ${m ? 5 : 10} ${m ? 7 : 12}" fill="none" stroke="#17133f" stroke-width="${m ? 3 : 5}" stroke-linecap="round" stroke-linejoin="round"/>`;
  $('#scene').setAttribute('viewBox', `0 0 ${W} ${H}`); $('#scene').innerHTML = o;
}
function place(id) { // where a carrier rests for the current state
  const i = s.slots.indexOf(id); if (i >= 0) return L.slot[i];
  if (!s.sent) return L.home[id];
  const o = outcome(s.slots, pile, planted).out, k = o.indexOf(id);
  return k >= 0 ? at(L.park[errors.length - 1 - k].x, L.park[0].y, 90) : at(L.W + 90, L.pipe.y, 90);
}
const live = new Map();
function move(id, frames, opt) {
  const a = el[id].animate(frames, { fill: 'backwards', easing: 'cubic-bezier(.3,.7,.2,1)', ...opt }); live.set(id, a); if (paused) a.pause();
  return a.finished.then(() => {}, () => {});
}
function here(id) { return getComputedStyle(el[id]).transform; }
function draw(animate = true) { // move everything to its place for the state
  const jobs = []; animate &&= !still.matches; const out = outcome(s.slots, pile, planted).out;
  const leaving = pile.filter(id => !s.slots.includes(id)).sort((a, b) => out.includes(a) - out.includes(b));
  for (const id of pile) {
    const from = here(id), to = place(id), b = el[id], inSlot = s.slots.includes(id); live.get(id)?.cancel();
    b.style.transform = tf(to); b.style.width = L.cw + 'px'; b.style.height = L.ch + 'px';
    b.className = 'carrier' + (doubted.includes(id) ? ' split' : '') + (s.sent && inSlot ? (planted[id] ? ' err' : ' ok') : '');
    b.setAttribute('aria-pressed', inSlot); b.setAttribute('aria-label', `Patient ${id}, ${byId[id].reason}${inSlot ? ', in a review slot' : ''}${s.sent && !inSlot ? (planted[id] ? ', went out with a planted error' : ', went out, no error') : ''}`);
    b.tabIndex = s.sent && !inSlot && !planted[id] ? -1 : 0;
    if (s.sent && !inSlot && !animate && planted[id]) b.classList.add('err');
    if (!animate || from === 'none') continue;
    if (s.sent && !inSlot) {
      const p = L.pipe, up = at(p.x, p.mouth - 20, 0), n = leaving.indexOf(id);
      jobs.push(move(id, [{ transform: from }, { transform: tf(up), offset: .3 }, { transform: tf(at(p.x, p.y + p.r * 1.8, 0)), offset: .58 }, { transform: tf(at(p.x + p.r * 1.8, p.y, 90)), offset: .68 }, { transform: tf(to) }], { duration: 1500, delay: n * 110, easing: 'ease-in-out' }).then(() => { if (planted[id] && s.sent && !s.slots.includes(id)) b.classList.add('err'); }));
    } else jobs.push(move(id, [{ transform: from }, { transform: tf(to) }], { duration: 480, delay: inSlot && s.by !== 'hand' ? s.slots.indexOf(id) * 110 : 0 }));
  }
  return Promise.all(jobs);
}
function tags(show) {
  $('#tags').innerHTML = ''; if (!show) return;
  outcome(s.slots, pile, planted).out.forEach((id, k) => {
    const w = L.m ? 108 : 216, f = smallCheck(byId[id])[0], d = document.createElement('div'), n = L.park[errors.length - 1 - k].x; d.className = 'tag';
    d.innerHTML = `${f ? `${f.what}: “${f.says.startsWith('booked') ? 'booked' : 'accepted'}”<b>${/cancel/.test(f.record) ? 'It was cancelled' : /referral/.test(f.record) ? 'Never received' : 'Nothing booked'}</b>` : `${planted[id].says}<b>${planted[id].truth}</b>`}`;
    d.style.left = Math.max(4, Math.min(L.W - w - 4, n - w / 2)) + 'px'; d.style.top = L.pipe.y + L.pipe.r + 9 + 'px'; $('#tags').append(d);
    if (!still.matches) { const a = d.animate([{ transform: 'rotate(-7deg)', opacity: 0 }, { transform: 'rotate(4deg)', opacity: 1, offset: .5 }, { transform: 'none' }], { duration: 600, delay: k * 120, fill: 'backwards' }); if (paused) a.pause(); }
  });
}
function controls(done = true) {
  const o = outcome(s.slots, pile, planted), b = $('#send');
  b.textContent = s.sent ? 'Try again' : 'Send the rest'; b.disabled = !s.sent && s.slots.length < SLOTS;
  document.querySelectorAll('#ways button').forEach(x => x.setAttribute('aria-pressed', x.dataset.way === s.by));
  if (!done) return;
  const why = !s.sent ? '' : s.by === 'disagree' ? ` The ten runs split on ${words[doubted.length].toLowerCase()}. ${doubted.some(id => planted[id]) ? 'Some' : 'None'} had a planted error.` : s.by === 'check' ? ' It reads the booking and referral lists. The judge was not shown those.' : '';
  $('#say').textContent = message(s, o.out.length, errors.length) + why;
}
async function act(next) {
  const was = s.sent; s = next; const t = ++token; tags(false); controls(!s.sent || was);
  if (s.sent) $('#say').textContent = 'Sending the rest.';
  await draw(); if (t !== token) return false;
  if (s.sent) { tags(true); controls(); }
  return true;
}
function reset() { demo = false; setPaused(false); s = start(); }
function setPaused(v) { paused = v; $('#pause').textContent = v ? 'Play' : 'Pause'; $('#pause').setAttribute('aria-pressed', v); document.getAnimations().forEach(a => v ? a.pause() : a.playState === 'paused' && a.play()); }
$('#pause').onclick = () => setPaused(!paused);
$('#send').onclick = () => { demo = false; act(s.sent ? start() : send(s)); };
document.querySelectorAll('#ways button').forEach(b => b.onclick = () => { reset(); act(fill(pick(b.dataset.way, pile, { runs, byId }), b.dataset.way)); });
addEventListener('resize', () => { if ($('#stage').clientWidth === L.W) return; L = layout(); scene(); draw(false); tags(s.sent); });

L = layout(); scene(); draw(false); peek(errors[0]); controls();
(async () => { // opening: spend the five on the judge's own doubts, then send the rest
  const picks = fill(pick('disagree', pile, { runs, byId }), 'disagree');
  if (still.matches) return act(send(picks));
  const beat = ms => { const a = $('#stage').animate([{ opacity: 1 }, { opacity: 1 }], ms); if (paused) a.pause(); return a.finished; };
  await beat(500); if (!demo) return; if (!await act(picks)) return; await beat(700); if (demo) act(send(picks));
})();
window.__s1 = { get state() { return s; }, pile, errors, doubted };
