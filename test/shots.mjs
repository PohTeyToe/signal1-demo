// PW=<playwright-core> AXE=<axe.min.js> node test/shots.mjs [play|keys|below|sizes|loop]   Walks the real page. Screenshots go to screens/.
import { createRequire } from 'node:module'; import { readFileSync } from 'node:fs'; import { cases } from '../data/cases.mjs'; import { planted } from '../data/planted.mjs'; import { QUESTIONS } from '../pilot/prompt.mjs';
const { chromium } = createRequire(import.meta.url)(process.env.PW), axe = process.env.AXE && readFileSync(process.env.AXE, 'utf8');
const b = await chromium.launch({ channel: 'chrome' }), url = 'http://127.0.0.1:4173/', bad = [], only = process.argv[2];
const ok = (n, v, x = '') => { if (!v) bad.push(n); console.log(v ? 'ok  ' : 'FAIL', n, x); };
const part = (k, n, f) => !only || only === k ? f().catch(e => ok(`${k} ${n}`, false, e.message.split('\n').slice(0, 3).join(' '))) : null;
// Counts taken straight from the raw replies, without the page's own code.
const holds = (arm, dir = 'raw') => { const h = {}, n = {}; for (const m of ['sonnet', 'opus']) for (const l of readFileSync(`pilot/${dir}/${arm}-claude-${m}-5-6.jsonl`, 'utf8').trim().split('\n')) { const r = JSON.parse(l); n[r.id] = (n[r.id] || 0) + 1; h[r.id] = (h[r.id] || 0) + (r.answer.verdict === 'hold'); } return { h, n }; };
const L = holds('lists'), C = holds('chart'), L1 = holds('lists', 'raw-v1'), P = Object.keys(planted), H = P.filter(i => planted[i].where === 'lists').sort(), X = P.filter(i => !H.includes(i)), ids = cases.map(c => c.id), pile = ids.filter(i => C.h[i] < C.n[i]), fine = pile.filter(i => !H.includes(i)), EX = H[0], REST = H.slice(1); // EX leaves by itself in the opening
const open = async (w, h, o = {}) => { const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < 500, ...o }), p = await c.newPage(); p.setDefaultTimeout(12000); p.on('pageerror', e => ok('no page error ' + w, false, e.message)); p.on('console', m => m.type() === 'error' && ok('no console error ' + w, false, m.text())); await p.goto(url); await p.evaluate(() => document.fonts.ready); return p; };
const say = p => p.evaluate(() => document.querySelector('#say').firstChild.data), until = (p, re) => p.waitForFunction(r => new RegExp(r).test(document.querySelector('#say').textContent), re).catch(async () => { throw new Error(`waited for "${re}", page says "${await say(p)}"`); });
const flat = async (p, n) => ok(`no sideways scroll ${n}`, await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.body.scrollWidth <= innerWidth));
const a11y = async (p, n) => { if (!axe) return; await p.evaluate(axe); const v = await p.evaluate(async () => (await axe.run()).violations.map(v => `${v.id}: ${v.nodes.slice(0, 3).map(n => n.target).join(' ')} ${v.nodes[0].any[0]?.message || ''}`)); ok(`axe ${n}`, !v.length, v.join(' | ')); };
const words = (p, sel, more = '') => p.evaluate(([sel, more]) => { const x = document.querySelector(sel).cloneNode(true); x.querySelectorAll(`svg,script,noscript,dialog,option,[hidden],.sr,.skip,#lists span${more}`).forEach(e => e.remove()); return [...x.querySelectorAll('*')].flatMap(e => [...e.childNodes]).filter(t => t.nodeType === 3 && t.data.trim()).map(t => t.data.trim()).join(' ').split(/\s+/).length; }, [sel, more]);
const choose = async (p, list) => { for (const id of list) { await p.click(`.carrier[aria-label^="Patient ${id},"]`); await p.click('[data-pick]'); } };
const held = (p, sel) => p.$$eval(sel, a => a.map(e => e.textContent.trim()));
// Real geometry: do any two drawn things that should be apart touch?
const clash = p => p.evaluate(() => { const R = e => { const r = e.getBoundingClientRect(); return { n: e.id || e.className.baseVal || e.className || e.tagName, l: r.left, r: r.right, t: r.top, b: r.bottom }; }, vis = e => e.offsetParent !== null && e.style.visibility !== 'hidden'; const shelf = [...document.querySelectorAll('#scene>rect')].filter(e => ['#fff', '#ffd9cb', '#414abe'].includes(e.getAttribute('fill'))).map(e => ({ ...R(e), n: 'box' + e.getAttribute('fill') }));
  const caps = [...document.querySelectorAll('.carrier')].filter(vis).map(e => ({ ...R(e), n: e.getAttribute('aria-label').slice(0, 10) })), one = [R(document.querySelector('#judge')), ...shelf, ...['h1', '#intro', '#say', '#send', '#pause', '#ways', '#next', '#station .made'].map(s => document.querySelector(s)).filter(vis).map(R)], tag = [...document.querySelectorAll('.tag')].map((e, i) => ({ ...R(e), n: 'tag' + i })), turn = [...document.querySelectorAll('#turn p,#turn button')].filter(vis).map(R), lab = [R(document.querySelector('#heldlabel'))];
  const hit = (a, b) => a.l < b.r - 1 && b.l < a.r - 1 && a.t < b.b - 1 && b.t < a.b - 1, out = [], pairs = (A, B) => A.forEach((a, i) => B.forEach((b, j) => { if ((A !== B || i < j) && hit(a, b)) out.push(a.n + ' x ' + b.n); }));
  pairs(caps, caps); pairs(one, one); pairs(caps, one.filter(x => !x.n.startsWith('box'))); pairs(caps, lab); pairs(tag, tag); pairs(tag, turn); pairs(tag, caps); pairs(turn, caps); pairs(tag, one.filter(x => innerWidth > 760 || x.n !== 'box#fff'));
  pairs(turn, one.filter(x => x.n !== 'box#fff'));
  // overflow:hidden on the station can hide clipped text even when the page fits.
  for (const e of document.querySelectorAll('.tag,#judge,#asked,#lists,#ways button,#turn button')) {
    if (!vis(e)) continue;
    const r = R(e);
    if (r.l < 0 || r.r > innerWidth || e.scrollWidth > e.clientWidth + 1) out.push(r.n + ' clipped');
  }
  caps.forEach(c => { if (![...shelf].some(s => c.l >= s.l - 1 && c.r <= s.r + 1 && c.t >= s.t - 1 && c.b <= s.b + 6) && c.t > document.querySelector('#stage').getBoundingClientRect().top + 90) out.push(c.n + ' outside its box'); }); return out; });
const S = [[1440, 900], [390, 844]];
// Include the expanded intro, round comparison, holding rule and patient 23 explanation.
const openingLimit = 85, pageLimit = 563;
const listsMessage = 'Same judges, same questions, plus the lists. All ten runs now hold 05 and 13. Nine of ten runs hold 23. One would still have sent it.';
await Promise.all([
  ...S.map(([w, h]) => part('play', w, async () => { const p = await open(w, h), shot = n => p.screenshot({ path: `screens/${w}-${n}.png` }); await p.waitForTimeout(700); await shot('01-opening');
    await p.click('#pause'); await p.waitForTimeout(80); const pos = () => p.evaluate(() => [...document.querySelectorAll('.carrier')].map(e => getComputedStyle(e).transform).join()); const a = await pos(); await p.waitForTimeout(300); ok(`pause freezes ${w}`, a === await pos());
    const ready = q => q.waitForFunction(() => document.querySelector('.tag.example') && /Open a capsule/.test(document.querySelector('#say').textContent));
    await p.click('#pause'); await ready(p);
    ok(`pause disabled after the opening ${w}`, await p.isDisabled('#pause'));
    const gone = await p.$$eval('.carrier', a => a.map(e => e.getAttribute('aria-label')).filter(t => /Went out/.test(t)).map(t => t.slice(8, 10))); ok(`only the example is out ${w}`, gone.join() === EX && /05 says “booked”List: nothing booked/.test(await p.textContent('.tag')), gone.join());
    await p.click(`.carrier[aria-label^="Patient ${EX},"]`); const ex = await p.textContent('#paper'); ok(`the example can be read, not picked ${w}`, /already out/.test(ex) && /Nothing for this patient/.test(ex) && !(await p.$('[data-pick]'))); await p.click('#paper [data-close]');
    await p.click('#asked'); const asked = await p.textContent('#ask'); ok(`exact questions open from the first screen ${w}`, QUESTIONS.every(x => asked.includes(`“${x}”`)) && /Signal 1, LLM-as-a-Judge in Healthcare/.test(asked) && !/[“”"]/.test(await p.textContent('#asked'))); await shot('02-questions'); await p.click('#ask [data-close]');
    const stuck = await Promise.all([500, 900, 1300, 1500, 1700, 2000, 3300].map(async t => { const q = await open(w, h); await q.waitForTimeout(t); await q.evaluate(() => document.querySelector('#pause').click()); await q.waitForTimeout(150); await q.evaluate(() => document.querySelector('#pause').click()); const r = await ready(q).then(() => 0, () => t); await q.close(); return r; })); ok(`pause at any moment, then play, finishes ${w}`, !stuck.some(Boolean), stuck.join());
    const quick = await open(w, h); await quick.waitForTimeout(300); await quick.click('[data-way=disagree]'); const over = await quick.evaluate(() => !!document.querySelector('.tag.example') && ![...document.querySelectorAll('.carrier')].some(e => e.getAnimations().some(a => !(a instanceof CSSTransition)))); ok(`a click takes over at once ${w}`, over && /^No split verdicts/.test(await say(quick))); await quick.close();
    const reduced = await open(w, h);
    await reduced.click('#pause');
    await reduced.emulateMedia({ reducedMotion: 'reduce' }); await ready(reduced);
    ok(`enabling reduced motion ends a paused opening ${w}`, await reduced.isDisabled('#pause') && await reduced.textContent('#pause') === 'Pause');
    await reduced.close();
    const timed = await open(w, h); await ready(timed); const ms = await timed.evaluate(() => performance.now()); ok(`opening ends within 6 s ${w}`, ms < 6000, Math.round(ms) + ' ms after the page starts loading'); await timed.close();
    const n = await words(p, '#station'); ok(`first screen words ${w}`, n <= openingLimit, n);
    const intro = await p.textContent('#intro');
    ok(`intro names the judges, lists and task ${w}`, intro === "Two AI judges each read 30 made-up discharge summaries five times. They never saw the clinic's booking lists. All ten runs agreed, so nothing flagged the errors. Review five and find the other two.");
    ok(`preview explains agreement ${w}`, await p.$$eval('meta[name=description],meta[property="og:description"]', a => a.length === 2 && a.every(e => e.content.includes("Agreement couldn't show where the errors were"))));
    await p.click('[data-way=disagree]');
    ok(`no split verdicts ${w}`, await say(p) === 'No split verdicts. All ten runs made the same send-or-hold decision on each summary.', await say(p));
    ok(`lists wait for a send ${w}`, await p.isDisabled('#lists'));
    await p.click('.carrier[aria-label^="Patient 16,"]');
    ok(`unanimous hold with a split policy answer ${w}`, /10 of 10 runs said hold/.test(await p.textContent('.votes')) && /Yes 5, no 5/.test(await p.textContent('.votes li:first-child')));
    ok(`five votes per named judge ${w}`, (await p.$$eval('.models>div', a => a.map(e => [e.firstChild.data, e.querySelectorAll('i').length].join(':')))).join() === 'Sonnet 5.6:5,Opus 5.6:5');
    await a11y(p, 'capsule ' + w); await p.keyboard.press('Escape');
    await choose(p, ['13', '01']);
    await p.focus('[data-way=disagree]'); await p.keyboard.press('Tab'); await p.keyboard.press('Enter');
    await until(p, 'Five picked');
    ok(`random fill keeps keyboard focus ${w}`, await p.locator('[data-way=random]:focus-visible[aria-disabled=true]').count() === 1);
    const selected = () => held(p, '.carrier[aria-label$="In a review slot"]');
    const picks = await selected(); await p.keyboard.press('Space');
    ok(`random cannot change a full rack ${w}`, picks.length === 5 && picks.join() === (await selected()).join());
    await p.waitForSelector('#pause:disabled');
    await p.keyboard.press('Tab'); ok(`Tab moves from random to send ${w}`, await p.locator('#send:focus').count() === 1);
    await p.keyboard.press('Enter'); await p.waitForTimeout(1200); await shot('04-sending'); await until(p, 'other 2 planted|You caught'); ok(`random kept 13 ${w}`, /Caught by your review/.test(await p.getAttribute('.carrier.caught', 'aria-label')) && (await held(p, '.tag')).some(t => t.includes('13') && t.includes('Caught')));
    await p.waitForTimeout(800); await shot('05-caught-one'); ok(`point is true with a catch ${w}`, X.length === 9 && H.length === 3 && /held the nine errors the charts showed and missed the other three\. Agreement can't show where the errors are/.test(await p.textContent('#turn p')));
    await p.click('#turn button'); await p.waitForTimeout(1300); await shot('06-rereading'); await until(p, 'Same judges'); await p.waitForSelector('#pause:disabled');
    ok(`pause disabled after the lists ${w}`, await p.isDisabled('#pause')); await a11y(p, 'lists ' + w);
    await p.click('.carrier[aria-label^="Patient 05,"]'); await p.click('[aria-label="Next patient"]'); ok(`Next stays in the held group ${w}`, /Patient 13/.test(await p.textContent('#ptitle')), await p.textContent('#ptitle')); await p.click('#paper [data-close]'); }))
  , ...S.map(([w, h]) => part('keys', w, async () => { const p = await open(w, h, { reducedMotion: 'reduce' }); await until(p, 'Open a capsule'); ok(`reduced motion still ${w}`, await p.evaluate(() => document.getAnimations().length) === 0 && await p.isDisabled('#pause')); await a11y(p, 'start ' + w);
    const cur = () => p.evaluate(() => { const e = document.activeElement; return (e.getAttribute('aria-label') || e.textContent).trim(); }); let tabs = 0; const tabTo = async (re, key = 'Tab') => { for (let i = 0; i < 160; i++) { await p.keyboard.press(key); tabs++; if (re.test(await cur())) return; } throw new Error('Tab never reached ' + re); };
    await tabTo(/^Skip the capsules/); await p.keyboard.press('Enter'); await tabTo(/^Where they wavered/); ok(`skip link works ${w}`, tabs < 6, tabs);
    // Walk backwards from the controls using only the keyboard, including across dialog closes.
    for (const id of [...REST].reverse().concat('04', '02', '01')) {
      await tabTo(new RegExp(`^Patient ${id},`), 'Shift+Tab');
      await p.keyboard.press('Enter'); await tabTo(/^Review this/); await p.keyboard.press('Enter');
      ok(`focus returns to ${id} ${w}`, (await cur()).startsWith('Patient ' + id + ','));
    }
    await tabTo(/^Send the rest/); await p.keyboard.press('Enter'); await until(p, 'You caught the other two. Only 05 got out'); await tabTo(/^Show them the/, 'Shift+Tab'); await p.keyboard.press('Enter'); await until(p, 'Same judges'); ok(`focus on the switch ${w}`, await p.evaluate(() => document.activeElement.id) === 'lists');
    await p.keyboard.press('Space'); await until(p, 'You caught the other two'); ok(`hiding the lists returns to the picks ${w}`, (await p.$$('.carrier.caught')).length === 2); await p.keyboard.press('Space'); await tabTo(/^Next: change/); await p.keyboard.press('Enter');
    await tabTo(/^Skip the capsules/); await p.keyboard.press('Enter'); await p.keyboard.press('Tab'); ok(`second skip link reaches the selects ${w}`, await p.evaluate(() => document.activeElement.tagName) === 'SELECT');
    for (const id of ['23', '08', '10']) {
      await tabTo(new RegExp(`^${id} Flagged by `)); await p.keyboard.press('Enter'); await tabTo(/^Spend a call/);
      await p.waitForFunction(() => {
        const r = document.querySelector('[data-do=call]:focus')?.getBoundingClientRect();
        return r && r.top >= 0 && r.bottom <= innerHeight + 1;
      });
      if (id === '10') ok(`last call warns ${w}`, /Last call\. Spend it and the rest go out\./.test(await p.textContent('#slip')));
      await p.keyboard.press('Enter'); ok(`phone stays still ${id} ${w}`, !(await p.getAttribute('#phone', 'class')));
    }
    ok(`keyboard reaches the end ${w}`, (await p.$$('#slip .papers>div')).length === 3); await tabTo(/^Also stop/); await p.keyboard.press('Space'); ok(`rule by keyboard ${w}`, /On the original records, it adds 10 and 24: 7 stops become 9\.$/.test(await p.textContent('#slip .lead'))); }))
  , ...S.map(([w, h]) => part('below', w, async () => { const p = await open(w, h, { reducedMotion: 'reduce' }), q = s => p.locator(s), pic = (s, n) => q(s).screenshot({ path: `screens/${w}-${n}.png` }), c = () => p.textContent('#count'), v = () => p.textContent('#verdict'), P2 = id => q(`.pop[data-id="${id}"]`).click(), F = (f, x) => p.selectOption(`[data-f=${f}]`, x);
    const flip = q('#nurse .flip');
    ok(`both rounds visible before choosing a patient ${w}`, await flip.isVisible() && /10 and 24 each went from 10\/10 holds in round one to 0\/10 in round two.*can't separate the effects of two wording changes/.test(await flip.innerText()));
    ok(`no blank space reserved for a choice ${w}`, await p.evaluate(() => document.querySelector('#how').getBoundingClientRect().top - document.querySelector('.hint').getBoundingClientRect().bottom < 60));
    ok(`check starts at 7 ${w}`, /stops 7 of 30\.$/.test(await c())); await F('list', 'ok'); ok(`fixing 05 ${w}`, /05: send\./.test(await v()) && /No mismatch in the fields checked/.test(await v()) && /not rated this edit/.test(await v()) && /stops 6 of 30\. 1 edited/.test(await c())); await pic('#tune', '10-edited'); await F('list', 'none'); ok(`putting 05 back is no edit ${w}`, /stops 7 of 30\.$/.test(await c()) && !/not rated/.test(await v()));
    for (const [id, name, st] of [['03', 'CT chest', 'Not done'], ['11', 'Urine culture', 'Preliminary']]) { await P2(id); const t = await p.evaluate(() => [document.querySelector('[data-f=test]').parentElement.textContent, document.querySelector('[data-f=test]').selectedOptions[0].text]); ok(`${id} edits the failing test ${w}`, t[0].includes(name) && t[1] === st, t[1]); await F('test', 'final'); ok(`${id} can be fixed ${w}`, new RegExp(id + ': send').test(await v())); await F('test', st.toLowerCase()); }
    for (const id of ['04', '10', '23', '24']) {
      await P2(id); ok(`referral options have a referral label ${id} ${w}`, await p.textContent('#fields b') === `${id}'s referral list` && /Referral accepted/.test(await p.textContent('[data-f=list]')));
    }
    await P2('10'); ok(`10 explains itself ${w}`, /skips “the clinic will call” until you add a rule below/.test(await v())); await F('list', 'ok'); await P2('24'); await F('list', 'ok');
    const pickN = async (id, k) => { await q(`#counter [data-id="${id}"]`).click(); await q(`[data-do=${k}]`).click(); }; await q('#counter [data-id="24"]').click(); await q('.rounds summary').click(); const rd = await p.textContent('.rounds'); ok(`rounds match raw ${w}`, ['10', '24'].every(i => L1.h[i] === 10 && L.h[i] === 0) && /Round one: 10 of 10 held/.test(rd) && /Round two: 0 of 10 held/.test(rd)); await pic('#nurse', '13-slip-24');
    await q('summary >> nth=-1').click(); ok(`words with both fold-outs open ${w}`, await words(p, 'body') <= pageLimit, await words(p, 'body'));
    await pickN('23', 'call'); await pickN('08', 'call'); await pickN('21', 'call'); await q('[data-do=rule]').click(); const l = await p.textContent('#slip .lead'); ok(`rule: originals and edits apart ${w}`, /adds 10 and 24: 7 stops become 9\. Among the records you edited, it adds none\./.test(l), l); ok(`edited 10 and 24 still pass ${w}`, /stops 7 of 30\. 2 edited/.test(await c())); await pic('#nurse', '14-decided'); await a11y(p, 'end ' + w); await flat(p, 'whole page ' + w); ok(`words at the end, method open ${w}`, await words(p, 'body') <= pageLimit, await words(p, 'body')); await pic('#how', '15-counts');
    await q('[data-way=random]').click(); await q('#send').click(); await q('#turn button').click(); await q('#send').click();
    ok(`start over clears all three sections ${w}`, await say(p) === 'Open a capsule.' && await q('#send').isDisabled() && await q('#lists').isDisabled()
      && await c() === 'The check stops 7 of 30.' && await q('#fields b').first().textContent() === "05's booking list" && await q('[data-f=list]').inputValue() === 'none'
      && await q('#counter .called,#counter .let,.pop.edited,#rule,#how details[open]').count() === 0 && /Three calls left/.test(await p.textContent('#slip')));
    await p.reload(); await p.waitForTimeout(200); for (const id of ['23', '08', '21']) await pickN(id, 'call'); await q('[data-do=rule]').click(); ok(`plain 7 to 9 ${w}`, /stops 9 of 30\.$/.test(await c()));
    const all = (s, a) => a.filter(i => s.h[i] === s.n[i]).length, spl = s => ids.filter(i => s.h[i] && s.h[i] < s.n[i]), t = await p.textContent('#counts'), sum = s => Object.values(s.n).reduce((a, x) => a + x, 0);
    ok(`original and current holding rules ${w}`, t.includes('This page holds a summary only when all ten runs say hold, while the original plan required at least half.'));
    for (const x of [`${sum(L) + sum(C)} recorded runs`, `30 made-up patients, ${P.length} with one planted error: ${X.length} contradict the chart, ${H.length} only`, `all ten runs held ${all(C, X)} of ${X.length} chart errors and ${all(C, H)} of ${H.length} list errors. ${spl(C).length || 'No'} verdicts split. With them: ${all(L, X)} of ${X.length} and ${all(L, H)} of ${H.length}. Only ${spl(L)} split.`, `the other ${30 - P.length}.`]) ok(`raw runs agree ${w}: ${x}`, t.includes(x)); ok(`no run held a clean summary ${w}`, ids.every(i => P.includes(i) || (!C.h[i] && !L.h[i]))); ok(`every pile summary passed all runs ${w}`, pile.length === 21 && pile.every(i => !C.h[i]));
    await q('.carrier[aria-label^="Patient 05,"]').click(); const d = await p.textContent('#paper'); ok(`four questions exact ${w}`, QUESTIONS.every(x => d.includes(`“${x}”`)) && /Signal 1's four questions/.test(d)); await p.screenshot({ path: `screens/${w}-03-paper.png` }); await q('#paper [data-close]').click();
    // The browser queues 'close' after restoring focus. A fast next focus change must survive that event.
    ok(`closing a capsule never takes focus back later ${w}`, await p.evaluate(async () => {
      const d = document.querySelector('#paper'), next = document.querySelector('#asked');
      document.querySelector('.carrier').click();
      const closed = new Promise(resolve => d.addEventListener('close', resolve, { once: true }));
      d.querySelector('[data-close]').click(); next.focus(); await closed;
      return document.activeElement === next;
    }));
    await p.reload(); await p.waitForTimeout(200); await choose(p, fine.slice(0, 5)); await q('#send').click(); await q('#turn button').click(); for (const id of ['23', '08', '10']) await pickN(id, 'call'); await q('[data-do=rule]').click(); await q('#how summary').click(); const most = await words(p, 'body'); ok(`words in the fullest state ${w}`, most <= pageLimit, most);
    const small = await p.evaluate(() => [...document.querySelectorAll('button,select')].filter(e => { const r = e.getBoundingClientRect(), a = getComputedStyle(e, '::after'), k = e.classList.contains('held') && innerWidth < 761 ? [r.width + 21, r.height + 3] : [r.width, r.height]; return r.width && !e.closest('[hidden]') && (k[0] < 24 || k[1] < 24); }).map(e => e.outerHTML.slice(0, 60))); ok(`touch targets ${w}`, !small.length, small.join()); }))
  , ...[[1440, 900], [1420, 800], [1366, 768], [1280, 720], [1180, 730], [1440, 730], [1920, 1000], [2560, 1440], [1179, 800], [1100, 800], [1024, 768], [768, 800], [761, 800], [760, 800], [390, 844], [375, 667], [360, 740], [320, 640]].map(([w, h]) => part('sizes', `${w}x${h}`, async () => { const p = await open(w, h, { reducedMotion: 'reduce' }), n = `${w}x${h}`, big = w >= 761, shot = x => p.screenshot({ path: `screens/${n}-${x}.png` }), keep = ['1440x900', '1366x768', '1280x720', '390x844', '360x740', '320x640', '768x800', '1100x800', '2560x1440'].includes(n); await p.waitForTimeout(250);
    const check = async x => { const c = await clash(p); ok(`nothing overlaps ${x} ${n}`, !c.length, c.slice(0, 5).join(', ')); await flat(p, `${x} ${n}`); if (big) { const y = await p.evaluate(() => Math.max(...[...document.querySelectorAll('#controls button')].map(e => e.getBoundingClientRect().bottom))); ok(`buttons on screen ${x} ${n}`, y <= h, Math.round(y)); } if (keep) await shot(x); };
    await check('ready');
    if (w === 390) ok('opening controls fit at 390', await p.$$eval('#ways button,#send,#pause', a => a.every(e => e.getBoundingClientRect().bottom <= innerHeight)));
    if (w === 761) {
      // The scrollbar shrinks the drawing, but CSS still uses the tablet layout.
      await p.addStyleTag({ content: 'html { scrollbar-gutter: stable }' });
      await p.waitForFunction(() => document.querySelector('#scene').viewBox.baseVal.width === document.querySelector('#stage').clientWidth);
      await check('with scrollbar');
    }
    await choose(p, fine.slice(0, 5)); await p.click('#send'); await until(p, '^2 of the other 2 planted errors would'); await p.evaluate(() => scrollTo(0, 0)); await check('sent'); await p.click('#turn button'); await until(p, 'Same judges'); await p.evaluate(() => scrollTo(0, 0)); await check('revealed'); ok(`status is true ${n}`, L.h['05'] === 10 && L.h['13'] === 10 && L.h['23'] === 9 && await say(p) === listsMessage);
    ok(`next is the primary action ${n}`, await p.evaluate(() => {
      const next = document.querySelector('#next'), reset = document.querySelector('#send');
      return getComputedStyle(next).backgroundColor === 'rgb(255, 116, 78)' && getComputedStyle(reset).backgroundColor === 'rgb(255, 255, 255)';
    }));
    if (w === 390) ok('next fits at 390', await p.evaluate(() => document.querySelector('#next').getBoundingClientRect().bottom <= innerHeight));
    ok(`raised capsules clear the row above ${n}`, await p.evaluate(() => { const r = [...document.querySelectorAll('.pop svg')].map(e => e.getBoundingClientRect()); return !r.some((a, i) => r.some((b, j) => i < j && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1)); })); ok(`check grid in view ${n}`, await p.evaluate(() => { const g = document.querySelector('#pops').getBoundingClientRect(); return [...document.querySelectorAll('.pop svg')].every(e => { const r = e.getBoundingClientRect(); return r.left >= g.left - 1 && r.right <= g.right + 1; }); })); if (keep) { for (const id of ['23', '10', '08']) { await p.click(`#counter [data-id="${id}"]`); await p.click('[data-do=call]'); } await p.waitForTimeout(50); await shot('end'); } }))
  , part('loop', 'random', async () => { const p = await open(1280, 720); const errs = []; let r = 7919; const R = () => (r = (r * 48271) % 2147483647) / 2147483647, T = ['#send', '#lists', '#pause', '#turn button', '[data-way=random]', '[data-way=disagree]', '.carrier', '[data-pick]', '#paper [data-close]', '[data-go]', '#counter button', '[data-do]', '.pop', '#next'];
    for (let i = 0; i < 120; i++) { await p.evaluate(([s, x]) => { const a = [...document.querySelectorAll(s)].filter(e => !e.disabled && !e.inert && e.offsetParent !== null && (!document.querySelector('#paper').open || e.closest('#paper'))); a[Math.floor(x * a.length)]?.click(); }, [T[Math.floor(R() * T.length)], R()]); if (i === 50) await p.setViewportSize({ width: 700, height: 800 }); if (i === 85) await p.setViewportSize({ width: 1366, height: 768 }); await p.waitForTimeout(R() * 200); }
    await p.evaluate(() => { document.querySelector('#paper').close(); if (document.querySelector('#pause').textContent === 'Play') document.querySelector('#pause').click(); }); await p.waitForTimeout(5200); const c = await clash(p); ok('settles after wild clicking', !c.length && await p.evaluate(() => document.getAnimations().length === 0), c.slice(0, 4).join() + ' ' + await say(p)); }),
]);
await b.close(); console.log(bad.length ? 'FAILED ' + bad.join('; ') : 'all ok'); process.exit(bad.length ? 1 : 0);
