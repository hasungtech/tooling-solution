// 통합 사이즈표 엑셀 — 빌드할 때마다 카탈로그 데이터에서 다시 만든다 (품번이 늘면 자동 반영).
// 시트: 시리즈 목록 · 세계 대조표(내부 참고 — 사이트에는 올리지 않는다) · 통합 사이즈표.
// 출력: public/catalog/Tooling-Solution-Size-Table.xlsx (고객용: 시리즈 목록 + 통합 사이즈표) · --internal 이면 대조표 포함본을 인자로 받은 경로에 쓴다.
import ExcelJS from 'exceljs';
import path from 'node:path';
import { CATALOG, COUNT_BY_STD } from '../lib/catalog/data';
import { MAKERS, MARKET } from '../lib/catalog/market';
import { DIM_OVERRIDE, SERIES, SERIES_EN } from '../lib/catalog/series';

const FAM: Record<string, string> = { D: '드릴', E: '엔드밀', R: '리머·보링', T: '탭' };
const head = (ws: ExcelJS.Worksheet) => {
  const r = ws.getRow(1); r.font = { bold: true, color: { argb: 'FFFFFFFF' } }; r.alignment = { vertical: 'middle', wrapText: true }; r.height = 30;
  r.eachCell(c => { c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0E0E10' } }; });
  ws.views = [{ state: 'frozen', ySplit: 1 }];
  ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: ws.columnCount } };
};

async function main() {
  const internal = process.argv.includes('--internal');
  const out = process.argv.find(a => a.endsWith('.xlsx')) ?? path.join(process.cwd(), 'public/catalog/Tooling-Solution-Size-Table.xlsx');
  const wb = new ExcelJS.Workbook(); wb.creator = 'Tooling Solution';

  const s1 = wb.addWorksheet('시리즈 목록');
  s1.columns = [{ header: '공구군', width: 12 }, { header: '시리즈', width: 11 }, { header: '이름', width: 30 }, { header: '용도 · 사이즈 범위', width: 80 }, { header: '적용 소재 (ISO 513: P 강 · M 스테인리스 · K 주철 · N 비철 · S 내열합금 · H 고경도강)', width: 30 }, { header: '품번 수', width: 10 }, { header: 'English', width: 70 }];
  for (const std of Object.keys(SERIES).sort((a, b) => 'DERT'.indexOf(a[2]) - 'DERT'.indexOf(b[2]) || a.localeCompare(b))) {
    const m = SERIES[std]; s1.addRow([FAM[std[2]], std, m.name, m.use, m.groups, COUNT_BY_STD[std] ?? 0, SERIES_EN[std] ?? '']);
  }
  s1.addRow([]); s1.addRow(['합계', `${Object.keys(SERIES).length} 시리즈`, '', '', '', CATALOG.length]);
  head(s1);

  if (internal) {
    const s2 = wb.addWorksheet('세계 대조표');
    s2.columns = [{ header: '공구군', width: 10 }, { header: '용도', width: 34 }, { header: 'Tooling Solution 시리즈', width: 30 }, { header: '대조 후 추가', width: 10 }, ...MAKERS.map(mk => ({ header: mk, width: 26 }))];
    for (const r of MARKET) s2.addRow([r.family, r.app, r.ours, r.added ? '●' : '', ...MAKERS.map(mk => r.makers[mk] ?? '')]);
    head(s2);
  }

  const s3 = wb.addWorksheet('통합 사이즈표');
  s3.columns = [
    { header: '공구군', width: 10 }, { header: '시리즈', width: 10 }, { header: '품번', width: 26 },
    { header: '지름 D (mm)\n탭=호칭경 · 바=최소 내경 · 쏘=외경', width: 16 }, { header: 'L1 (mm)\n드릴 홈 길이 · 엔드밀·리머 날 길이 · 탭 나사부 · 쏘 두께', width: 20 },
    { header: '전장 L (mm)', width: 11 }, { header: '생크 d (mm, h6)\n쏘=구멍 지름', width: 14 }, { header: '날 수', width: 7 }, { header: '깊이 배수 (×D)', width: 9 }, { header: '오일홀 (내부 급유)', width: 9 },
    { header: '이 품번의 D 칸 뜻', width: 16 }, { header: '이 품번의 L1 칸 뜻', width: 16 }, { header: '비고 (규격·각도·용도)', width: 60 }, { header: '치수 근거', width: 30 },
  ];
  for (const r of CATALOG) {
    const ov = DIM_OVERRIDE[r.std], fam = r.family;
    const dn = ov?.d.ko ?? (r.shape === 'borer' ? '최소 내경' : fam === 'T' ? '호칭경' : '지름');
    const ln = ov?.l1.ko ?? (r.shape === 'borer' ? '가공 깊이' : fam === 'T' ? '나사부 길이' : fam === 'D' ? '홈 길이' : '날 길이');
    s3.addRow([FAM[fam], r.std, r.no, r.id_mm, r.w_mm, r.l_mm, r.d_mm, r.flutes || '', r.xd || '', r.coolant ? '●' : '', dn, ln, r.note ?? '', r.source]);
  }
  head(s3); s3.getRow(1).height = 46;

  await wb.xlsx.writeFile(out);
  console.log(`size table xlsx → ${out} · ${Object.keys(SERIES).length} series · ${CATALOG.length} parts${internal ? ' · internal' : ''}`);
}
main().catch(e => { console.error(e); process.exit(1); });
