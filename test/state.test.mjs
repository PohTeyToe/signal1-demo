import test from 'node:test'; import assert from 'node:assert/strict';
import { start, toggle, fill, send, message } from '../src/state.mjs';
test('five slots, never six, and picks can be undone', () => { let s = start(); for (const id of ['1', '2', '3', '4', '5', '6']) s = toggle(s, id); assert.deepEqual(s.slots, ['1', '2', '3', '4', '5']); assert.deepEqual(toggle(s, '2').slots, ['1', '3', '4', '5']); });
test('nothing changes after sending', () => { const s = send(fill(['1', '2', '3', '4', '5', '6'], 'random')); assert.equal(s.slots.length, 5); assert.equal(toggle(s, '9'), s); });
test('messages', () => { assert.equal(message(start(), 3, 3), 'Pick 5 more to review.'); assert.match(message(send(start()), 2, 3), /^2 of 3 planted errors would go out unreviewed/); assert.match(message(send(start()), 0, 3), /^All 3/); });
