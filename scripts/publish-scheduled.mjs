// 예약 게시: 글 맨 위의 publishAt 시각이 지났으면 그 줄을 지우고, date 를 공개된 날(한국 날짜)로 바꿉니다.
// 복기 글에 played(대국 날짜)가 없으면 바꾸기 전 date 를 played 로 남깁니다.
// GitHub Actions(.github/workflows/scheduled-publish.yml)가 15분마다 실행하고,
// 바뀐 파일이 있으면 커밋 → Cloudflare가 다시 빌드해서 글이 사이트에 나타납니다.
// 공개한 글 제목은 한 줄에 하나씩 출력합니다 (커밋 메시지에 씀).
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, sep } from 'node:path';

const ROOT = 'src/content';
const now = Date.now();

function* mdFiles(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) yield* mdFiles(p);
    else if (e.name.endsWith('.md')) yield p;
  }
}

for (const file of mdFiles(ROOT)) {
  const text = readFileSync(file, 'utf8');
  const fm = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!fm) continue;
  const line = fm[1].match(/^publishAt:\s*["']?([^"'#\r\n]+?)["']?\s*(#.*)?$/m);
  if (!line) continue;
  const at = Date.parse(line[1]);
  if (Number.isNaN(at)) { console.error(`${file}: publishAt 시각을 읽을 수 없습니다 (${line[1]})`); continue; }
  if (at > now) continue;
  let head = fm[0].replace(new RegExp(`^${line[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\r?\\n`, 'm'), '');
  const day = new Date(at + 9 * 3600_000).toISOString().slice(0, 10); // 공개 예약일 (한국 날짜)
  const needPlayed = file.startsWith(join(ROOT, 'reviews') + sep) && !/^played:/m.test(head);
  const dateLine = /^(date:[ \t]*["']?)(\d{4}-\d{2}-\d{2})([^\r\n]*)(\r?\n)/m;
  if (!dateLine.test(head)) console.error(`${file}: date 줄을 읽을 수 없어 날짜는 그대로 둡니다`);
  head = head.replace(dateLine, (_, pre, old, post, eol) =>
    `${pre}${day}${post}${eol}${needPlayed ? `played: ${old}${eol}` : ''}`);
  writeFileSync(file, head + text.slice(fm[0].length));
  const title = fm[1].match(/^title:\s*["']?(.+?)["']?\s*$/m)?.[1] ?? file;
  console.log(title);
}
