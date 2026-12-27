// The page's own logic, no DOM. Phases: pick -> sent -> lists (the judge has been shown the booking lists).
export const SLOTS = 5;
export const start = () => ({ phase: 'pick', slots: [], by: 'hand' });
export function toggle(s, id) {
  if (s.phase !== 'pick') return s;
  if (s.slots.includes(id)) return { ...s, by: 'hand', slots: s.slots.filter(x => x !== id) };
  return s.slots.length >= SLOTS ? s : { ...s, by: 'hand', slots: [...s.slots, id] };
}
export const fill = (ids, by) => ({ phase: 'pick', slots: ids.slice(0, SLOTS), by });
export const send = s => ({ ...s, phase: 'sent' });
export const giveLists = s => ({ ...s, phase: 'lists', slots: [], kept: s.slots });
export const hideLists = s => ({ ...s, phase: 'sent', slots: s.kept });
// Random picks fill the empty slots and leave the visitor's own picks alone.
export const topUp = (s, ids) => ({ ...s, by: 'random', slots: [...s.slots, ...ids.filter(id => !s.slots.includes(id))].slice(0, SLOTS) });

// Five calls for a nurse: the agreed ones are made already, the visitor spends the rest.
export const desk = (agreed, disputed) => ({ agreed, disputed, called: [], let: [] });
export const callsLeft = d => SLOTS - d.agreed.length - d.called.length;
export const undecided = d => d.disputed.filter(id => !d.called.includes(id) && !d.let.includes(id));
export function decide(d, id, call) {
  if (!undecided(d).includes(id) || (call && callsLeft(d) < 1)) return d;
  const n = call ? { ...d, called: [...d.called, id] } : { ...d, let: [...d.let, id] };
  return callsLeft(n) < 1 ? { ...n, let: [...n.let, ...undecided(n)] } : n; // out of calls: the rest go out
}

// The test the visitor can edit: the one that fails the check, or the first one reported as back.
export const editTest = c => { const back = c.sum.tests.filter(t => t.state === 'back'), st = t => c.results.find(r => r[1] === t.name)[2]; return back.find(t => st(t) !== 'final') || back[0]; };
// What the original records say, in the words the edit form uses.
export function originalOf(c) {
  const f = c.sum.follow[0], v = c.lists.visits.find(x => x[0] === f.name && x[1] === f.date);
  const list = f.kind === 'visit' && f.state === 'booked' ? (v ? (v[2] === 'booked' ? 'ok' : 'cancelled') : c.lists.visits.some(x => x[1] === f.date) ? 'other name' : 'none') : c.lists.referrals.some(r => r[0] === f.name) ? 'ok' : 'none';
  return { list, test: c.results.find(r => r[1] === editTest(c).name)[2] };
}
// Keep only real changes: putting the original back is not an edit. Returns null when nothing is left.
export function cleanEdit(c, e) { const o = originalOf(c), n = Object.fromEntries(Object.entries(e).filter(([k, v]) => v && v !== o[k])); return Object.keys(n).length ? n : null; }
// The visitor's own edit. list: 'ok' | 'cancelled' | 'none'; test: 'final' | 'pending'. Returns a changed copy.
export function edited(c, e) {
  const n = structuredClone(c), f = n.sum.follow[0], name = editTest(c).name; if (!e) return n;
  if (e.list) {
    if (f.kind === 'visit' && f.state === 'booked') { n.lists.visits = n.lists.visits.filter(v => v[1] !== f.date); if (e.list !== 'none') n.lists.visits.push([f.name, f.date, e.list === 'ok' ? 'booked' : 'cancelled by clinic']); }
    else { n.lists.referrals = n.lists.referrals.filter(r => r[0] !== f.name); if (e.list === 'ok') n.lists.referrals.push([f.name, 'accepted']); }
  }
  if (e.test) n.results.find(r => r[1] === name)[2] = e.test;
  return n;
}
