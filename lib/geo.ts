// 방문자 나라 (서버 전용) — Vercel이 넣어 주는 x-vercel-ip-country(ISO 2글자)만 쓴다. IP 주소는 저장하지 않는다.
const KO = (() => {
  try { return new Intl.DisplayNames(['ko'], { type: 'region' }); } catch { return null; }
})();

export function countryOf(req: Request): string {
  const c = (req.headers.get('x-vercel-ip-country') || '').toUpperCase();
  return /^[A-Z]{2}$/.test(c) ? c : '';
}

/** 'US' → '미국(US)', 없으면 '' */
export function countryKo(code: string): string {
  if (!code) return '';
  const name = KO?.of(code);
  return name && name !== code ? `${name}(${code})` : code;
}
