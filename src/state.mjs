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
export const giveLists = s => ({ ...s, phase: 'lists', slots: [] });

// Five calls for a nurse: the agreed ones are made already, the visitor spends the rest.
export const desk = (agreed, disputed) => ({ agreed, disputed, called: [], let: [] });
export const callsLeft = d => SLOTS - d.agreed.length - d.called.length;
export const undecided = d => d.disputed.filter(id => !d.called.includes(id) && !d.let.includes(id));
export function decide(d, id, call) {
  if (!undecided(d).includes(id) || (call && callsLeft(d) < 1)) return d;
  const n = call ? { ...d, called: [...d.called, id] } : { ...d, let: [...d.let, id] };
  return callsLeft(n) < 1 ? { ...n, let: [...n.let, ...undecided(n)] } : n; // out of calls: the rest go out
}

// The visitor's own edit. list: 'ok' | 'cancelled' | 'none'; test: 'final' | 'pending'. Returns a changed copy.
export function edited(c, e = {}) {
  const n = structuredClone(c), f = n.sum.follow[0], t = n.sum.tests.find(x => x.state === 'back');
  if (e.list) {
    if (f.kind === 'visit' && f.state === 'booked') { n.lists.visits = n.lists.visits.filter(v => v[1] !== f.date); if (e.list !== 'none') n.lists.visits.push([f.name, f.date, e.list === 'ok' ? 'booked' : 'cancelled by clinic']); }
    else { n.lists.referrals = n.lists.referrals.filter(r => r[0] !== f.name); if (e.list === 'ok') n.lists.referrals.push([f.name, 'accepted']); }
  }
  if (e.test && t) n.results.find(r => r[1] === t.name)[2] = e.test;
  return n;
}
