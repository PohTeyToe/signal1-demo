// The page's own logic: five slots, one send. No DOM here.
export const SLOTS = 5;
export const start = () => ({ slots: [], sent: false, by: 'hand' });
export function toggle(s, id) {
  if (s.sent) return s;
  if (s.slots.includes(id)) return { ...s, by: 'hand', slots: s.slots.filter(x => x !== id) };
  if (s.slots.length >= SLOTS) return s;
  return { ...s, by: 'hand', slots: [...s.slots, id] };
}
export const fill = (ids, by) => ({ slots: ids.slice(0, SLOTS), sent: false, by });
export const send = s => ({ ...s, sent: true });
export function message(s, out, total) {
  if (!s.sent) { const left = SLOTS - s.slots.length; return left === SLOTS ? 'Pick five to review. Yellow means the ten runs split.' : left ? `Pick ${left} more to review.` : 'Five picked. Send the rest.'; }
  if (!out) return `All ${total} planted errors stopped.`;
  return `${out} of ${total} planted errors would go out unreviewed.`;
}
