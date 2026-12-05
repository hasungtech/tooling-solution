// 고객이 쓴 글의 언어 추정 — 다른 언어 화면에서 자기 말로 쓰면 그 언어 사이트로 옮겨 주기 위해 (2026-11-29 대표 요청).
// 확실할 때만 답한다: 문자 체계가 분명하거나(한글·가나·한자·아랍·데바나가리·태국·키릴),
// 라틴 문자면 그 언어에만 있는 낱말이 2개 이상일 때. 품번·치수만 쓴 글(«AS568-214 FKM 100»)은 null.
import type { Lang } from './i18n';

const count = (s: string, re: RegExp) => (s.match(re) ?? []).length;

/** 번체에만 쓰는 흔한 글자 — 이것이 보이면 zh-tw */
const TRAD = /[們這個來說時為請與廠價錢發貨數規質線圓環聯絡謝應該還沒過們橡膠尺寸壓溫]/g;
const SIMP = /[们这个来说时为请与厂价钱发货数规质线圆环联络谢应该还没过橡胶压温]/g;

/** 라틴 문자 언어 — 그 언어에서만 흔한 기능어·업무 낱말 (소문자, 낱말 경계로 센다) */
const LATIN: [Lang, string[]][] = [
  ['de', ['und', 'ich', 'nicht', 'wir', 'brauchen', 'bitte', 'für', 'mit', 'der', 'die', 'das', 'ist', 'stück', 'angebot', 'werkstoff', 'können', 'haben', 'eine', 'einen']],
  ['es', ['necesito', 'necesitamos', 'para', 'por', 'favor', 'cotización', 'piezas', 'con', 'que', 'los', 'las', 'una', 'gracias', 'hola', 'tienen', 'cuánto', 'precio', 'juntas']],
  ['fr', ['nous', 'besoin', 'avons', 'pour', 'avec', 'des', 'les', 'une', 'pièces', 'devis', 'merci', 'bonjour', 'joint', 'joints', 'est', 'pouvez', 'vous', 'sont']],
  ['pt', ['preciso', 'precisamos', 'para', 'com', 'não', 'uma', 'peças', 'orçamento', 'obrigado', 'olá', 'vocês', 'são', 'anéis', 'cotação', 'gostaria']],
  ['it', ['abbiamo', 'bisogno', 'per', 'con', 'della', 'delle', 'grazie', 'buongiorno', 'pezzi', 'preventivo', 'sono', 'vorrei', 'guarnizioni', 'anelli', 'quanto', 'non']],
  ['pl', ['potrzebujemy', 'potrzebuję', 'proszę', 'dla', 'oraz', 'jest', 'sztuk', 'oferta', 'ofertę', 'dziękuję', 'dzień', 'dobry', 'pierścienie', 'uszczelki', 'cena', 'czy']],
  ['tr', ['ihtiyacımız', 'ihtiyacım', 'için', 'adet', 'teklif', 'lütfen', 'teşekkürler', 'merhaba', 've', 'bir', 'fiyat', 'conta', 'oringler', 'var', 'mı', 'mi']],
  ['id', ['kami', 'butuh', 'membutuhkan', 'untuk', 'dengan', 'dan', 'yang', 'harga', 'penawaran', 'terima', 'kasih', 'tolong', 'buah', 'apakah', 'bisa', 'ini']],
  ['en', ['we', 'need', 'the', 'for', 'and', 'please', 'with', 'quote', 'pcs', 'pieces', 'thanks', 'hello', 'our', 'is', 'are', 'can', 'you', 'what', 'which', 'how']],
];

export function detectLang(text: string, current?: Lang): Lang | null {
  const s = text.normalize('NFC');
  const letters = count(s, /\p{L}/gu);
  if (letters < 4) return null;
  // 문자 체계가 분명한 언어 — 글자 수 비율로
  const share = (re: RegExp) => count(s, re) / letters;
  if (share(/\p{Script=Hangul}/gu) > 0.3) return 'ko';
  if (share(/[\p{Script=Hiragana}\p{Script=Katakana}]/gu) > 0.15) return 'ja';
  if (share(/\p{Script=Han}/gu) > 0.3) {
    const t = count(s, TRAD), sm = count(s, SIMP);
    if (t > sm) return 'zh-tw';
    if (sm > t) return 'zh';
    return current === 'zh-tw' ? 'zh-tw' : 'zh';
  }
  if (share(/\p{Script=Arabic}/gu) > 0.3) return 'ar';
  if (share(/\p{Script=Devanagari}/gu) > 0.3) return 'hi';
  if (share(/\p{Script=Thai}/gu) > 0.3) return 'th';
  if (share(/\p{Script=Cyrillic}/gu) > 0.3) return 'ru';
  if (share(/\p{Script=Latin}/gu) < 0.6) return null;
  // 베트남어 — 다른 라틴 언어에 없는 성조 글자
  if (count(s, /[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/giu) >= 3) return 'vi';
  const words = s.toLowerCase().match(/\p{L}+/gu) ?? [];
  if (words.length < 3) return null;
  let best: Lang | null = null, top = 0, second = 0;
  for (const [lang, list] of LATIN) {
    const set = new Set(list);
    const n = words.filter(w => set.has(w)).length;
    if (n > top) { second = top; top = n; best = lang; } else if (n > second) second = n;
  }
  // 두 낱말 이상, 그리고 둘째 후보보다 확실히 앞설 때만
  return top >= 2 && top > second ? best : null;
}
