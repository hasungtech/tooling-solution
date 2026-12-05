// 브라우저 작업증명 풀이(lib/powSolve.ts) — node:crypto와 같은 해시를 내고, 풀이가 서버 검증을 통과하는지.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import { makePowHasher, sha256, solvePow } from '../lib/powSolve';

process.env.APP_SECRET = process.env.APP_SECRET || 'test-secret';

const hex = (u: Uint8Array) => Buffer.from(u).toString('hex');
const words = (H: Uint32Array) => Array.from(H, w => w.toString(16).padStart(8, '0')).join('');
const node = (b: Uint8Array) => createHash('sha256').update(b).digest('hex');

test('순수 JS SHA-256 = node:crypto (0~200바이트, 블록 경계 포함)', () => {
  for (let len = 0; len <= 200; len++) {
    const m = randomBytes(len);
    assert.equal(hex(sha256(m)), node(m), `len ${len}`);
  }
  assert.equal(hex(sha256(new TextEncoder().encode('abc'))), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
});

test('접두어 미리 압축(midstate) 해시 = 전체 해시', () => {
  for (const pl of [0, 1, 55, 56, 63, 64, 65, 119, 128, 129, 150]) {
    const prefix = randomBytes(pl);
    const h = makePowHasher(prefix);
    for (const tl of [0, 1, 4, 8, 9, 31, 32]) {
      const tail = randomBytes(tl);
      assert.equal(words(h(tail)), node(Buffer.concat([prefix, tail])), `prefix ${pl} tail ${tl}`);
    }
  }
});

test('브라우저 풀이가 서버 검증을 통과한다', async () => {
  const { issueChallenge, verifyPow } = await import('../lib/security');
  for (let i = 0; i < 5; i++) {
    const { c, bits } = issueChallenge();
    const header = await solvePow(c, bits);
    assert.equal(await verifyPow(header), true);
  }
});
