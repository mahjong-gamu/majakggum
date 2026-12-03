// 엑셀 「일일 마작 기록」의 고쿠잔 새 평가를 src/data/ai-grades.json 으로 옮깁니다(메인 화면 「AI 평가 추이」).
// 사용법: node scripts/update-ai-grades.mjs "<엑셀 파일 경로>"   — 엑셀은 읽기만 합니다.
import fs from 'node:fs';
import ExcelJS from 'exceljs';

const OUT = new URL('../src/data/ai-grades.json', import.meta.url);
const SHEET = '일일 마작 기록';
const HEADER_ROW = 2;
const FIRST = 501; // 500번째까지는 Mortal 기록
const GRADES = ['S+', 'S', 'S-', 'A', 'B', 'C', 'D'];

const fail = (message) => {
  console.error(`오류: ${message}`);
  process.exit(1);
};

const file = process.argv[2];
if (!file) fail('엑셀 파일 경로를 적어 주세요.');

const book = new ExcelJS.Workbook();
await book.xlsx.load(fs.readFileSync(file)); // 내용을 먼저 읽어 오므로 엑셀이 열려 있어도 됩니다
const sheet = book.getWorksheet(SHEET);
if (!sheet) fail(`시트 「${SHEET}」이 없습니다.`);

// 수식·링크·서식 글자가 든 칸에서 값만 꺼냅니다
const valueOf = (cell) => {
  const v = cell.value;
  if (v === null || typeof v !== 'object' || v instanceof Date) return v;
  if (v.richText) return v.richText.map((t) => t.text).join('');
  return v.result ?? v.text ?? null;
};
const textOf = (cell) => String(valueOf(cell) ?? '').trim();
const numberOf = (cell) => {
  const text = textOf(cell).replace('%', '');
  if (!text) return NaN;
  const percent = typeof valueOf(cell) === 'number' && cell.numFmt?.includes('%');
  return Math.round(Number(text) * (percent ? 100 : 1) * 100) / 100;
};
const dateOf = (cell) => {
  const v = valueOf(cell);
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  const m = String(v ?? '').match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})/);
  return m ? `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}` : '';
};

// 머리줄에 「등급」이 두 번 나옵니다: 첫 번째는 작혼 단위, 두 번째가 고쿠잔 등급
const columns = {};
sheet.getRow(HEADER_ROW).eachCell((cell, col) => (columns[textOf(cell)] ??= []).push(col));
const column = (name, nth = 0) => columns[name]?.[nth] ?? fail(`머리줄에서 「${name}」 칸을 찾지 못했습니다.`);
const col = {
  no: column('순번'),
  date: column('일자'),
  grade: column('등급', 1),
  points: column('레이팅'),
  match: column('일치율'),
  bad: column('악수율'),
  note: column('비고'),
};

const games = [];
let skipped = 0;
let model = JSON.parse(fs.readFileSync(OUT, 'utf8')).model;
sheet.eachRow((row, rowNumber) => {
  if (rowNumber <= HEADER_ROW) return;
  const no = numberOf(row.getCell(col.no));
  const grade = textOf(row.getCell(col.grade));
  if (!(no >= FIRST) || !grade) return;

  const points = numberOf(row.getCell(col.points));
  const date = dateOf(row.getCell(col.date));
  if (!GRADES.includes(grade) || !(points >= 0 && points <= 100) || !date) {
    console.warn(`건너뜀: ${no}번째 (등급 "${grade}", 점수 "${textOf(row.getCell(col.points))}", 일자 "${date}")`);
    skipped += 1;
    return;
  }
  // 비고의 모델 이름: 「極雀 제니스1.0」 → 「제니스 1.0」. 빈 칸이면 앞 값을 이어 씁니다
  const note = textOf(row.getCell(col.note));
  if (note.startsWith('極雀')) model = note.replace('極雀', '').trim().replace(/([^\d\s.])(\d)/, '$1 $2');

  const game = { no, date, grade, points };
  for (const key of ['match', 'bad']) {
    const n = numberOf(row.getCell(col[key]));
    if (Number.isFinite(n)) game[key] = n;
  }
  games.push(game);
});

if (!games.length) fail(`${FIRST}번째부터의 고쿠잔 기록을 찾지 못해 파일을 바꾸지 않았습니다.`);
games.sort((a, b) => a.no - b.no);

const updatedAt = new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10); // 한국 날짜
fs.writeFileSync(
  OUT,
  `{\n  "updatedAt": ${JSON.stringify(updatedAt)},\n  "model": ${JSON.stringify(model)},\n  "games": [\n${games.map((g) => `    ${JSON.stringify(g)}`).join(',\n')}\n  ]\n}\n`,
);
console.log(`${games.length}판 읽음 (${games[0].no}~${games.at(-1).no}번째), 건너뜀 ${skipped}판`);
