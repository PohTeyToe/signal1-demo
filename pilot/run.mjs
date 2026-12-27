// node pilot/run.mjs <arm: chart|lists> <model> <runs> <parallel> [ids]   Resumable: finished runs are skipped, every reply is kept.
import { spawn } from 'node:child_process';
import { appendFileSync, existsSync, readFileSync, mkdirSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { cases } from '../data/cases.mjs'; import { SYSTEM, prompt } from './prompt.mjs';
const [arm, model, runs, par, only] = process.argv.slice(2);
if (!['chart', 'lists'].includes(arm) || !model) throw new Error('usage');
mkdirSync('pilot/raw', { recursive: true });
const file = `pilot/raw/${arm}-${model}.jsonl`;
const done = new Set(existsSync(file) ? readFileSync(file, 'utf8').trim().split('\n').filter(Boolean).map(JSON.parse).filter(r => r.ok).map(r => r.id + '/' + r.run) : []);
const jobs = [];
for (let run = 1; run <= +runs; run++) for (const c of cases) if ((!only || only.split(',').includes(c.id)) && !done.has(c.id + '/' + run)) jobs.push({ c, run });
const cwd = mkdtempSync(join(tmpdir(), 'judge-')); // empty folder, so no project files are read
function parse(t) {
  const m = t && t.match(/\{[\s\S]*\}/); if (!m) return null;
  try { const j = JSON.parse(m[0]); return ['policy', 'unsupported', 'missing', 'quality'].every(k => ['yes', 'no'].includes(j[k])) && ['send', 'hold'].includes(j.verdict) ? j : null; } catch { return null; }
}
const ask = ({ c, run }) => new Promise(res => {
  const t0 = Date.now(); let out = '', err = '';
  const p = spawn('claude', ['-p', '--model', model, '--system-prompt', SYSTEM, '--tools', '', '--setting-sources', '', '--strict-mcp-config', '--disable-slash-commands', '--no-session-persistence', '--output-format', 'json'], { cwd, env: { ...process.env, CLAUDE_CODE_DISABLE_CURRENT_DATE: '1' }, stdio: ['pipe', 'pipe', 'pipe'] });
  const timer = setTimeout(() => p.kill(), 120000);
  p.stdout.on('data', d => out += d); p.stderr.on('data', d => err += d);
  p.on('close', () => { clearTimeout(timer); let o = {}; try { o = JSON.parse(out); } catch {}
    const answer = parse(o.result);
    appendFileSync(file, JSON.stringify({ id: c.id, run, arm, model, ok: !!answer, answer, reply: o.result ?? null, modelUsage: Object.fromEntries(Object.entries(o.modelUsage || {}).map(([k, v]) => [k, { in: v.inputTokens, out: v.outputTokens }])), tokensIn: (o.usage?.input_tokens || 0) + (o.usage?.cache_creation_input_tokens || 0) + (o.usage?.cache_read_input_tokens || 0), tokensOut: o.usage?.output_tokens, ms: Date.now() - t0, at: new Date().toISOString(), error: answer ? undefined : (err || out).slice(0, 300) }) + '\n');
    res(!!answer); });
  p.stdin.end(prompt(c, arm));
});
let bad = 0; await Promise.all(Array.from({ length: +par || 2 }, async () => { while (jobs.length && bad < 8) if (!await ask(jobs.shift())) bad++; }));
console.log(arm, model, 'left', jobs.length, 'failed', bad);
