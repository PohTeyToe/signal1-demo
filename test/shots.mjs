// PW=<path to playwright-core> node test/shots.mjs   Real browser check of the first screen, both sizes at once.
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)(process.env.PW);
const b = await chromium.launch({ channel: 'chrome' }), url = 'http://127.0.0.1:4173/', bad = [];
const ok = (n, v, x = '') => { if (!v) bad.push(n); console.log(v ? 'ok  ' : 'FAIL', n, x); };
await Promise.all([[1440, 900], [390, 844]].map(async ([w, h]) => {
  const open = async (o = {}) => { const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < 500, ...o }), p = await c.newPage(); p.on('pageerror', e => ok('no page error ' + w, false, e.message)); p.on('console', m => m.type() === 'error' && ok('no console error ' + w, false, m.text())); await p.goto(url); await p.evaluate(() => document.fonts.ready); return p; };
  const shot = (p, n) => p.screenshot({ path: `shots/${w}-${n}.png` });
  const say = p => p.textContent('#say'), done = p => p.waitForFunction(() => __s1.state.sent && document.querySelector('#send').textContent === 'Try again' && !/Sending/.test(document.querySelector('#say').textContent), null, { timeout: 15000 });
  await Promise.all([
    (async () => { const p = await open(); await p.waitForTimeout(2900); await shot(p, '1-moving');
      await p.click('#pause'); await p.waitForTimeout(80); const pos = () => p.evaluate(() => [...document.querySelectorAll('.carrier')].map(e => getComputedStyle(e).transform).join()); const a = await pos(); await p.waitForTimeout(500); ok(`pause freezes ${w}`, a === await pos()); await p.click('#pause');
      await done(p); await p.waitForTimeout(900); await shot(p, '2-opening-done'); ok(`opening result ${w}`, /would go out/.test(await say(p)), await say(p));
      const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); ok(`no sideways scroll ${w}`, over <= 0, over);
      const height = await p.evaluate(() => document.querySelector('footer').getBoundingClientRect().bottom); ok(`fits first screen ${w}`, height <= h, height); })(),
    (async () => { const p = await open(); await p.click('[data-way=check]'); await p.waitForTimeout(1300); await shot(p, '3-check-picked'); await p.click('#send'); await done(p); await p.waitForTimeout(500); await shot(p, '4-check-sent'); ok(`check result ${w}`, /^All 3 planted errors stopped/.test(await say(p)), await say(p)); })(),
    (async () => { const p = await open({ reducedMotion: 'reduce' }); await p.waitForTimeout(200); ok(`reduced motion still ${w}`, await p.evaluate(() => document.getAnimations().length) === 0); await shot(p, '5-reduced');
      await p.click('#send'); await p.waitForTimeout(100); const ids = await p.evaluate(() => __s1.pile.filter(x => !__s1.errors.includes(x)).slice(0, 5));
      for (const id of ids) { await p.focus(`.carrier[aria-label^="Patient ${id},"]`); await p.keyboard.press('Enter'); }
      ok(`keyboard fills five ${w}`, await p.evaluate(() => __s1.state.slots.length) === 5); await shot(p, '6-hand'); await p.focus('#send'); await p.keyboard.press('Enter'); await done(p); ok(`hand result ${w}`, /^3 of 3/.test(await say(p)), await say(p)); })(),
  ]);
}));
await b.close(); console.log(bad.length ? 'FAILED ' + bad.join('; ') : 'all ok'); process.exit(bad.length ? 1 : 0);
