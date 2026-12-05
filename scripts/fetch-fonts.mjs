// 웹 글꼴 내려받기 — 한 번 실행해 결과물을 저장소에 커밋한다.
//
//   node scripts/fetch-fonts.mjs
//
// 결과: public/fonts/<글꼴>/<버전>/*.woff2 · public/fonts/<글꼴>/OFL.txt(라이선스) · app/fonts.css · app/fonts-preload.ts
//
// 왜 빌드 때 받지 않나: next/font/google은 빌드마다 Google에서 글꼴을 받는데, Google이 가끔 확장자 없는 주소를
// 돌려주면 Next.js 글꼴 로더가 빌드를 깨뜨린다(2026-10-28 GitHub Actions에서 실제 발생 — 같은 코드가 1분 뒤엔 통과).
// 파일을 저장소에 두면 빌드가 외부 네트워크에 의존하지 않는다. 방문자 브라우저는 계속 우리 도메인에서만 받는다.
//
// 글꼴을 바꾸려면 아래 FONTS를 고치고 다시 실행한다. Google이 예상과 다른 주소를 주면 멈추고 알린다(조용히 깨지지 않게).

import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT_DIR = path.join(ROOT, 'public', 'fonts');
// woff2를 돌려받는 브라우저 식별자 (next/font가 쓰던 값과 같다)
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/104.0.0.0 Safari/537.36';

/**
 * family — CSS font-family 이름 · query — Google Fonts css2 질의 · subsets — 받을 문자 구간 · cssVar — globals.css가 쓰는 변수
 * slug — Google 글꼴 저장소(github.com/google/fonts/ofl/<slug>)의 폴더 이름 (라이선스 파일)
 */
const FONTS = [
  { family: 'Barlow', slug: 'barlow', query: 'Barlow:wght@400;500;600;700', subsets: ['latin', 'latin-ext', 'vietnamese'], cssVar: '--font-barlow' },
  { family: 'Barlow Condensed', slug: 'barlowcondensed', query: 'Barlow+Condensed:wght@400;500;600;700', subsets: ['latin', 'latin-ext', 'vietnamese'], cssVar: '--font-barlow-cond' },
  // 로고(Tooling Solution)는 라틴 문자뿐
  { family: 'Ms Madi', slug: 'msmadi', query: 'Ms+Madi', subsets: ['latin'], cssVar: '--font-logo' },
  // 러시아어(키릴) · 힌디어(데바나가리) · 그리스 문자 기호
  { family: 'Noto Sans', slug: 'notosans', query: 'Noto+Sans:wght@400;500;600;700', subsets: ['cyrillic-ext', 'cyrillic', 'greek', 'devanagari'], cssVar: '--font-noto' },
  { family: 'Noto Sans Arabic', slug: 'notosansarabic', query: 'Noto+Sans+Arabic:wght@400;500;600;700', subsets: ['arabic'], cssVar: '--font-arabic' },
  { family: 'Noto Sans Thai', slug: 'notosansthai', query: 'Noto+Sans+Thai:wght@400;500;600;700', subsets: ['thai'], cssVar: '--font-thai' },
];

/** 첫 화면에 바로 쓰이는 파일만 미리 받는다 — 본문(Barlow 400) · 제목(Barlow Condensed 600) · 로고 */
const PRELOAD = [
  { family: 'Barlow', weight: '400', subset: 'latin' },
  { family: 'Barlow Condensed', weight: '600', subset: 'latin' },
  { family: 'Ms Madi', weight: '400', subset: 'latin' },
];

async function get(url, as = 'text') {
  const res = await fetch(url, { headers: { 'user-agent': UA } });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return as === 'buffer' ? Buffer.from(await res.arrayBuffer()) : res.text();
}

/** Google css2 응답을 @font-face 블록으로 — 각 블록 앞의 주석이 문자 구간 이름이다 (예: latin-ext) */
function parseCss(css, family) {
  const faces = [];
  for (const m of css.matchAll(/\/\*\s*([\w-]+)\s*\*\/\s*@font-face\s*\{([^}]*)\}/g)) {
    const body = m[2];
    const prop = name => body.match(new RegExp(`${name}:\\s*([^;]+);`))?.[1].trim();
    const url = body.match(/src:\s*url\(([^)]+)\)/)?.[1];
    if (!url) throw new Error(`${family}: src 없음`);
    faces.push({
      subset: m[1],
      style: prop('font-style') ?? 'normal',
      weight: prop('font-weight') ?? '400',
      stretch: prop('font-stretch'),
      url,
      range: prop('unicode-range'),
    });
  }
  if (!faces.length) throw new Error(`${family}: @font-face를 찾지 못함 — Google 응답 형식 확인`);
  return faces;
}

async function main() {
  await rm(OUT_DIR, { recursive: true, force: true });
  const rules = [];
  const preload = [];
  const files = new Map(); // google url → 우리 경로
  let bytes = 0;

  for (const f of FONTS) {
    const css = await get(`https://fonts.googleapis.com/css2?family=${f.query}&display=swap`);
    const faces = parseCss(css, f.family).filter(x => f.subsets.includes(x.subset));
    const missing = f.subsets.filter(s => !faces.some(x => x.subset === s));
    if (missing.length) throw new Error(`${f.family}: 문자 구간 없음 — ${missing.join(', ')}`);

    let familyDir = '';
    for (const face of faces) {
      // 예상 주소: https://fonts.gstatic.com/s/<글꼴>/<버전>/<파일>.woff2 — 다르면 멈춘다
      const u = new URL(face.url);
      const parts = u.pathname.match(/^\/s\/([a-z0-9]+)\/(v\d+)\/([\w-]+\.woff2)$/);
      if (u.hostname !== 'fonts.gstatic.com' || u.search || !parts) {
        throw new Error(`${f.family} ${face.subset} ${face.weight}: 예상과 다른 글꼴 주소 — ${face.url}`);
      }
      familyDir = parts[1];
      let local = files.get(face.url);
      if (!local) {
        local = `/fonts/${parts[1]}/${parts[2]}/${parts[3]}`;
        const buf = await get(face.url, 'buffer');
        // woff2 시그니처(wOF2) 확인 — HTML 오류 페이지 등을 글꼴로 저장하지 않게
        if (buf.subarray(0, 4).toString('latin1') !== 'wOF2') throw new Error(`woff2 아님: ${face.url}`);
        const dest = path.join(ROOT, 'public', local);
        await mkdir(path.dirname(dest), { recursive: true });
        await writeFile(dest, buf);
        files.set(face.url, local);
        bytes += buf.length;
      }
      rules.push(
        `/* ${f.family} · ${face.subset} · ${face.weight} */\n@font-face {\n` +
          `  font-family: '${f.family}';\n  font-style: ${face.style};\n  font-weight: ${face.weight};\n` +
          (face.stretch ? `  font-stretch: ${face.stretch};\n` : '') +
          `  font-display: swap;\n  src: url(${local}) format('woff2');\n` +
          (face.range ? `  unicode-range: ${face.range};\n` : '') +
          `}`
      );
      if (PRELOAD.some(p => p.family === f.family && p.weight === face.weight && p.subset === face.subset)) preload.push(local);
    }

    // 라이선스 (SIL Open Font License 1.1 — 글꼴 파일과 함께 배포)
    const ofl = await get(`https://raw.githubusercontent.com/google/fonts/main/ofl/${f.slug}/OFL.txt`);
    if (!/Open Font License/i.test(ofl)) throw new Error(`${f.family}: OFL.txt 형식 확인`);
    await writeFile(path.join(OUT_DIR, familyDir, 'OFL.txt'), ofl);
  }

  if (preload.length !== PRELOAD.length) throw new Error(`미리 받을 파일 ${PRELOAD.length}개 중 ${preload.length}개만 찾음`);

  const today = new Date().toISOString().slice(0, 10);
  const header =
    `/* 자동 생성 — scripts/fetch-fonts.mjs (${today}). 손으로 고치지 말고 스크립트를 다시 실행한다.\n` +
    `   글꼴 파일은 public/fonts/ (우리 도메인에서 서빙 — 방문자는 Google에 접속하지 않는다).\n` +
    `   라이선스: SIL Open Font License 1.1 — public/fonts/<글꼴>/OFL.txt */\n\n`;
  const vars = `:root {\n${FONTS.map(f => `  ${f.cssVar}: '${f.family}';`).join('\n')}\n}\n`;
  await writeFile(path.join(ROOT, 'app', 'fonts.css'), header + vars + '\n' + rules.join('\n\n') + '\n');
  await writeFile(
    path.join(ROOT, 'app', 'fonts-preload.ts'),
    `// 자동 생성 — scripts/fetch-fonts.mjs (${today}). 첫 화면 글꼴 미리 받기 (본문 · 제목 · 로고, 라틴 문자)\n` +
      `export const FONT_PRELOAD = ${JSON.stringify(preload, null, 2).replace(/"/g, "'")};\n`
  );

  const dirs = await readdir(OUT_DIR);
  console.log(`글꼴 ${FONTS.length}종 · @font-face ${rules.length}개 · 파일 ${files.size}개 (${(bytes / 1024).toFixed(0)} KB) · 폴더 ${dirs.join(', ')}`);
  console.log('미리 받기:', preload.join(', '));
}

main().catch(err => {
  console.error('글꼴 내려받기 실패:', err.message);
  process.exit(1);
});
