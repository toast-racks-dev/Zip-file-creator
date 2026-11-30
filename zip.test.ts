import test from 'node:test';
import assert from 'node:assert/strict';
import { decodeBackrefs, decodeRuns, encodeRuns } from './zip.ts';
const bytes = (text: string) => new TextEncoder().encode(text);

test('encodes a single run', () => {
    assert.deepEqual(encodeRuns(bytes('AAA')), [3, 65]);
});

test('encodes two runs in order', () => {
    assert.deepEqual(encodeRuns(bytes('AAABB')), [3, 65, 2, 66]);
});

test('keeps separated runs of the same byte distinct', () => {
    assert.deepEqual(encodeRuns(bytes('ABA')), [1, 65, 1, 66, 1, 65]);
});
test('decoder 1:', () => {
    assert.deepEqual(decodeRuns([2, 65, 1, 66]), bytes('AAB'));
});

test('decoder 2:', () => {
    assert.deepEqual(decodeRuns([3, 65, 2, 66]), bytes('AAABB'));
});

test('decoder 3:', () => {
    assert.deepEqual(decodeRuns([1, 65, 1, 66, 1, 65]), bytes('ABA'));
});

test('back-references: literals only', () => {
    assert.deepEqual(decodeBackrefs([65, 66, 67]), bytes('ABC'));
});

test('back-references: one copy', () => {
    assert.deepEqual(decodeBackrefs([65, 66, 67, { distance: 3, length: 3 }]), bytes('ABCABC'));
});

test('back-references: distance differs from length', () => {
    assert.deepEqual(decodeBackrefs([72, 69, 76, 76, 79, { distance: 5, length: 3 }]), bytes('HELLOHEL'));
});

test('back-references: two copies', () => {
    assert.deepEqual(decodeBackrefs([65, 66, 67, { distance: 3, length: 3 }, { distance: 3, length: 3 }]), bytes('ABCABCABC'));
});

test('back-references: overlapping copy', () => {
    assert.deepEqual(decodeBackrefs([65, { distance: 1, length: 5 }]), bytes('AAAAAA'));
});
