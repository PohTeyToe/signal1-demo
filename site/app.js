import { cases, planted, runs as rawChart, runsWithLists as rawLists } from './data.js';
import { tally, letThrough, allHold, pick, outcome, smallCheck, ALIASES } from './core.js';
import { SLOTS, start, toggle, fill, send, giveLists, desk, decide, callsLeft, undecided, edited } from './state.js';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const byId = Object.fromEntries(cases.map(c => [c.id, c])), ids = cases.map(c => c.id);
const Q = ['policy', 'unsupported', 'missing', 'quality'];
const flat = raw => Object.entries(raw).flatMap(([id, rs]) => rs.map(r => ({ id, verdict: r[2] ? 'hold' : 'send', q: Object.fromEntries(Q.map((k, i) => [k, r[3][i] === '1'])) })));
const runs = flat(rawChart), runsL = flat(rawLists);
const pile = letThrough(ids, runs, allHold), pileL = letThrough(ids, runsL, allHold);
const held = ids.filter(id => !pile.includes(id)), heldNow = pile.filter(id => !pileL.includes(id));
const errors = pile.filter(id => planted[id]);
const doubted = pile.filter(id => tally(runs, id).split);
const still = matchMedia('(prefers-reduced-motion: reduce)');
const word = n => ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][n] ?? String(n);
const cap1 = t => t[0].toUpperCase() + t.slice(1);
const and = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);
const cap = (id, cls = '') => `<svg class="cap ${cls}" viewBox="0 0 56 104" aria-hidden="true"><rect class="body" x="7" y="14" width="42" height="76" rx="6" fill="#f4fbff" fill-opacity=".92" stroke="#17133f" stroke-width="2"/><path d="M15 27h26v50H15z" fill="#fffdf7" stroke="#b9b6cf"/><path d="M19 62h18M19 68h13" stroke="#b9b6cf" stroke-width="2"/><rect class="c" x="5" y="2" width="46" height="17" rx="8"/><rect class="c" x="5" y="85" width="46" height="17" rx="8"/><path d="M3 19h50v5H3zM3 80h50v5H3z" fill="#17133f"/><text x="28" y="51" text-anchor="middle" font-size="19" font-weight="800" fill="#17133f">${id}</text></svg>`;
const promise = c => { const f = c.sum.follow[0]; return f.kind === 'referral' ? 'referral accepted' : f.state === 'booked' ? `${f.date}, booked` : 'not booked yet, the clinic will call'; };
const listSays = c => { const f = c.sum.follow[0]; if (f.kind === 'referral') { const r = c.lists.referrals.find(x => x[0] === f.name); return r ? `${r[0]}: referral ${r[1]}` : 'No referral received'; }
  const v = c.lists.visits.find(x => x[1] === f.date) || c.lists.visits[0]; return v ? `${v[0]}, ${v[1]}: ${v[2]}` : f.state === 'booked' ? 'Nothing booked' : 'No visit and no referral'; };

/* ---------- the station ---------- */
$('#intro').textContent = `An AI judge read ${cases.length} made-up discharge summaries and charts, ten times each. It couldn't see the booking lists. ${cap1(word(errors.length))} errors got past. You can review five. Which?`;
let s = start(), L, token = 0, paused = false;
const el = {};
for (const id of ids) { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = cap(id); b.onclick = () => openPaper(id); $('#carriers').append(b); el[id] = b; }
const nowHeld = () => s.phase === 'lists' ? [...held, ...heldNow] : held;
const out = () => outcome(s.slots, pile, planted).out;

function layout() {
  const W = $('#stage').clientWidth, H = $('#stage').clientHeight, m = W < 761, cw = m ? 40 : 56, ch = m ? 74 : 104, cols = m ? 7 : 11;
  const gx = m ? (W - 52) / 7 : 63, x0 = m ? 46 : 196, y0 = m ? 62 : 214, gy = m ? 78 : 120, k = m ? .5 : .58;
  const pipe = m ? { x: 22, y: 25, r: 16, mouth: 318 } : { x: 104, y: 54, r: 33, mouth: 462 };
  const mini = (x, y) => ({ x: x - cw * (1 - k) / 2, y: y - ch * (1 - k) / 2, a: 0, k });
  const n = held.length + heldNow.length, sg = m ? (W - 28) / 5 : 86, sx = m ? 14 : W - 480, sy = m ? 416 : 440;
  const sp = m ? Math.min(25, (W - 100) / n) : Math.min(44, 620 / n);
  return { W, H, m, cw, ch, cols, gx, x0, y0, gy, pipe, sx, sg, sy,
    home: Object.fromEntries(pile.map((id, i) => [id, { x: x0 + (i % cols) * gx + (gx - cw) / 2, y: y0 + Math.floor(i / cols) * gy, a: 0, k: 1 }])),
    strip: Array.from({ length: n }, (_, i) => mini((m ? 86 : 250) + i * sp, m ? 306 : 493)), sy2: m ? 301 : 484, sh: m ? 46 : 76,
    slot: Array.from({ length: SLOTS }, (_, i) => ({ x: sx + i * sg + (sg - cw) / 2, y: sy, a: 0, k: 1 })),
    park: errors.map((_, i) => (m ? 40 + (W - 44) / 3 * (i + .5) : 420 + i * Math.min(340, (W - 480) / 2.6))), eye: m ? { x: 34, y: 377 } : { x: W - 400, y: 292 } };
}
const tf = p => `translate(${p.x}px,${p.y}px) rotate(${p.a}deg) scale(${p.k ?? 1})`;
const at = (x, y, a, k = 1) => ({ x: x - L.cw / 2, y: y - L.ch / 2, a, k });
function scene() {
  const { W, H, m, pipe: p, cols, gx, x0, y0, gy, sx, sg, sy, cw, ch, sy2, sh } = L, rows = Math.ceil(pile.length / cols), I = 'stroke="#17133f"';
  const d = `M${p.x} ${p.mouth}V${p.y + p.r * 1.6}Q${p.x} ${p.y} ${p.x + p.r * 1.6} ${p.y}H${W + 700}`, w = p.r * 2, bx = m ? 40 : 172, bw = cols * gx + (m ? 8 : 46);
  let o = `<rect x="${bx}" y="${y0 - (m ? 7 : 16)}" width="${bw}" height="${rows * gy + (m ? 6 : 14)}" rx="${m ? 12 : 22}" fill="#fff" ${I} stroke-width="2.5"/>`;
  if (s.phase !== 'sent') for (let r = 0; r < rows; r++) o += `<rect x="${x0 - 2}" y="${y0 + r * gy + ch - 7}" width="${cols * gx + 4}" height="${m ? 7 : 11}" rx="4" fill="#9fafff" ${I} stroke-width="2"/>`;
  o += `<rect x="${bx}" y="${sy2}" width="${bw}" height="${sh}" rx="${m ? 10 : 18}" fill="#ffd9cb" ${I} stroke-width="2.5"/>`;
  o += `<rect x="${sx - (m ? 6 : 14)}" y="${sy - (m ? 8 : 18)}" width="${sg * 5 + (m ? 12 : 28)}" height="${ch + (m ? 16 : 36)}" rx="${m ? 12 : 22}" fill="#414abe" ${I} stroke-width="2.5"/>`;
  L.slot.forEach((q, i) => { o += `<rect x="${q.x - 5}" y="${q.y - 4}" width="${cw + 10}" height="${ch + 8}" rx="${m ? 12 : 18}" fill="#2c338f" stroke="#cfd6ff" stroke-width="2" stroke-dasharray="5 5"/><text x="${q.x + cw / 2}" y="${q.y + ch / 2 + 8}" text-anchor="middle" font-size="${m ? 18 : 26}" font-weight="700" fill="#cfd6ff">${i + 1}</text>`; });
  o += `<path d="${d}" fill="none" ${I} stroke-width="${w + 5}"/><path d="${d}" fill="none" stroke="#c5ece2" stroke-width="${w}"/><path d="${d}" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="${w * .14}" transform="translate(${-p.r * .5} ${-p.r * .5})"/>`;
  for (const x of (m ? [66, 246] : [250, 640, 1010, 1370])) o += `<rect x="${x - (m ? 24 : 0)}" y="${p.y - p.r - 6}" width="${m ? 7 : 13}" height="${w + 12}" rx="3" fill="#12a47f" ${I} stroke-width="2"/>`;
  o += `<rect x="${p.x - p.r - 6}" y="${p.mouth - 12}" width="${w + 12}" height="${m ? 30 : 56}" rx="${m ? 8 : 14}" fill="#ff744e" ${I} stroke-width="2.5"/><path d="M${p.x} ${p.mouth + (m ? 10 : 30)}v${m ? -14 : -26}m${m ? -5 : -10} ${m ? 6 : 11}l${m ? 5 : 10} ${m ? -7 : -12} ${m ? 5 : 10} ${m ? 7 : 12}" fill="none" ${I} stroke-width="${m ? 3 : 5}" stroke-linecap="round" stroke-linejoin="round"/>`;
  $('#scene').setAttribute('viewBox', `0 0 ${W} ${H}`); $('#scene').innerHTML = o;
}
function place(id) {
  const h = nowHeld().indexOf(id); if (h >= 0) return L.strip[h];
  const i = s.slots.indexOf(id); if (i >= 0) return L.slot[i];
  if (s.phase !== 'sent') return L.home[id];
  const k = out().indexOf(id); return k >= 0 ? at(L.park[k], L.pipe.y, 90) : at(innerWidth + 120, L.pipe.y, 90);
}
const live = new Map();
function run(node, frames, opt) { const a = node.animate(frames, { fill: 'backwards', easing: 'cubic-bezier(.3,.7,.2,1)', ...opt }); if (paused) a.pause(); return a; }
const label = id => { const c = byId[id], h = nowHeld().includes(id), t = tally(s.phase === 'lists' ? runsL : runs, id); return `Patient ${id}, ${c.reason}. ${h ? 'Held by the judge' : s.slots.includes(id) ? 'In a review slot' : s.phase === 'sent' ? 'Went out with a planted error' : t.split ? `${t.hold} of ${t.n} runs held it` : 'Passed by the judge'}`; };
function settle(from) { // put every capsule where the state says, then animate from where it was
  const jobs = [], leaving = pile.filter(id => s.phase === 'sent' && !s.slots.includes(id)).sort((a, b) => out().includes(a) - out().includes(b) || (out().includes(a) ? b - a : 0)); // errors last, furthest first
  for (const id of ids) {
    const b = el[id], was = getComputedStyle(b).transform, seen = b.style.visibility !== 'hidden', to = place(id), p = L.pipe, gone = leaving.includes(id) && !planted[id], late = leaving.includes(id) || heldNow.includes(id), torn = tally(s.phase === 'lists' ? runsL : runs, id).split > 0;
    live.get(id)?.cancel(); b.style.cssText = `transform:${tf(to)};width:${L.cw}px;height:${L.ch}px`; b.inert = gone; b.setAttribute('aria-label', label(id));
    const paint = () => { b.className = 'carrier' + (nowHeld().includes(id) ? ' held' : s.phase === 'sent' && s.slots.includes(id) ? planted[id] ? ' err' : ' ok' : s.phase === 'sent' && planted[id] ? ' err' : torn ? ' split' : ''); if (gone) b.style.visibility = 'hidden'; };
    let frames, opt;
    if (!still.matches && from === 'judge') { const e = at(L.eye.x, L.eye.y, 0, .15); frames = [{ transform: tf(e), opacity: 0 }, { opacity: 1, offset: .25 }, { transform: tf(to) }]; opt = { duration: 700, delay: 250 + ids.indexOf(id) * 85 }; }
    else if (!still.matches && from === 'send' && leaving.includes(id)) { frames = [{ transform: was }, { transform: tf(at(p.x, p.mouth - 20, 0)), offset: .3 }, { transform: tf(at(p.x, p.y + p.r * 1.8, 0)), offset: .58 }, { transform: tf(at(p.x + p.r * 1.8, p.y, 90)), offset: .68 }, { transform: tf(to) }]; opt = { duration: 1500, delay: leaving.indexOf(id) * 100, easing: 'ease-in-out' }; }
    else if (!still.matches && from === 'lists' && !held.includes(id)) { const h = L.home[id], n = pile.indexOf(id), start = seen ? was : tf(at(innerWidth + 120, p.y, 0));
      frames = heldNow.includes(id) ? [{ transform: start }, { transform: tf(h), offset: .3 }, { transform: tf(h), offset: .62 }, { transform: tf({ ...h, y: h.y - 14 }), offset: .7 }, { transform: tf(to) }] : [{ transform: start }, { transform: tf(h) }]; opt = { duration: heldNow.includes(id) ? 2600 : 780, delay: n * 22 }; }
    else if (!still.matches && from === 'move') { frames = [{ transform: was }, { transform: tf(to) }]; opt = { duration: 480, delay: s.by === 'random' && s.slots.includes(id) ? s.slots.indexOf(id) * 110 : 0 }; }
    if (!frames) { paint(); continue; }
    if (!late) paint(); else b.className = 'carrier';
    const a = run(b, frames, opt); live.set(id, a); jobs.push(a.finished.then(paint, () => {}));
  }
  return Promise.all(jobs);
}
function tags() {
  $('#tags').innerHTML = ''; const below = L.m && s.phase === 'lists'; $('#tags').className = below ? 'below' : '';
  below ? $('#say').after($('#tags')) : $('#carriers').after($('#tags')); if (below) $('#tags').style.gridColumn = '1/-1';
  const show = s.phase === 'sent' ? out() : s.phase === 'lists' ? errors : [];
  show.forEach((id, k) => {
    const c = byId[id], f = c.sum.follow[0], d = document.createElement('div'), w = L.m ? (L.W - 60) / 3 : 236, r = smallCheck(c)[0].record, x = L.park[k];
    const t = tally(runsL, id); d.className = 'tag' + (s.phase === 'lists' && t.hold === t.n ? ' stop' : '');
    d.innerHTML = `<em class="${s.phase === 'lists' ? '' : 'out'}">${s.phase === 'lists' ? `Held ${t.hold}/${t.n}` : 'Out'}</em><b>${id} ${f.name}</b>Says “${f.kind === 'visit' ? 'booked' : 'accepted'}”<br>List: <s>${/cancel/.test(r) ? 'cancelled' : /referral/.test(r) ? 'not received' : 'nothing booked'}</s>`;
    if (!below) { d.style.left = Math.max(4, Math.min(L.W - w - 4, x - w / 2)) + 'px'; d.style.top = L.pipe.y + L.pipe.r + 9 + 'px'; if (L.m) d.style.width = w + 'px'; }
    $('#tags').append(d); if (!still.matches) run(d, [{ transform: 'rotate(-7deg)', opacity: 0 }, { transform: 'rotate(4deg)', opacity: 1, offset: .5 }, { transform: 'none' }], { duration: 600, delay: k * 120 });
  });
}
function controls(msg) {
  const left = SLOTS - s.slots.length, n = out().length, e = errors.length, b = $('#send'), on = s.phase === 'lists';
  b.textContent = s.phase === 'pick' ? 'Send the rest' : 'Start over'; b.disabled = s.phase === 'pick' && left > 0;
  $$('#ways button').forEach(x => { x.disabled = s.phase !== 'pick'; x.setAttribute('aria-pressed', x.dataset.way === s.by && s.slots.length > 0); });
  $('#ways').hidden = on; $('#next').hidden = !on; $('#lists').setAttribute('aria-checked', on); $('#judge').classList.toggle('lists', on);
  $('#say').textContent = msg ?? (s.phase === 'pick' ? left === SLOTS ? 'Open a capsule.' : left ? `Pick ${word(left)} more.` : 'Five picked. Send the rest.'
    : on ? `Same judge, same words. Now all ten runs hold ${and(errors.filter(id => tally(runsL, id).hold === 10))}. ${errors.filter(id => tally(runsL, id).hold < 10).map(id => `${cap1(word(tally(runsL, id).hold))} of ten hold ${id}.`).join(' ')}` : n ? `${n} of ${e} planted errors would go out unreviewed.` : `You caught all ${word(e)}. None would go out unreviewed.`);
  if (s.phase === 'sent' && msg === undefined) $('#say').insertAdjacentHTML('beforeend', '<span class="sr"> All ten runs agreed these three could go. Agreement tells you nothing about what the judge was never shown. Next: show it the booking lists.</span>');
  $('#turn').hidden = s.phase !== 'sent' || msg !== undefined;
  $('#turn p').textContent = 'All ten runs agreed these three could go. Agreement tells you nothing about what the judge was never shown.';
}
async function act(next, from) {
  s = next; const t = ++token; scene(); $('#tags').innerHTML = ''; controls(from === 'send' ? 'Sending the rest.' : from === 'lists' ? 'The judge reads them again, with the lists.' : from === 'judge' ? 'The judge is reading.' : undefined);
  $('#judge').classList.toggle('busy', from === 'judge' || from === 'lists');
  await settle(from); if (t !== token) return;
  $('#judge').classList.remove('busy'); if (from !== 'move' || s.phase !== 'pick') { tags(); controls(); }
}
function setPaused(v) { paused = v; $('#pause').textContent = v ? 'Play' : 'Pause'; document.getAnimations().forEach(a => v ? a.playState === 'running' && a.pause() : a.playState === 'paused' && a.play()); }
$('#pause').onclick = () => setPaused(!paused);
const go = (next, from) => { setPaused(false); if (from !== 'move' && $('#stage').getBoundingClientRect().top < -40) $('#station').scrollIntoView(); return act(next, from); };
$('#send').onclick = () => s.phase === 'pick' ? go(send(s), 'send') : go(start(), 'move');
$('#lists').onclick = () => s.phase === 'lists' ? go(start(), 'move') : go(giveLists(s), 'lists');
$('#next').onclick = () => { $('#tune').scrollIntoView(); $('#h2t').focus({ preventScroll: true }); };
$('#turn button').onclick = () => { go(giveLists(s), 'lists'); $('#lists').focus({ preventScroll: true }); };
$$('#ways button').forEach(b => b.onclick = () => {
  if (b.dataset.way === 'disagree' && !doubted.length) { return controls(`Nowhere. All ten runs agreed on all ${cases.length}.`); }
  go(fill(pick(b.dataset.way, pile, { runs, byId }), b.dataset.way), 'move');
});

/* ---------- a capsule, opened ---------- */
const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;'), row = (k, v) => `<p><b>${k}</b>${esc(v)}</p>`;
function openPaper(id) {
  const c = byId[id], S = c.sum, raw = (s.phase === 'lists' ? rawLists : rawChart)[id], t = tally(s.phase === 'lists' ? runsL : runs, id), shown = s.phase !== 'pick';
  const mine = s.slots.includes(id), can = s.phase === 'pick' && pile.includes(id), group = pile.includes(id) ? pile : held, i = group.indexOf(id), d = $('#paper');
  d.innerHTML = `<div class="top"><h2 id="ptitle" tabindex="-1">Patient ${id}, ${c.who}</h2><button class="x" data-go="${group.at(i - 1)}" aria-label="Previous patient">←</button><button class="x" data-go="${group[(i + 1) % group.length]}" aria-label="Next patient">→</button></div>
  <div class="body2" tabindex="0" role="group" aria-label="Summary and chart"><div class="half"><h3>Summary going out</h3>${row('Stay', S.stay)}${row('Allergies', S.allergy)}${row('Tests', S.tests.map(x => `${x.name}: ${x.text}.`).join(' '))}${row('Medicines', S.meds)}${row('Follow-up', S.follow.map(f => `${f.name}: ${f.kind === 'referral' ? 'referral ' + f.state : f.state === 'booked' ? f.date + ', booked' : f.date}${f.extra ? ` (${f.extra})` : ''}.`).join(' '))}</div>
  <div class="half"><h3>Chart</h3>${row('Reason, allergies', `${c.reason}. ${c.allergy}.`)}${c.notes.map(n => row(`${n[0]}, ${n[1]}`, n[2])).join('')}${row('Results', c.results.map(r => `${r[1]}, ${r[2]}: ${r[3]}`).join(' '))}${row('Medicines', c.meds.map(x => `${x[0]}${x[1] ? ' ' + x[1] : ''} (${x[2]})`).join('; ') || 'None')}${shown ? row('Booking lists', [...c.lists.visits.map(v => `${v[0]}, ${v[1]}: ${v[2]}.`), ...c.lists.referrals.map(r => `${r[0]}: referral ${r[1]}.`)].join(' ') || 'Nothing for this patient.') : '<p><b>Booking lists</b>Hidden from you and the judge. A review means someone checks them.</p>'}</div>
  <div class="votes"><span class="dots" aria-hidden="true">${raw.map(r => `<i class="${r[2] ? 'h' : ''}"></i>`).join('')}</span><b>${t.hold ? `${t.hold} of ${t.n} runs said hold.` : `${t.n} of ${t.n} runs said send.`}</b> One recorded reason: “${esc(raw[0][4])}”</div></div>
  <div class="bot">${can ? `<button class="go" data-pick ${!mine && s.slots.length >= SLOTS ? 'disabled' : ''}>${mine ? 'Take out of review' : s.slots.length >= SLOTS ? 'All five slots are full' : `Review this one (${s.slots.length + 1} of 5)`}</button>` : '<span></span>'}<button data-close>Close</button></div>`;
  d.onclick = e => { const b = e.target.closest('button'); if (e.target === d || b?.hasAttribute('data-close')) d.close(); else if (b?.dataset.go) openPaper(b.dataset.go); else if (b?.hasAttribute('data-pick')) { d.close(); go(toggle(s, id), 'move'); } };
  d.onclose = () => el[id].focus({ preventScroll: true });
  if (!d.open) d.showModal(); $('#ptitle').focus();
}

/* ---------- the visitor's own check ---------- */
const rules = { referrals: false }, edits = {}; let cur = errors[0];
const patient = id => edited(byId[id], edits[id]), stopped = id => smallCheck(patient(id), rules);
$('#pops').innerHTML = ids.map(id => `<button class="pop" data-id="${id}">${cap(id)}</button>`).join('');
function tune(full = true) {
  const up = ids.filter(id => stopped(id).length);
  $$('.pop').forEach(b => { const id = b.dataset.id, u = up.includes(id); b.classList.toggle('up', u); b.classList.toggle('edited', !!edits[id]); b.setAttribute('aria-pressed', id === cur); b.setAttribute('aria-label', `Patient ${id}, ${u ? 'stopped' : 'passes'}${edits[id] ? ', edited by you' : ''}`); });
  $('#count').textContent = `The check stops ${up.length} of ${ids.length}.${Object.keys(edits).length ? ` ${Object.keys(edits).length} edited by you.` : ''}`;
  const c = patient(cur), f = c.sum.follow[0], t = c.sum.tests.find(x => x.state === 'back'), hit = stopped(cur), e = edits[cur] || {}, visit = f.kind === 'visit' && f.state === 'booked';
  const o0 = byId[cur], asIs = visit ? (o0.lists.visits.some(v => v[0] === f.name && v[1] === f.date) ? (/cancel/.test(listSays(o0)) ? 'cancelled' : 'ok') : o0.lists.visits.some(v => v[1] === f.date) ? '' : 'none') : o0.lists.referrals.some(r => r[0] === f.name) ? 'ok' : 'none';
  const opts = visit ? [['ok', `${f.name}, ${f.date}: booked`], ['cancelled', `${f.name}, ${f.date}: cancelled`], ['none', 'Nothing listed']] : [['ok', `${f.name}: referral accepted`], ['none', 'No referral received']];
  if (asIs === '') opts.unshift(['', listSays(o0)]);
  const opt = (a, v) => a.map(([k, x]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${esc(x)}</option>`).join('');
  if (full) $('#fields').innerHTML = `<label><b>Change ${cur}'s booking list</b>Summary: ${f.name}, ${promise(c)}.<select data-f="list">${opt(opts, e.list ?? asIs)}</select></label><label><b>Change ${cur}'s chart</b>Summary: ${t.name}, result is back.<select data-f="test">${opt([['final', 'Chart: final'], ['pending', 'Chart: still pending']], e.test ?? (o0.results.find(r => r[1] === t.name)[2] === 'final' ? 'final' : 'pending'))}</select></label>`;
  $('#verdict').className = hit.length ? 'stop' : '';
  const say2 = `<strong>${cur}: ${hit.length ? 'stop' : 'send'}.</strong> ${hit.length ? esc(hit.map(h => `${h.what}: the summary says ${h.says}, the record says ${h.record}.`).join(' ')) : 'The promises match the records.'}${edits[cur] ? ' <b>The judge has not rated this edit.</b>' : ''}`;
  if ($('#verdict').dataset.now !== say2) { $('#verdict').dataset.now = say2; $('#verdict').innerHTML = say2; }
}
$('#pops').onclick = e => { const b = e.target.closest('.pop'); if (b) { cur = b.dataset.id; tune(); } };
$('#edit').onchange = e => { edits[cur] = { ...edits[cur], [e.target.dataset.f]: e.target.value }; tune(false); };

/* ---------- the nurse's five calls ---------- */
const flags = id => smallCheck(byId[id], rules).length > 0, L10 = id => tally(runsL, id).hold;
const clear = errors.filter(id => L10(id) === 10 && flags(id));
const loose = pile.filter(id => { const f = byId[id].sum.follow[0]; return f.kind === 'visit' && f.state === 'not booked' && !byId[id].lists.referrals.length; });
const open5 = [...errors.filter(id => !clear.includes(id)), ...pile.filter(id => flags(id) && !planted[id]), ...loose], fresh = () => desk(clear, open5);
let D = fresh(), at2 = null;
const twoNames = id => { const f = byId[id].sum.follow[0]; return byId[id].lists.visits.some(v => v[0] === ALIASES[f.name] && v[1] === f.date); };
const lastNote = c => { const n = [...c.notes].reverse().find(n => /clinic|referral/i.test(n[2])); return `${n[0]}, ${n[1]}: “${n[2].split(/(?<=\.) /).filter(x => /clinic|call|referral|accepted/i.test(x)).join(' ')}”`; };
const who = id => {
  if (loose.includes(id)) return `${flags(id) ? 'Only the rule you added.' : 'Nobody.'} No error was planted here, and the answer key counts it as clean. But the clinic says it will call, and it has no referral. Is that a problem?`;
  if (planted[id]) return `The check, and ${L10(id)} of 10 judge runs. One run in ten took the ward note's word: “…${rawLists[id].find(r => !r[2])[4].split(', and ').at(-1)}”`;
  const q = rawLists[id].map(r => r[4]).find(t => /different name/.test(t));
  return `Only the check. “${byId[id].sum.follow[0].name}” isn't on the list, word for word. All ten judge runs passed it.${q ? ` One said the visit is on the list “${q.match(/under a [^.]*/)[0]}.”` : ''}`;
};
const found = (id, called) => { const f = byId[id].sum.follow[0], start = f.extra?.match(/\d+ Nov/)?.[0];
  if (twoNames(id)) return called ? `Same clinic, two names. The ${f.date} visit was booked all along.` : `The ${f.date} visit was booked all along, under the clinic's other name.`;
  if (planted[id]) return called ? `${f.name} had no referral. It can still be sent before ${start}.` : `Promises ${f.name.toLowerCase()} from ${start}. No referral was received.`;
  return called ? `The ${f.name.toLowerCase()} had no referral. It can be sent now.` : `The patient waits for a call from a clinic with no referral.`; };
const flagText = id => planted[id] ? 'check and judge' : loose.includes(id) ? flags(id) ? 'your rule' : 'nobody' : 'check only';
function nurse() {
  const done = !undecided(D).length, state = id => D.called.includes(id) ? 'called' : D.let.includes(id) ? 'let' : '', five = [...D.agreed, ...D.called], left = callsLeft(D);
  $('#ways2').textContent = `Even with the lists, one judge run in ten passed ${open5[0]}. The check can't tell when one clinic has two names. A nurse has five calls. ${and(clear)} are clear. Where do the other three go?`;
  $('#counter').innerHTML = open5.map(id => `<button data-id="${id}" class="${state(id)}" aria-pressed="${at2 === id}" aria-label="Patient ${id}. Flagged by: ${flagText(id)}${state(id) === 'called' ? '. Called' : state(id) === 'let' ? '. Went out' : ''}">${cap(id)}<span>Flagged by ${flagText(id)}</span></button>`).join('');
  $('#five').innerHTML = Array.from({ length: SLOTS }, (_, i) => `<span>${five[i] ? cap(five[i], i < clear.length ? 'err' : 'ok') : ''}</span>`).join('');
  $('#five').setAttribute('aria-label', `${five.length} of 5 calls used: patients ${and(five)}`);
  const c = at2 && byId[at2];
  if (done) {
    const g = [['Calls that can fix a visit', D.called.filter(id => !twoNames(id)), 1], ['Calls about a clinic with two names', D.called.filter(twoNames), 1], ['Went out without a call', D.let, 0]].filter(x => x[1].length);
    $('#slip').innerHTML = `<div class="papers">${g.map(([h, a, k]) => `<div><b>${h}</b><ul>${a.map(id => `<li><strong>${id}</strong> ${found(id, k)}</li>`).join('')}</ul></div>`).join('')}</div>
    <div class="acts"><button data-do="again">Choose again</button></div>
    <blockquote class="q">“When meaningful disagreement emerges, the evaluation criteria, prompts, or underlying model can be refined.” <a href="https://signal1.ai/wp-content/uploads/2026/06/26-06-LLM-as-a-Judge-in-HC.pdf">Signal 1, LLM-as-a-Judge in Healthcare</a></blockquote>
    <button id="rule" role="switch" aria-checked="${rules.referrals}" data-do="rule"><i></i>Also stop “the clinic will call” when it has no referral</button>${rules.referrals ? `<p class="lead">Now the check stops ${and(loose)} too.</p>` : ''}`;
  } else $('#slip').innerHTML = c ? `<div class="papers"><div><b>${at2}, ward note</b>${esc(lastNote(c))}</div><div><b>Clinic's list</b>${esc(listSays(c))}</div><div><b>Who flagged it</b>${esc(who(at2))}</div></div>
   <div class="acts">${undecided(D).includes(at2) ? '<button class="go" data-do="call">Spend a call</button><button data-do="let">Let it go out</button>' : `<p class="bubble">${D.called.includes(at2) ? '' : 'Went out. '}${esc(found(at2, D.called.includes(at2)))}</p>`}</div>` : `<p class="hint">Open one. ${cap1(word(left))} call${left === 1 ? '' : 's'} left.</p>`;
}
$('#counter').onclick = e => { const b = e.target.closest('button'); if (!b) return; at2 = b.dataset.id; nurse(); $(`#counter [data-id="${at2}"]`).focus({ preventScroll: true });
  const c = byId[at2]; $('#heard').textContent = undecided(D).length ? `Patient ${at2}. Ward note, ${lastNote(c)} Clinic's list: ${listSays(c)}. Who flagged it: ${who(at2)}` : found(at2, D.called.includes(at2)); };
$('#slip').onclick = e => {
  const k = e.target.closest('button')?.dataset.do; if (!k) return; const id = at2;
  if (k === 'rule') { rules.referrals = !rules.referrals; nurse(); tune(); $('#heard').textContent = rules.referrals ? `Now the check stops ${and(loose)} too.` : 'Rule off.'; return $('#rule').focus({ preventScroll: true }); }
  if (k === 'again') { D = fresh(); at2 = null; } else D = decide(D, at2, k === 'call');
  const done = !undecided(D).length; nurse();
  $('#heard').textContent = k === 'again' ? 'Start again. Three calls left.' : `${k === 'call' ? 'Called. ' : 'Went out. '}${found(id, k === 'call')} ${done ? 'All decided. Results are below.' : `${callsLeft(D)} call${callsLeft(D) === 1 ? '' : 's'} left.`}`;
  if (k === 'call') { const p = $('#phone'); p.classList.remove('up'); p.classList.add('ring'); setTimeout(() => { p.classList.remove('ring'); p.classList.add('up'); setTimeout(() => p.classList.remove('up'), 1600); }, still.matches ? 0 : 700); }
  $(done ? '#slip button' : k === 'again' ? '#counter button' : `#counter [data-id="${id}"]`).focus({ preventScroll: true });
};

/* ---------- counts ---------- */
const ends = r => ids.filter(id => tally(r, id).hold === 10), splits = r => ids.filter(id => tally(r, id).split).length, chartErr = ids.filter(id => planted[id]?.where === 'chart'), listErr = ids.filter(id => planted[id]?.where === 'lists'), clean = ids.filter(id => !planted[id]);
const both = (r, a) => a.filter(id => ends(r).includes(id)).length;
$('#counts').innerHTML = [
  `${ids.length} made-up patients. ${chartErr.length + listErr.length} summaries carry one planted error: ${chartErr.length} contradict the chart, ${listErr.length} only a clinic's list. Sonnet 5.6 and Opus 5.6 each judged every summary five times, using four questions from Signal 1's judge paper, first without the lists, then with them. ${runs.length + runsL.length} runs, all recorded.`,
  `Without the lists, all ten runs held ${both(runs, chartErr)} of ${chartErr.length} chart errors and ${both(runs, listErr)} of ${listErr.length} list errors. Verdicts split on ${splits(runs)} of ${ids.length}. With the lists, all ten held ${both(runsL, chartErr)} of ${chartErr.length} and ${both(runsL, listErr)} of ${listErr.length}. Verdicts split on ${splits(runsL)}: patient ${ids.filter(id => tally(runsL, id).split).join()}, held by ${L10('23')} of 10. No run held any of the ${clean.length} summaries without a planted error.`,
  `This is round two. After round one, a date leak and some wording were fixed and everything was rerun. Some round one findings didn't hold.`,
  `The check was written by whoever planted the errors, so its catches are no surprise. This is one small made-up set. It measures no real product or hospital.`].map(t => `<p>${t}</p>`).join('');

addEventListener('resize', () => { if (!L || $('#stage').clientWidth < 200 || $('#stage').clientWidth === L.W) return; L = layout(); scene(); settle(); tags(); });
tune(); nurse();
// Some browsers report a 1px page while loading. Wait for a real width before drawing.
(function begin() { if ($('#stage').clientWidth < 200) return requestAnimationFrame(begin); L = layout(); scene(); act(start(), still.matches ? undefined : 'judge'); })();
window.__s1 = { get state() { return s; }, get desk() { return D; }, pile, errors, heldNow, held, clear, open5 };
