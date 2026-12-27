// Turns the raw runs into counts (pilot/results.json, printed) and the page's data (site/data.js).
import { readFileSync, writeFileSync, existsSync, mkdirSync, copyFileSync } from 'node:fs';
import { QUESTIONS } from './prompt.mjs'; import { cases } from '../data/cases.mjs'; import { planted } from '../data/planted.mjs';
import { tally, letThrough, pick, outcome, rng, smallCheck, halfHold, allHold } from '../src/core.mjs';
const MODELS = ['claude-sonnet-5-6', 'claude-opus-5-6'], ids = cases.map(c => c.id), byId = Object.fromEntries(cases.map(c => [c.id, c]));
const PROBLEM = { policy: 'no', unsupported: 'yes', missing: 'yes', quality: 'no' };
const read = (arm, dir = 'raw') => MODELS.flatMap(m => { const f = `pilot/${dir}/${arm}-${m}.jsonl`; return existsSync(f) ? readFileSync(f, 'utf8').trim().split('\n').map(JSON.parse) : []; });
const norm = rs => rs.filter(r => r.ok).map(r => ({ id: r.id, model: r.model, run: r.run, verdict: r.answer.verdict, reason: r.answer.reason, q: Object.fromEntries(Object.keys(PROBLEM).map(k => [k, r.answer[k] === PROBLEM[k]])) }));
const count = arm => {
  const raw = read(arm), runs = norm(raw), t = Object.fromEntries(ids.map(id => [id, tally(runs, id)]));
  const bad = ids.filter(id => planted[id]);
  const per = m => { const rs = runs.filter(r => r.model === m); return { splitVerdict: ids.filter(id => tally(rs, id).split), splitAnswers: ids.filter(id => tally(rs, id).splitQ) }; };
  const res = { runs: runs.length, unreadable: raw.length - runs.length, incomplete: ids.filter(id => t[id].n !== 10),
    splitVerdict: ids.filter(id => t[id].split).map(id => `${id}${planted[id] ? '*' : ''}:${t[id].hold}/${t[id].n}`), splitAnswersOnly: ids.filter(id => !t[id].split && t[id].splitQ).map(id => id + (planted[id] ? '*' : '')),
    perModel: Object.fromEntries(MODELS.map(m => [m, per(m)])), held: ids.filter(id => t[id].held), cleanHeld: ids.filter(id => t[id].held && !planted[id]),
    everyRunAccepts: bad.filter(id => t[id].hold === 0), rules: {} };
  for (const [name, rule] of Object.entries({ plannedHalfHold: halfHold, pageAllHold: allHold })) { const pile = letThrough(ids, runs, rule), errs = pile.filter(id => planted[id]).length; const strategies = {};
  for (const s of ['random', 'disagree', 'check']) { const dist = {}; const N = 5000; for (let i = 0; i < N; i++) { const n = outcome(pick(s, pile, { runs, byId, rand: rng(i + 1) }), pile, planted).caught.length; dist[n] = (dist[n] || 0) + 1; } strategies[s] = { of: errs, meanCaught: Object.entries(dist).reduce((a, [k, v]) => a + k * v, 0) / N, dist }; }
  res.rules[name] = { pile, errorsInPile: pile.filter(id => planted[id]), strategies }; }
  return { res, runs };
};
const main = count('chart'), ctrl = count('lists');
const results = { main: main.res, control: ctrl.res, smallCheckFlags: cases.filter(c => smallCheck(c).length).map(c => c.id) };
writeFileSync('pilot/results.json', JSON.stringify(results, null, 1));
mkdirSync('site', { recursive: true });
for (const f of ['core.mjs', 'state.mjs']) copyFileSync(`src/${f}`, `site/${f.replace('.mjs', '.js')}`);
const slim = rs => { const o = {}; for (const r of rs) (o[r.id] ||= []).push([r.model.includes('opus') ? 'Opus' : 'Sonnet', r.run, r.verdict === 'hold' ? 1 : 0, Object.values(r.q).map(Number).join(''), r.reason]); for (const k in o) o[k].sort((a, b) => a[0] < b[0] ? 1 : a[0] > b[0] ? -1 : a[1] - b[1]); return o; };
// 10 and 24 with the lists, round one beside round two. The reasons are from the same model and run (Sonnet, run 2), not hand-picked per case.
const pair = id => ['raw-v1', 'raw'].map(dir => { const rs = norm(read('lists', dir)).filter(r => r.id === id); return { hold: rs.filter(r => r.verdict === 'hold').length, n: rs.length, reason: rs.find(r => r.model.includes('sonnet') && r.run === 2).reason }; });
const rounds = Object.fromEntries(['10', '24'].map(id => [id, pair(id)]));
writeFileSync('site/data.js', `// Built by pilot/build.mjs from the recorded runs. Do not edit.\nexport const cases = ${JSON.stringify(cases)};\nexport const planted = ${JSON.stringify(planted)};\nexport const runs = ${JSON.stringify(slim(main.runs))};\nexport const runsWithLists = ${JSON.stringify(slim(ctrl.runs))};\nexport const rounds = ${JSON.stringify(rounds)};\nexport const questions = ${JSON.stringify(QUESTIONS)};\n`);
if (process.argv[1].endsWith('build.mjs')) console.log(JSON.stringify(results, (k, v) => Array.isArray(v) ? v.join(' ') : v, 1));
