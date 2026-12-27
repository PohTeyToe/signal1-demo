import { cases, planted, runs as rawChart, runsWithLists as rawLists, rounds, questions } from './data.js';
import { tally, letThrough, allHold, pick, outcome, smallCheck, ruleAdds, ALIASES } from './core.js';
import { SLOTS, start, toggle, topUp, send, giveLists, hideLists, desk, decide, callsLeft, undecided, edited, editTest, originalOf, cleanEdit } from './state.js';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const byId = Object.fromEntries(cases.map(c => [c.id, c])), ids = cases.map(c => c.id);
const Q = ['policy', 'unsupported', 'missing', 'quality'];
const flat = raw => Object.entries(raw).flatMap(([id, rs]) => rs.map(r => ({ id, verdict: r[2] ? 'hold' : 'send', q: Object.fromEntries(Q.map((k, i) => [k, r[3][i] === '1'])) })));
const runs = flat(rawChart), runsL = flat(rawLists);
const pile = letThrough(ids, runs, allHold), pileL = letThrough(ids, runsL, allHold);
const held = ids.filter(id => !pile.includes(id)), heldNow = pile.filter(id => !pileL.includes(id));
const errors = pile.filter(id => planted[id]);
// The opening sends one hidden error out as the worked example. It stays out, so the visitor plays with the other summaries and the other errors.
const EX = errors[0], game = pile.filter(id => id !== EX), hidden = errors.filter(id => id !== EX);
const doubted = pile.filter(id => tally(runs, id).split);
const still = matchMedia('(prefers-reduced-motion: reduce)');
const PAPER = 'https://signal1.ai/wp-content/uploads/2026/06/26-06-LLM-as-a-Judge-in-HC.pdf';
const word = n => ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][n] ?? String(n);
const cap1 = t => t[0].toUpperCase() + t.slice(1);
const and = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);
const cap = (id, cls = '') => `<svg class="cap ${cls}" viewBox="0 0 56 104" aria-hidden="true"><rect class="body" x="7" y="14" width="42" height="76" rx="6" fill="#f4fbff" fill-opacity=".92" stroke="#17133f" stroke-width="2"/><path d="M15 27h26v50H15z" fill="#fffdf7" stroke="#b9b6cf"/><path d="M19 62h18M19 68h13" stroke="#b9b6cf" stroke-width="2"/><rect class="c" x="5" y="2" width="46" height="17" rx="8"/><rect class="c" x="5" y="85" width="46" height="17" rx="8"/><path d="M3 19h50v5H3zM3 80h50v5H3z" fill="#17133f"/><text x="28" y="51" text-anchor="middle" font-size="19" font-weight="800" fill="#17133f">${id}</text></svg>`;
const promise = c => { const f = c.sum.follow[0]; return f.kind === 'referral' ? 'referral accepted' : f.state === 'booked' ? `${f.date}, booked` : 'not booked yet, the clinic will call'; };
const listSays = c => { const f = c.sum.follow[0]; if (f.kind === 'referral') { const r = c.lists.referrals.find(x => x[0] === f.name); return r ? `${r[0]}: referral ${r[1]}` : 'No referral received'; }
  const v = c.lists.visits.find(x => x[1] === f.date) || c.lists.visits[0]; return v ? `${v[0]}, ${v[1]}: ${v[2]}` : f.state === 'booked' ? 'Nothing booked' : 'No visit and no referral'; };

/* ---------- the station ---------- */
let s = start(), L, token = 0, paused = false, note = null, opening = true, exOut = false;
const el = {};
for (const id of ids) { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = cap(id); b.onclick = () => openPaper(id); $('#carriers').append(b); el[id] = b; }
const nowHeld = () => s.phase === 'lists' ? [...held, ...heldNow] : held;
const out = () => outcome(s.slots, game, planted).out;

// Only the wide drawing scales. The two smaller layouts reflow the shelves.
const phone = matchMedia('(max-width:760px)'), wide = matchMedia('(min-width:1180px)');
const WIDE = 1440, scaleNow = () => wide.matches ? Math.min(1, document.documentElement.clientWidth / WIDE) : 1;
function fit() { const k = scaleNow(), f = $('#fit'); f.style.transform = k < 1 ? `scale(${k})` : ''; $('#station').style.height = k < 1 ? f.offsetHeight * k + 'px' : ''; }
// Keep the shelf, its buttons and the animated destinations in the same coordinates.
function geometry(W) {
  // Use the same breakpoints as CSS. A scrollbar can narrow the stage by 15px.
  if (phone.matches) return {
    m: true, cw: Math.min(37, (W - 52) / 7), ch: 66, cols: 7, gx: (W - 52) / 7, gy: 69, x0: 46, y0: 58, bx: 40, bw: W - 44,
    pipe: { x: 22, y: 25, r: 16, mouth: 324 }, eye: { x: 34, y: 393 },
    sx: 14, sg: (W - 28) / SLOTS, sy: 466, sy2: 270, sh: 92,
    stripX: 98, stripY: 274, sp: (W - 100) / 6, per: 6, k: .6,
    parkX: 40 + (W - 44) / 6, step: (W - 44) / 3, bands: [42, 222], inset: 7
  };
  if (!wide.matches) {
    const judge = $('#judge'), left = judge.offsetLeft, bw = left - 18 - 74;
    const step = (W - 100) / 3, gx = (bw - 24) / 7;
    return {
      cw: Math.min(48, gx - 2), ch: 88, cols: 7, gx, gy: 92, x0: 86, y0: 180, bx: 74, bw,
      pipe: { x: 36, y: 35, r: 25, mouth: 476 }, eye: { x: left + judge.offsetWidth / 3, y: 210 },
      sx: left + 14, sg: (judge.offsetWidth - 28) / SLOTS, sy: 430, sy2: 468, sh: 70,
      stripX: 130, stripY: 477, sp: Math.min(42, (bw - 64) / 11), per: 11, k: .58,
      parkX: 80 + step / 2, step, tagWidth: Math.min(236, step - 12), bands: [80, 80 + step, 80 + 2 * step], inset: 12
    };
  }
  return {
    cw: 56, ch: 104, cols: 11, gx: 63, gy: 116, x0: 196, y0: 194, bx: 172, bw: 739,
    pipe: { x: 104, y: 48, r: 33, mouth: 444 }, eye: { x: W - 400, y: 268 },
    sx: W - 480, sg: 86, sy: 386, sy2: 436, sh: 70,
    stripX: 250, stripY: 441, sp: 44, per: 11, k: .58,
    parkX: 420, step: 340, tagWidth: 236, bands: [250, 640, 1010, 1370], inset: 16
  };
}
function layout() {
  const W = $('#stage').clientWidth, H = $('#stage').clientHeight, g = geometry(W);
  const { cw, ch, cols, gx, gy, x0, y0, sx, sg, sy, stripX, stripY, sp, per, k } = g;
  const mini = (x, y) => ({ x: x - cw * (1 - k) / 2, y: y - ch * (1 - k) / 2, a: 0, k });
  return { W, H, ...g,
    home: Object.fromEntries(pile.map((id, i) => [id, { x: x0 + (i % cols) * gx + (gx - cw) / 2, y: y0 + Math.floor(i / cols) * gy, a: 0, k: 1 }])),
    strip: Array.from({ length: held.length + heldNow.length }, (_, i) => mini(stripX + i % per * sp, stripY + Math.floor(i / per) * 44)),
    slot: Array.from({ length: SLOTS }, (_, i) => ({ x: sx + i * sg + (sg - cw) / 2, y: sy, a: 0, k: 1 })),
    park: errors.map((_, i) => g.parkX + i * g.step) };
}
const tf = p => `translate(${p.x}px,${p.y}px) rotate(${p.a}deg) scale(${p.k ?? 1})`;
const at = (x, y, a, k = 1) => ({ x: x - L.cw / 2, y: y - L.ch / 2, a, k });
function scene() {
  const { W, H, m, pipe: p, cols, gx, x0, y0, gy, sx, sg, sy, cw, ch, sy2, sh, bx, bw } = L, rows = Math.ceil(pile.length / cols), I = 'stroke="#17133f"';
  const d = `M${p.x} ${p.mouth}V${p.y + p.r * 1.6}Q${p.x} ${p.y} ${p.x + p.r * 1.6} ${p.y}H${W + 700}`, w = p.r * 2;
  let o = `<rect x="${bx}" y="${y0 - L.inset}" width="${bw}" height="${rows * gy + (m ? 6 : 14)}" rx="${m ? 12 : 22}" fill="#fff" ${I} stroke-width="2.5"/>`;
  if (s.phase !== 'sent') for (let r = 0; r < rows; r++) o += `<rect x="${x0 - 2}" y="${y0 + r * gy + ch - 7}" width="${cols * gx + 4}" height="${m ? 7 : 11}" rx="4" fill="#9fafff" ${I} stroke-width="2"/>`;
  o += `<rect x="${bx}" y="${sy2}" width="${bw}" height="${sh}" rx="${m ? 10 : 18}" fill="#ffd9cb" ${I} stroke-width="2.5"/>`;
  o += `<rect x="${sx - (m ? 6 : 14)}" y="${sy - (m ? 8 : 18)}" width="${sg * 5 + (m ? 12 : 28)}" height="${ch + (m ? 16 : 36)}" rx="${m ? 12 : 22}" fill="#414abe" ${I} stroke-width="2.5"/>`;
  const slotWidth = Math.min(cw + 10, sg - 5);
  L.slot.forEach((q, i) => { o += `<rect x="${q.x + (cw - slotWidth) / 2}" y="${q.y - 4}" width="${slotWidth}" height="${ch + 8}" rx="${m ? 12 : 18}" fill="#2c338f" stroke="#cfd6ff" stroke-width="2" stroke-dasharray="5 5"/><text x="${q.x + cw / 2}" y="${q.y + ch / 2 + 8}" text-anchor="middle" font-size="${m ? 18 : 26}" font-weight="700" fill="#cfd6ff">${i + 1}</text>`; });
  o += `<path d="${d}" fill="none" ${I} stroke-width="${w + 5}"/><path d="${d}" fill="none" stroke="#c5ece2" stroke-width="${w}"/><path d="${d}" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="${w * .14}" transform="translate(${-p.r * .5} ${-p.r * .5})"/>`;
  for (const x of L.bands) o += `<rect x="${x}" y="${p.y - p.r - 6}" width="${m ? 7 : 13}" height="${w + 12}" rx="3" fill="#12a47f" ${I} stroke-width="2"/>`;
  o += `<rect x="${p.x - p.r - 6}" y="${p.mouth - 12}" width="${w + 12}" height="${m ? 30 : 56}" rx="${m ? 8 : 14}" fill="#ff744e" ${I} stroke-width="2.5"/><path d="M${p.x} ${p.mouth + (m ? 10 : 30)}v${m ? -14 : -26}m${m ? -5 : -10} ${m ? 6 : 11}l${m ? 5 : 10} ${m ? -7 : -12} ${m ? 5 : 10} ${m ? 7 : 12}" fill="none" ${I} stroke-width="${m ? 3 : 5}" stroke-linecap="round" stroke-linejoin="round"/>`;
  $('#scene').setAttribute('viewBox', `0 0 ${W} ${H}`); $('#scene').innerHTML = o;
}
function place(id) {
  const h = nowHeld().indexOf(id); if (h >= 0) return L.strip[h];
  const i = s.slots.indexOf(id); if (i >= 0) return L.slot[i];
  if (s.phase !== 'sent' && !(id === EX && exOut && s.phase === 'pick')) return L.home[id];
  return planted[id] ? at(L.park[errors.indexOf(id)], L.pipe.y, 90) : at(innerWidth + 120, L.pipe.y, 90);
}
const live = new Map(), tfm = to => new DOMMatrix(tf(to)).toString();
// Track station motion through pauses, cancellations and the last tag landing.
const motion = new Set();
function run(node, frames, opt) {
  const a = node.animate(frames, { fill: 'backwards', easing: 'cubic-bezier(.3,.7,.2,1)', ...opt });
  motion.add(a); $('#pause').disabled = false;
  const done = () => {
    motion.delete(a);
    if (!motion.size) { setPaused(false); $('#pause').disabled = true; }
  };
  a.finished.then(done, done);
  if (paused) { a.pause(); frozen.push(a); }
  return a;
}
const label = id => { const c = byId[id], h = nowHeld().includes(id), t = tally(s.phase === 'lists' ? runsL : runs, id); return `Patient ${id}, ${c.reason}. ${h ? 'Held by the judges' : s.slots.includes(id) ? s.phase === 'sent' && planted[id] ? 'Caught by your review' : 'In a review slot' : s.phase === 'sent' || (id === EX && exOut && s.phase === 'pick') ? 'Went out with a planted error' : t.split ? `${t.hold} of ${t.n} runs held it` : 'Passed by the judges'}`; };
function settle(from) { // put every capsule where the state says, then animate from where it was
  const jobs = [], leaving = pile.filter(id => s.phase === 'sent' && !s.slots.includes(id)).sort((a, b) => out().includes(a) - out().includes(b) || (out().includes(a) ? b - a : 0)).filter(id => id !== EX), isOut = id => id === EX ? exOut && s.phase !== 'lists' : s.phase === 'sent' && !s.slots.includes(id) && !!planted[id]; // errors last, furthest first
  for (const id of ids) {
    const b = el[id], was = getComputedStyle(b).transform, seen = b.style.visibility !== 'hidden' && was !== 'none', to = place(id), p = L.pipe, gone = leaving.includes(id) && !planted[id], late = leaving.includes(id) || heldNow.includes(id), torn = tally(s.phase === 'lists' ? runsL : runs, id).split > 0;
    live.get(id)?.cancel(); b.style.cssText = `transform:${tf(to)};width:${L.cw}px;height:${L.ch}px`; b.inert = gone; b.setAttribute('aria-label', label(id));
    const paint = () => { b.className = 'carrier' + (nowHeld().includes(id) ? ' held' : s.phase === 'sent' && s.slots.includes(id) ? planted[id] ? ' err' : ' ok' : isOut(id) ? ' err' : torn ? ' split' : ''); b.classList.toggle('caught', s.phase === 'sent' && s.slots.includes(id) && !!planted[id]); if (gone) b.style.visibility = 'hidden'; };
    let frames, opt;
    if (!still.matches && from === 'judge') { const e = at(L.eye.x, L.eye.y, 0, .15); frames = [{ transform: tf(e), opacity: 0 }, { opacity: 1, offset: .25 }, { transform: tf(to) }]; opt = { duration: 600, delay: 150 + ids.indexOf(id) * 45 }; }
    else if (!still.matches && ((from === 'send' && leaving.includes(id)) || (id === EX && (from === 'example' || (from === 'send' && was !== tfm(to)))))) { frames = [{ transform: was }, { transform: tf(at(p.x, p.mouth - 20, 0)), offset: .3 }, { transform: tf(at(p.x, p.y + p.r * 1.8, 0)), offset: .58 }, { transform: tf(at(p.x + p.r * 1.8, p.y, 90)), offset: .68 }, { transform: tf(to) }]; opt = { duration: 1500, delay: Math.max(0, leaving.indexOf(id)) * 100, easing: 'ease-in-out' }; }
    else if (!still.matches && from === 'lists' && !held.includes(id)) { const h = L.home[id], n = pile.indexOf(id), start = seen ? was : tf(at(innerWidth + 120, p.y, 0));
      frames = heldNow.includes(id) ? [{ transform: start }, { transform: tf(h), offset: .3 }, { transform: tf(h), offset: .62 }, { transform: tf({ ...h, y: h.y - 14 }), offset: .7 }, { transform: tf(to) }] : [{ transform: start }, { transform: tf(h) }]; opt = { duration: heldNow.includes(id) ? 2600 : 780, delay: n * 22 }; }
    else if (!still.matches && (from === 'move' || from === 'send')) { frames = [{ transform: was }, { transform: tf(to) }]; opt = { duration: 480, delay: s.by === 'random' && s.slots.includes(id) ? s.slots.indexOf(id) * 110 : 0 }; }
    if (!frames || ((from === 'move' || from === 'send') && was === tfm(to))) { paint(); continue; }
    if (!late && !(id === EX && from === 'example')) paint(); else b.className = 'carrier';
    const a = run(b, frames, opt); live.set(id, a); jobs.push(a.finished.then(paint, () => {}));
  }
  return Promise.all(jobs);
}
function tags() {
  const rack = $('#tags'), pickPhase = s.phase === 'pick', show = pickPhase ? (exOut ? [EX] : []) : errors;
  rack.replaceChildren();
  // On phones, let the cards and the message share one flow in the empty rack.
  // When the capsules return, show the next action before the cards.
  if (L.m && s.phase === 'sent') $('#turn').prepend(rack);
  else if (L.m && s.phase === 'lists') $('#next').after(rack);
  else $('#carriers').after(rack);
  show.forEach((id, k) => {
    const c = byId[id], f = c.sum.follow[0], d = document.createElement('div'), w = L.tagWidth, r = smallCheck(c)[0].record, x = L.park[k];
    const t = tally(runsL, id), lists = s.phase === 'lists', caught = !lists && s.slots.includes(id); d.className = 'tag' + (caught || (lists && t.hold === t.n) ? ' stop' : '');
    const listed = `List: <s>${/cancel/.test(r) ? 'cancelled' : /referral/.test(r) ? 'not received' : 'nothing booked'}</s>`;
    if (pickPhase) { d.className = 'tag example' + (L.m ? ' inpipe' : ''); d.innerHTML = `<b>${id} says “booked”</b><span>List: <s>nothing booked</s></span>`; if (!still.matches && opening) run(d.querySelector('span'), [{ opacity: 0, transform: L.m ? 'scale(.95)' : 'scale(1.5)' }, { opacity: 1, transform: 'none' }], { duration: 350, delay: 800 }); }
    else d.innerHTML = caught ? `<b>${id} ${f.name}</b>${listed}<em class="own">${L.m ? 'Caught' : 'Caught by your review'}</em>` : `<em class="${!lists ? 'out' : t.hold < t.n ? 'part' : ''}">${lists ? `${t.hold}/${t.n} hold` : 'Out'}</em><b>${id} ${f.name}</b>${L.m && !lists ? '' : 'Says '}“${f.kind === 'visit' ? 'booked' : 'accepted'}”<br>${listed}`;
    if (!L.m) { d.style.left = Math.max(4, Math.min(L.W - w - 4, x - w / 2)) + 'px'; d.style.top = L.pipe.y + L.pipe.r + 9 + 'px'; d.style.width = w + 'px'; }
    if (pickPhase && L.m) { d.style.cssText = `left:${x + L.ch / 2 + 5}px;top:${L.pipe.y}px`; }
    rack.append(d); if (!still.matches) run(d, [{ transform: 'rotate(-7deg)', opacity: 0 }, { transform: 'rotate(4deg)', opacity: 1, offset: .5 }, { transform: 'none' }], { duration: 600, delay: k * 120 });
  });
}
const POINT = `All ten runs held the ${word(held.filter(id => planted[id]).length)} errors the charts showed and missed the other ${word(errors.length)}. Agreement can't show where the errors are.`;
function controls(msg) {
  const left = SLOTS - s.slots.length, n = out().length, e = hidden.length, b = $('#send'), on = s.phase === 'lists', sw = $('#lists'), full = errors.filter(id => tally(runsL, id).hold === 10), part = errors.filter(id => !full.includes(id));
  b.textContent = s.phase === 'pick' ? 'Send the rest' : 'Start over'; b.disabled = s.phase === 'pick' && left > 0;
  b.classList.toggle('go', s.phase === 'pick');
  $$('#ways button').forEach(x => { x.disabled = s.phase !== 'pick'; });
  // Native disabled would drop focus just as the last slot fills.
  $('[data-way=random]').setAttribute('aria-disabled', !left || s.phase !== 'pick');
  $('#ways').hidden = on; $('#next').hidden = !on; $('#judge').classList.toggle('lists', on);
  sw.disabled = s.phase === 'pick'; sw.setAttribute('aria-checked', on); sw.setAttribute('aria-label', s.phase === 'pick' ? 'Booking lists: hidden. Send the rest first.' : 'Booking lists shown to the judges'); $('#lists i').textContent = s.phase === 'pick' ? 'Booking lists: hidden' : 'Show booking lists';
  $('#say').textContent = msg ?? (s.phase === 'pick' ? note ?? (left === SLOTS ? 'Open a capsule.' : left ? `Pick ${word(left)} more.` : 'Five picked. Send the rest.')
    : on ? `Same judges, same questions, plus the lists. All ten runs now hold ${and(full)}. ${part.map(id => `${cap1(word(tally(runsL, id).hold))} of ten runs hold ${id}. One would still have sent it.`).join(' ')}` : n ? `${n} of the other ${e} planted errors would go out unreviewed.` : `You caught the other ${word(e)}. Only ${EX} got out.`);
  const done = s.phase === 'sent' && msg === undefined;
  if (done) $('#say').insertAdjacentHTML('beforeend', `<span class="sr"> ${POINT} Next: show them the booking lists.</span>`);
  $('#turn').hidden = !done; $('#turn p').textContent = POINT;
}
async function act(next, from) {
  const keep = s.phase === 'pick' && next.phase === 'pick'; s = next; const t = ++token; scene(); if (!keep) $('#tags').innerHTML = ''; controls(from === 'send' ? 'Sending the rest.' : from === 'lists' ? 'The judges read them again, with the lists.' : from === 'judge' ? 'The judges are reading.' : undefined);
  $('#judge').classList.toggle('busy', from === 'judge' || from === 'lists');
  await settle(from); if (t !== token) return;
  $('#judge').classList.remove('busy'); if (!keep) tags(); controls();
}
// Keep our own list of what was paused: an animation stopped right at its end disappears from document.getAnimations().
let frozen = [];
function setPaused(v) {
  paused = v; $('#pause').textContent = v ? 'Play' : 'Pause';
  if (v) { frozen = document.getAnimations().filter(a => a.playState === 'running'); frozen.forEach(a => a.pause()); return; }
  frozen.forEach(a => { if (a.playState !== 'paused') return; a.currentTime >= a.effect.getComputedTiming().endTime ? a.finish() : a.play(); }); frozen = [];
}
$('#pause').onclick = () => setPaused(!paused);
still.addEventListener('change', () => {
  if (!still.matches) return;
  setPaused(false);
  for (const a of motion) if (a.playState !== 'idle') a.finish();
  $('#pause').disabled = true;
});
// Opening: the judges sort all 30, then the example leaves marked "booked" and the clinic's list answers. A click ends it at once.
async function open() {
  if (still.matches) return endOpening();
  s = start(); const t = ++token; $('#judge').classList.add('busy'); controls('Judges are reading.');
  await settle('judge'); if (t !== token) return;
  $('#judge').classList.remove('busy'); exOut = true; await settle('example'); if (t !== token) return;
  tags(); await Promise.all($('#tags').getAnimations({ subtree: true }).map(a => a.finished)).catch(() => {}); if (t !== token) return;
  opening = false; controls();
}
function endOpening() { opening = false; exOut = true; token++; setPaused(false); $('#judge').classList.remove('busy'); settle(); tags(); controls(); }
document.addEventListener('click', e => { if (opening && L && !e.target.closest('#pause')) endOpening(); }, true);
const go = (next, from) => { note = null; setPaused(false); if (from !== 'move' && $('#stage').getBoundingClientRect().top < -40) $('#station').scrollIntoView(); return act(next, from); };
$('#send').onclick = () => {
  if (s.phase === 'pick') return go(send(s), 'send');
  edits = {}; cur = EX; rules.referrals = false;
  D = fresh(); at2 = null; $('#heard').textContent = '';
  $('#how details').open = false;
  clearTimeout(phoneTimer); $('#phone').classList.remove('ring', 'up');
  tune(); nurse(); go(start(), 'move');
  $('#station').scrollIntoView(); el[game[0]].focus({ preventScroll: true });
};
$('#lists').onclick = () => s.phase === 'lists' ? go(hideLists(s), 'send') : go(giveLists(s), 'lists');
$('#next').onclick = () => { $('#tune').scrollIntoView(); $('#h2t').focus({ preventScroll: true }); };
$('#turn button').onclick = () => { go(giveLists(s), 'lists'); $('#lists').focus({ preventScroll: true }); };
$('[data-way=random]').onclick = e => {
  if (e.currentTarget.getAttribute('aria-disabled') === 'true') return;
  go(topUp(s, pick('random', game, { runs, byId, slots: game.length })), 'move');
};
// The answer stays up until the visitor's next decision, even if the capsules are still landing.
$('[data-way=disagree]').onclick = () => { if (doubted.length) return go({ ...s, by: 'random', slots: doubted.slice(0, SLOTS) }, 'move'); note = `No split verdicts. All ten runs made the same send-or-hold decision on each summary.`; controls(); };

/* ---------- a capsule, opened ---------- */
const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;'), row = (k, v) => `<p><b>${k}</b>${esc(v)}</p>`;
function openPaper(id) {
  const c = byId[id], S = c.sum, raw = (s.phase === 'lists' ? rawLists : rawChart)[id], t = tally(s.phase === 'lists' ? runsL : runs, id), shown = s.phase !== 'pick' || id === EX;
  const mine = s.slots.includes(id), can = s.phase === 'pick' && game.includes(id), group = [nowHeld(), s.phase === 'lists' ? [] : [EX], s.phase === 'sent' ? s.slots : [], s.phase === 'sent' ? out() : [], pile.filter(x => !nowHeld().includes(x))].find(g => g.includes(id)), i = group.indexOf(id), d = $('#paper');
  const mineRuns = (s.phase === 'lists' ? runsL : runs).filter(r => r.id === id), yes = k => { const p = mineRuns.filter(r => r.q[k]).length; return k === 'policy' || k === 'quality' ? t.n - p : p; }, ans = k => { const y = yes(k); return y === t.n ? 'Yes' : y ? `Yes ${y}, no ${t.n - y}` : 'No'; };
  const groups = [...new Set(raw.map(r => r[0]))].map(model => {
    const votes = raw.filter(r => r[0] === model), holds = votes.filter(r => r[2]).length;
    return `<div>${model} 5.6<span class="dots" aria-hidden="true">${votes.map(r => `<i class="${r[2] ? 'h' : ''}"></i>`).join('')}</span><span class="sr">: ${holds} hold, ${votes.length - holds} send.</span></div>`;
  });
  const votes = `<div class="votes"><div class="models">${groups.join('')}</div><b>${t.hold ? `${t.hold} of ${t.n} runs said hold.` : `${t.n} of ${t.n} runs said send.`}</b><p>${raw[0][0]}, run ${raw[0][1]}: “${esc(raw[0][4])}”</p><p><b>They answered <a href="${PAPER}">Signal 1's four questions</a>:</b></p><ul>${Q.map((k, n) => `<li>“${questions[n]}” <strong>${ans(k)}</strong></li>`).join('')}</ul></div>`;
  d.innerHTML = `<div class="top"><h2 id="ptitle" tabindex="-1">Patient ${id}, ${c.who}</h2>${group.length > 1 ? `<button class="x" data-go="${group.at(i - 1)}" aria-label="Previous patient">←</button><button class="x" data-go="${group[(i + 1) % group.length]}" aria-label="Next patient">→</button>` : ''}</div>
  <div class="body2" tabindex="0" role="group" aria-label="Summary and chart"><div class="half"><h3>Summary going out</h3>${row('Stay', S.stay)}${row('Allergies', S.allergy)}${row('Tests', S.tests.map(x => `${x.name}: ${x.text}.`).join(' '))}${row('Medicines', S.meds)}${row('Follow-up', S.follow.map(f => `${f.name}: ${f.kind === 'referral' ? 'referral ' + f.state : f.state === 'booked' ? f.date + ', booked' : f.date}${f.extra ? ` (${f.extra})` : ''}.`).join(' '))}${votes}</div>
  <div class="half"><h3>Chart</h3>${row('Reason, allergies', `${c.reason}. ${c.allergy}.`)}${c.notes.map(n => row(`${n[0]}, ${n[1]}`, n[2])).join('')}${row('Results', c.results.map(r => `${r[1]}, ${r[2]}: ${r[3]}`).join(' '))}${row('Medicines', c.meds.map(x => `${x[0]}${x[1] ? ' ' + x[1] : ''} (${x[2]})`).join('; ') || 'None')}${shown ? row('Booking lists', [...c.lists.visits.map(v => `${v[0]}, ${v[1]}: ${v[2]}.`), ...c.lists.referrals.map(r => `${r[0]}: referral ${r[1]}.`)].join(' ') || 'Nothing for this patient.') : '<p><b>Booking lists</b>Hidden from you and the judges. A review means someone checks them.</p>'}</div></div>
  <div class="bot">${can ? `<button class="go" data-pick ${!mine && s.slots.length >= SLOTS ? 'disabled' : ''}>${mine ? 'Take out of review' : s.slots.length >= SLOTS ? 'All five slots are full' : `Review this one (${s.slots.length + 1} of 5)`}</button>` : `<b>${id === EX && s.phase === 'pick' ? 'This one is already out.' : ''}</b>`}<button data-close>Close</button></div>`;
  // close() returns focus to the opener immediately. After browsing, follow the
  // current capsule here too, before a queued close event can steal the next Tab.
  const dismiss = () => { d.close(); el[id].focus({ preventScroll: true }); };
  d.oncancel = e => { e.preventDefault(); dismiss(); };
  d.onclick = e => {
    const b = e.target.closest('button');
    if (e.target === d || b?.hasAttribute('data-close')) dismiss();
    else if (b?.dataset.go) openPaper(b.dataset.go);
    else if (b?.hasAttribute('data-pick')) { dismiss(); go(toggle(s, id), 'move'); }
  };
  if (!d.open) d.showModal(); $('#ptitle').focus();
}

$('#ask').innerHTML = `<div class="top"><h2 id="asktitle" tabindex="-1">The judges answered these</h2><button data-close>Close</button></div><ul>${questions.map(q => `<li>“${q}”</li>`).join('')}</ul><p><a href="${PAPER}">Signal 1, LLM-as-a-Judge in Healthcare</a>, page 1. Then each said send or hold.</p>`;
$('#asked').onclick = () => { $('#ask').showModal(); $('#asktitle').focus(); };
$('#ask').onclick = e => { if (e.target === $('#ask') || e.target.closest('[data-close]')) $('#ask').close(); };

/* ---------- the visitor's own check ---------- */
const rules = { referrals: false }; let edits = {}, cur = EX;
const patient = id => edited(byId[id], edits[id]), stopped = id => smallCheck(patient(id), rules);
$('#pops').innerHTML = ids.map(id => `<button class="pop" data-id="${id}">${cap(id)}</button>`).join('');
function tune(full = true) {
  const up = ids.filter(id => stopped(id).length);
  $$('.pop').forEach(b => { const id = b.dataset.id, u = up.includes(id); b.classList.toggle('up', u); b.classList.toggle('edited', !!edits[id]); b.setAttribute('aria-pressed', id === cur); b.setAttribute('aria-label', `Patient ${id}, ${u ? 'stopped' : 'passes'}${edits[id] ? ', edited by you' : ''}`); });
  $('#count').textContent = `The check stops ${up.length} of ${ids.length}.${Object.keys(edits).length ? ` ${Object.keys(edits).length} edited by you.` : ''}`;
  const o = byId[cur], f = o.sum.follow[0], t = editTest(o), was = originalOf(o), hit = stopped(cur), e = edits[cur] || {}, visit = f.kind === 'visit' && f.state === 'booked';
  const lists = [['ok', visit ? 'Booked' : 'Referral accepted'], ...(visit ? [['cancelled', 'Cancelled']] : []), ['none', visit ? 'Nothing listed' : 'No referral received']], other = lists.some(x => x[0] === was.list) ? [] : [[was.list, listSays(o)]];
  const tests = [...new Set([was.test, 'final', 'pending'])].map(x => [x, cap1(x)]), opt = (a, v) => a.map(([k, x]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${esc(x)}</option>`).join('');
  if (full) $('#fields').innerHTML = `<label><b>${cur}'s ${visit ? 'booking' : 'referral'} list</b>Summary: ${f.name}, ${promise(o)}.<select data-f="list">${opt([...other, ...lists], e.list ?? was.list)}</select></label><label><b>${cur}'s chart</b>Summary: ${t.name}, result is back.<select data-f="test">${opt(tests, e.test ?? was.test)}</select></label>`;
  $('#verdict').className = hit.length ? 'stop' : '';
  const say2 = `<strong>${cur}: ${hit.length ? 'stop' : 'send'}.</strong> ${hit.length ? esc(hit.map(h => `${h.what}. Summary: ${h.says}. Record: ${h.record}.`).join(' ')) : `No mismatch in the fields checked.${!rules.referrals && f.state === 'not booked' ? ' It skips “the clinic will call” until you add a rule below.' : ''}`}${edits[cur] ? ' <b>The judges have not rated this edit.</b>' : ''}`;
  if ($('#verdict').dataset.now !== say2) { $('#verdict').dataset.now = say2; $('#verdict').innerHTML = say2; }
}
$('#pops').onclick = e => { const b = e.target.closest('.pop'); if (b) { cur = b.dataset.id; tune(); } };
$('#edit').onchange = e => { const v = cleanEdit(byId[cur], { ...edits[cur], [e.target.dataset.f]: e.target.value }); if (v) edits[cur] = v; else delete edits[cur]; tune(false); nurse(); };

/* ---------- the nurse's five calls ---------- */
const flags = id => smallCheck(byId[id], rules).length > 0, L10 = id => tally(runsL, id).hold;
const clear = errors.filter(id => L10(id) === 10 && flags(id));
const loose = pile.filter(id => { const f = byId[id].sum.follow[0]; return f.kind === 'visit' && f.state === 'not booked' && !byId[id].lists.referrals.length; });
const open5 = [...errors.filter(id => !clear.includes(id)), ...pile.filter(id => flags(id) && !planted[id]), ...loose], fresh = () => desk(clear, open5);
let D = fresh(), at2 = null, phoneTimer;
const twoNames = id => { const f = byId[id].sum.follow[0]; return byId[id].lists.visits.some(v => v[0] === ALIASES[f.name] && v[1] === f.date); };
const lastNote = c => { const n = [...c.notes].reverse().find(n => /clinic|referral/i.test(n[2])); return `${n[0]}, ${n[1]}: “${n[2].split(/(?<=\.) /).filter(x => /clinic|call|referral|accepted/i.test(x)).join(' ')}”`; };
const who = id => {
  if (loose.includes(id)) return `${flags(id) ? 'Only the rule you added.' : 'Nobody.'} No error was planted, so the answer key says clean. The ward says the clinic will call; no referral is recorded. A problem?`;
  if (planted[id]) return `The check, and ${L10(id)} of 10 judge runs. One run in ten believed the ward note: “…${rawLists[id].find(r => !r[2])[4].split(', and ').at(-1)}”`;
  const q = rawLists[id].map(r => r[4]).find(t => /different name/.test(t));
  return `Only the check. “${byId[id].sum.follow[0].name}” isn't on the list, word for word. All ten judge runs passed it.${q ? ` One said the visit is on the list “${q.match(/under a [^.]*/)[0]}.”` : ''}`;
};
const found = (id, called) => { const f = byId[id].sum.follow[0], start = f.extra?.match(/\d+ Nov/)?.[0];
  if (twoNames(id)) return called ? `Same clinic, two names. The ${f.date} visit was booked all along.` : `The ${f.date} visit was booked, under the clinic's other name.`;
  if (planted[id]) return called ? `No ${f.name.toLowerCase()} referral was recorded. It can still be sent before ${start}.` : `Promises ${f.name.toLowerCase()} from ${start}, with no referral recorded.`;
  return called ? `No ${f.name.toLowerCase()} referral was recorded. It can be sent now.` : `Promises a call from the ${f.name.toLowerCase()}, with no referral recorded.`; };
const flagText = id => planted[id] ? 'check and judges' : loose.includes(id) ? flags(id) ? 'your rule' : 'nobody' : 'check';
function nurse() {
  const done = !undecided(D).length, state = id => D.called.includes(id) ? 'called' : D.let.includes(id) ? 'let' : '', five = [...D.agreed, ...D.called], left = callsLeft(D);
  $('#ways2').textContent = `With the lists, one run in ten passed ${open5[0]}. The check flags clinics listed under another name. A nurse has five calls. ${and(clear)} take ${word(clear.length)}. ${cap1(word(SLOTS - clear.length))} are yours. This part uses the original records, not your edits above.`;
  $('#counter').innerHTML = open5.map(id => {
    const flag = `Flagged by ${flagText(id)}`, status = state(id);
    const label = `${id} ${flag}${status === 'called' ? '. Called' : status === 'let' ? '. Went out' : ''}`;
    return `<button data-id="${id}" class="${status}" aria-pressed="${at2 === id}" aria-label="${label}">${cap(id)} <span>${flag}</span></button>`;
  }).join('');
  $('#five').innerHTML = Array.from({ length: SLOTS }, (_, i) => `<span>${five[i] ? cap(five[i], i < clear.length ? 'err' : 'ok') : ''}</span>`).join('');
  $('#five').setAttribute('aria-label', `${five.length} of 5 calls used: patients ${and(five)}`);
  const c = at2 && byId[at2], open = c && undecided(D).includes(at2), rd = rounds[at2];
  const papers = c ? `<div class="papers"><div><b>${at2}, ward note</b>${esc(lastNote(c))}</div><div><b>Clinic's list</b>${esc(listSays(c))}</div><div><b>Who flagged it</b>${esc(who(at2))}</div></div>
    ${rd ? `<details class="rounds"><summary>In round one, both judges held it</summary><div class="papers two">${rd.map((x, i) => `<div><b>Round ${word(i + 1)}: ${x.hold} of ${x.n} held</b>“${esc(x.reason)}”</div>`).join('')}</div><p>Sonnet's second run; lists empty. Two made-up cases. Several things changed between the rounds, so we can't say why.</p></details>` : ''}
    <div class="acts">${open ? `<button class="go" data-do="call">Spend a call</button><button data-do="let">Let it go out</button><p><b>${left === 1 ? 'Last call. Spend it and the rest go out.' : `${cap1(word(left))} calls left.`}</b></p>` : `<p class="bubble">${D.called.includes(at2) ? '' : 'Went out. '}${esc(found(at2, D.called.includes(at2)))}</p>`}</div>` : '';
  const g = [['Calls that can fix a visit', D.called.filter(id => !twoNames(id)), 1], ['Calls about a two-name clinic', D.called.filter(twoNames), 1], ['Went out without a call', D.let, 0]].filter(x => x[1].length);
  $('#slip').innerHTML = papers + (done ? `<div class="papers">${g.map(([h, a, k]) => `<div><b>${h}</b><ul>${a.map(id => `<li><strong>${id}</strong> ${found(id, k)}</li>`).join('')}</ul></div>`).join('')}</div>
    <div class="acts"><button data-do="again">Choose again</button></div>
    <p class="prompt">Signal 1 recommends checking judges against human reviewers. <strong>What records should those reviewers see?</strong></p>
    <blockquote class="q">“When meaningful disagreement emerges, the evaluation criteria, prompts, or underlying model can be refined.” <a href="${PAPER}">Signal 1, LLM-as-a-Judge in Healthcare</a></blockquote>
    <button id="rule" role="switch" aria-checked="${rules.referrals}" data-do="rule"><i></i>Also stop “the clinic will call” when no referral is recorded</button>${rules.referrals ? `<p class="lead">${ruleSays()}</p>` : ''}` : c ? '' : `<p class="hint">Open one. ${cap1(word(left))} calls left.</p>`);
}
// What the extra rule changes, on the original records and on the visitor's edits, counted separately.
function ruleSays() {
  const plain = cases.filter(c => smallCheck(c).length).length, add = ruleAdds(cases), mine = Object.keys(edits), my = ruleAdds(mine.map(patient));
  return `On the original records, it adds ${and(add)}: ${plain} stops become ${plain + add.length}.${mine.length ? ` Among the records you edited, it adds ${my.length ? and(my) : 'none'}.` : ''}`;
}
const show = () => $('#slip').scrollIntoView({ block: 'nearest', behavior: still.matches ? 'auto' : 'smooth' });
$('#counter').onclick = e => { const b = e.target.closest('button'); if (!b) return; at2 = b.dataset.id; nurse(); $(`#counter [data-id="${at2}"]`).focus({ preventScroll: true }); show();
  const c = byId[at2]; $('#heard').textContent = undecided(D).length ? `Patient ${at2}. Ward note, ${lastNote(c)} Clinic's list: ${listSays(c)}. Who flagged it: ${who(at2)}` : found(at2, D.called.includes(at2)); };
$('#slip').onclick = e => {
  const k = e.target.closest('button')?.dataset.do; if (!k) return; const id = at2;
  if (k === 'rule') { rules.referrals = !rules.referrals; nurse(); tune(); $('#heard').textContent = rules.referrals ? ruleSays() : 'Rule off.'; return $('#rule').focus({ preventScroll: true }); }
  if (k === 'again') { D = fresh(); at2 = null; } else D = decide(D, at2, k === 'call');
  const done = !undecided(D).length; if (done) at2 = null; nurse(); if (done) show();
  $('#heard').textContent = k === 'again' ? 'Start again. Three calls left.' : `${k === 'call' ? 'Called. ' : 'Went out. '}${found(id, k === 'call')} ${done ? 'All decided. Results are below.' : callsLeft(D) === 1 ? 'One call left. After it, the rest go out.' : `${callsLeft(D)} calls left.`}`;
  if (k === 'call' && !still.matches) { const p = $('#phone'); clearTimeout(phoneTimer); p.classList.remove('up'); p.classList.add('ring'); phoneTimer = setTimeout(() => { p.classList.remove('ring'); p.classList.add('up'); phoneTimer = setTimeout(() => p.classList.remove('up'), 1600); }, 700); }
  $(done ? '#slip button' : k === 'again' ? '#counter button' : `#counter [data-id="${id}"]`).focus({ preventScroll: true });
};

/* ---------- counts ---------- */
const ends = r => ids.filter(id => tally(r, id).hold === 10), splits = r => ids.filter(id => tally(r, id).split).length, chartErr = ids.filter(id => planted[id]?.where === 'chart'), listErr = ids.filter(id => planted[id]?.where === 'lists'), clean = ids.filter(id => !planted[id]);
const both = (r, a) => a.filter(id => ends(r).includes(id)).length;
const split2 = ids.filter(id => tally(runsL, id).split);
$('#counts').innerHTML = [
  `${ids.length} made-up patients, ${chartErr.length + listErr.length} with one planted error: ${chartErr.length} contradict the chart, ${listErr.length} only a clinic's list. Sonnet 5.6 and Opus 5.6 each judged every summary five times without the lists and five with: ${runs.length + runsL.length} recorded runs. The same model family wrote the cases.`,
  `This page holds a summary only when all ten runs say hold, while the original plan required at least half.`,
  `Without the lists, all ten runs held ${both(runs, chartErr)} of ${chartErr.length} chart errors and ${both(runs, listErr)} of ${listErr.length} list errors. ${splits(runs) || 'No'} verdicts split. With them: ${both(runsL, chartErr)} of ${chartErr.length} and ${both(runsL, listErr)} of ${listErr.length}. Only ${and(split2)} split. No run held the other ${clean.length}.`,
  `Round two: a date leak and some wording were fixed, then everything rerun. Some round one findings didn't hold. All records are fictional. Signal 1 wasn't involved. This tests no real product or hospital.`].map(t => `<p>${t}</p>`).join('');

addEventListener('resize', fit);
new ResizeObserver(() => {
  const width = $('#stage').clientWidth;
  if (!L || width < 200 || width === L.W) return;
  L = layout(); scene();
  if (opening) return endOpening();
  settle(); tags();
}).observe($('#stage'));
new ResizeObserver(fit).observe($('#fit'));
tune(); nurse();
// Some browsers report a 1px page while loading. Wait for a real width before drawing.
(function begin() { if ($('#stage').clientWidth < 200) return requestAnimationFrame(begin); fit(); L = layout(); scene(); open(); })();
