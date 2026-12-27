// PW=<path to playwright-core> node test/shots.mjs   Walks the real page at both sizes. Screenshots go to screens/.
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)(process.env.PW);
const b = await chromium.launch({ channel: 'chrome' }), url = 'http://127.0.0.1:4173/', bad = [];
const ok = (n, v, x = '') => { if (!v) bad.push(n); console.log(v ? 'ok  ' : 'FAIL', n, x); };
const part = (n, f) => f().catch(e => ok(n, false, e.message.split('\n').slice(0, 3).join(' ')));
await Promise.all([[1440, 900], [390, 844]].map(async ([w, h]) => {
  const open = async (o = {}) => { const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < 500, ...o }), p = await c.newPage(); p.setDefaultTimeout(12000); p.on('pageerror', e => ok('no page error ' + w, false, e.message)); p.on('console', m => m.type() === 'error' && ok('no console error ' + w, false, m.text())); await p.goto(url); await p.evaluate(() => document.fonts.ready); return p; };
  const shot = (p, n) => p.screenshot({ path: `screens/${w}-${n}.png` }), say = p => p.textContent('#say');
  const until = (p, re) => p.waitForFunction(r => new RegExp(r).test(document.querySelector('#say').textContent), re);
  const flat = async (p, n) => ok(`no sideways scroll ${n} ${w}`, await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.body.scrollWidth <= innerWidth));
  await Promise.all([
    part(`play ${w}`, async () => { const p = await open(); await p.waitForTimeout(1700); await shot(p, '01-opening');
      await p.click('#pause'); await p.waitForTimeout(80); const pos = () => p.evaluate(() => [...document.querySelectorAll('.carrier')].map(e => getComputedStyle(e).transform).join()); const a = await pos(); await p.waitForTimeout(400); ok(`pause freezes ${w}`, a === await pos()); await p.click('#pause');
      await until(p, 'Open a capsule'); await shot(p, '02-ready'); await flat(p, 'first');
      const foot = await p.evaluate(() => document.querySelector('#pause').getBoundingClientRect().bottom); ok(`actions fit first screen ${w}`, foot <= h, foot);
      await p.click('.carrier[aria-label^="Patient 05,"]'); await p.waitForTimeout(150); await shot(p, '03-paper'); ok(`lists stay hidden in the paper ${w}`, /Hidden from you and the judge/.test(await p.textContent('#paper'))); await p.click('[data-pick]'); await until(p, 'four more');
      await p.click('[data-way=random]'); await until(p, 'Five picked'); await p.waitForTimeout(900);
      await p.click('[data-way=disagree]'); await p.waitForTimeout(700); ok(`unsure ${w}`, /Nowhere|Five/.test(await say(p)), await say(p));
      const fine = await p.evaluate(() => __s1.pile.filter(x => !__s1.errors.includes(x)).slice(0, 5));
      for (const id of fine) { await p.click(`.carrier[aria-label^="Patient ${id},"]`); await p.click('[data-pick]'); }
      await p.waitForTimeout(600); await shot(p, '04-picked'); await p.click('#send'); await p.waitForTimeout(1500); await shot(p, '05-sending'); await until(p, 'would go out unreviewed'); await p.waitForTimeout(900); await shot(p, '06-out'); ok(`loss ${w}`, /^3 of 3/.test(await say(p)));
      await p.click('#turn button'); await p.waitForTimeout(1300); await shot(p, '07-rereading'); await until(p, 'Same judge'); await p.waitForTimeout(900); await shot(p, '08-lists'); await flat(p, 'lists'); ok(`lists result matches the runs ${w}`, /10 of 10 runs hold 05, 10 of 10 runs hold 13, 9 of 10 runs hold 23/.test(await say(p)), await say(p)); }),
    part(`keyboard ${w}`, async () => { const p = await open({ reducedMotion: 'reduce' }); await p.waitForTimeout(200); ok(`reduced motion still ${w}`, await p.evaluate(() => document.getAnimations().length) === 0);
      const ids = await p.evaluate(() => [...__s1.errors, ...__s1.pile.filter(x => !__s1.errors.includes(x))].slice(0, 5));
      for (const id of ids) { await p.focus(`.carrier[aria-label^="Patient ${id},"]`); await p.keyboard.press('Enter'); await p.focus('[data-pick]'); await p.keyboard.press('Enter'); }
      await p.focus('#send'); await p.keyboard.press('Enter'); await until(p, 'You caught all'); ok(`keyboard win ${w}`, true); await shot(p, '09-win');
      await p.focus('#lists'); await p.keyboard.press('Space'); await until(p, 'Same judge'); ok(`switch by keyboard ${w}`, await p.getAttribute('#lists', 'aria-checked') === 'true');
      await p.keyboard.press('Space'); await until(p, 'Open a capsule'); ok(`switch off again ${w}`, true); }),
    part(`below ${w}`, async () => { const p = await open({ reducedMotion: 'reduce' }), q = s => p.locator(s), pic = (s, n) => q(s).screenshot({ path: `screens/${w}-${n}.png` });
      const four = await p.evaluate(() => [...__s1.judgeOnly, ...__s1.checkOnly]); await q(`#ward [data-id="${four[0]}"]`).click(); await pic('#nurse', '10-nurse'); await q('[data-do=call]').click(); await p.waitForTimeout(100); await pic('#nurse', '11-call');
      for (const id of four.slice(1)) { await q(`#ward [data-id="${id}"]`).click(); if (await q('[data-do=let]').count()) await q('[data-do=let]').click(); } await pic('#nurse', '12-decided'); ok(`nurse finishes ${w}`, await q('[data-do=again]').count() === 1);
      const c = () => p.textContent('#count'); ok(`check starts at 7 ${w}`, /stops 7 of 30/.test(await c())); await q('[data-rule=aliases]').click(); ok(`names rule ${w}`, /stops 5 of 30/.test(await c())); await q('[data-rule=referrals]').click(); ok(`referral rule ${w}`, /stops 7 of 30/.test(await c()));
      await p.selectOption('[data-f=list]', 'cancelled'); ok(`edit list ${w}`, /stops 8 of 30/.test(await c()) && /not rated this edit/.test(await p.textContent('#verdict')), await p.textContent('#verdict')); await pic('#tune', '13-tune');
      await p.selectOption('[data-f=list]', 'ok'); await p.selectOption('[data-f=test]', 'pending'); ok(`edit chart ${w}`, /01: stop/.test(await p.textContent('#verdict'))); await q('.pop[data-id="05"]').click(); await p.selectOption('[data-f=list]', 'ok'); ok(`fixing 05 sends it ${w}`, /05: send/.test(await p.textContent('#verdict')));
      await flat(p, 'whole page'); const words = await p.evaluate(() => { const n = s => s.trim().split(/\s+/).length, x = document.body.cloneNode(true); x.querySelectorAll('svg,script,details,dialog,option,[hidden]').forEach(e => e.remove()); return [n(document.querySelector('#station').innerText), n([...x.querySelectorAll('*')].flatMap(e => [...e.childNodes]).filter(t => t.nodeType === 3).map(t => t.data).join(' '))]; }); ok(`under 500 words ${w}`, words[1] < 500, `first screen ${words[0]}, page ${words[1]}`);
      const small = await p.evaluate(() => [...document.querySelectorAll('button,select')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.width < 20 || r.height < 24); }).length); ok(`targets ${w}`, small === 0, small);
      await q('summary').click(); await pic('#how', '14-counts'); }),
  ]);
}));
await b.close(); console.log(bad.length ? 'FAILED ' + bad.join('; ') : 'all ok'); process.exit(bad.length ? 1 : 0);
