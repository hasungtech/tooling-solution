// 작업증명 풀이 — 순수 자바스크립트 SHA-256 (브라우저·Node 공용, 의존성 없음).
//
// 왜 crypto.subtle이 아닌가: crypto.subtle.digest는 호출마다 비동기 왕복이라 평균 1.6만 번 부르면
// 문의를 보내기까지 1~15초가 걸렸다(2026-10-28 헤드리스 브라우저 측정 — 서버 응답은 0.1초).
// 같은 계산을 동기 함수로 하면 데스크톱 수십 ms · 휴대폰 수백 ms. 서버 검증(lib/security.ts, node:crypto)은 그대로다.
//
// 해시 입력은 "<챌린지>:<nonce>" — 챌린지 부분의 꽉 찬 64바이트 블록은 한 번만 압축해 두고(midstate)
// 매 시도마다 나머지 + nonce만 압축한다 (시도당 압축 1~2회).

const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);
const H0 = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];

const W = new Uint32Array(64);

/** 64바이트 블록 하나를 상태 H에 압축 (FIPS 180-4) */
function compress(H: Uint32Array, data: Uint8Array, off: number): void {
  for (let i = 0; i < 16; i++) {
    const j = off + i * 4;
    W[i] = (data[j] << 24) | (data[j + 1] << 16) | (data[j + 2] << 8) | data[j + 3];
  }
  for (let i = 16; i < 64; i++) {
    const a = W[i - 15];
    const b = W[i - 2];
    const s0 = ((a >>> 7) | (a << 25)) ^ ((a >>> 18) | (a << 14)) ^ (a >>> 3);
    const s1 = ((b >>> 17) | (b << 15)) ^ ((b >>> 19) | (b << 13)) ^ (b >>> 10);
    W[i] = (W[i - 16] + s0 + W[i - 7] + s1) | 0;
  }
  let a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
  for (let i = 0; i < 64; i++) {
    const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
    const t1 = (h + S1 + ((e & f) ^ (~e & g)) + K[i] + W[i]) | 0;
    const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
    const t2 = (S0 + ((a & b) ^ (a & c) ^ (b & c))) | 0;
    h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
  }
  H[0] += a; H[1] += b; H[2] += c; H[3] += d; H[4] += e; H[5] += f; H[6] += g; H[7] += h;
}

/** 메시지 길이(바이트)를 비트 수 64비트 빅엔디언으로 블록 끝에 쓴다 */
function writeLength(buf: Uint8Array, end: number, bytes: number): void {
  const bits = bytes * 8;
  const hi = Math.floor(bits / 0x100000000);
  const lo = bits >>> 0;
  buf[end - 8] = hi >>> 24; buf[end - 7] = (hi >>> 16) & 0xff; buf[end - 6] = (hi >>> 8) & 0xff; buf[end - 5] = hi & 0xff;
  buf[end - 4] = lo >>> 24; buf[end - 3] = (lo >>> 16) & 0xff; buf[end - 2] = (lo >>> 8) & 0xff; buf[end - 1] = lo & 0xff;
}

/** 일반 SHA-256 — 테스트·검증용 */
export function sha256(msg: Uint8Array): Uint8Array {
  const total = Math.ceil((msg.length + 9) / 64) * 64;
  const buf = new Uint8Array(total);
  buf.set(msg);
  buf[msg.length] = 0x80;
  writeLength(buf, total, msg.length);
  const H = new Uint32Array(H0);
  for (let off = 0; off < total; off += 64) compress(H, buf, off);
  const out = new Uint8Array(32);
  for (let i = 0; i < 8; i++) {
    out[i * 4] = H[i] >>> 24; out[i * 4 + 1] = (H[i] >>> 16) & 0xff; out[i * 4 + 2] = (H[i] >>> 8) & 0xff; out[i * 4 + 3] = H[i] & 0xff;
  }
  return out;
}

/**
 * 고정 접두어 + 짧은 꼬리(최대 32바이트)의 SHA-256을 빠르게 — 접두어의 꽉 찬 블록은 미리 압축해 둔다.
 * 돌려받는 함수는 해시 상태(8개 32비트 워드, 빅엔디언 순서)를 반환한다. 다음 호출이 같은 배열을 덮어쓴다.
 */
export function makePowHasher(prefix: Uint8Array): (tail: Uint8Array) => Uint32Array {
  const full = prefix.length - (prefix.length % 64);
  const mid = new Uint32Array(H0);
  for (let off = 0; off < full; off += 64) compress(mid, prefix, off);
  const rest = prefix.slice(full);
  const buf = new Uint8Array(128); // 나머지(<64) + 꼬리(≤32) + 패딩(9) ≤ 104 → 최대 2블록
  const H = new Uint32Array(8);
  return tail => {
    if (tail.length > 32) throw new Error('tail too long');
    const len = rest.length + tail.length;
    const end = len + 9 <= 64 ? 64 : 128;
    buf.fill(0);
    buf.set(rest, 0);
    buf.set(tail, rest.length);
    buf[len] = 0x80;
    writeLength(buf, end, prefix.length + tail.length);
    H.set(mid);
    compress(H, buf, 0);
    if (end === 128) compress(H, buf, 64);
    return H;
  };
}

/** 해시 상태 워드의 앞쪽 0비트 수 */
function zeroBits(H: Uint32Array): number {
  let n = 0;
  for (let i = 0; i < 8; i++) {
    if (H[i] === 0) { n += 32; continue; }
    return n + Math.clz32(H[i]);
  }
  return n;
}

/** 화면을 막지 않게 잠깐 양보 — 백그라운드 탭에서도 느려지지 않는 MessageChannel 우선 */
function yieldNow(): Promise<void> {
  if (typeof MessageChannel === 'undefined') return new Promise(r => setTimeout(r, 0));
  return new Promise(r => {
    const ch = new MessageChannel();
    ch.port1.onmessage = () => { ch.port1.close(); r(); };
    ch.port2.postMessage(0);
  });
}

/**
 * "<c>:<nonce>"의 SHA-256 앞자리 0비트가 bits 이상인 nonce를 찾아 "<c>.<nonce>"로 돌려준다
 * (서버 lib/security.ts verifyPow와 같은 규칙 — nonce는 0부터 센 36진수).
 */
export async function solvePow(c: string, bits: number, chunk = 4096): Promise<string> {
  const hash = makePowHasher(new TextEncoder().encode(`${c}:`));
  const nb = new Uint8Array(16);
  for (let n = 0; ; ) {
    for (const stop = n + chunk; n < stop; n++) {
      const s = n.toString(36);
      for (let i = 0; i < s.length; i++) nb[i] = s.charCodeAt(i);
      if (zeroBits(hash(nb.subarray(0, s.length))) >= bits) return `${c}.${s}`;
    }
    await yieldNow();
  }
}
