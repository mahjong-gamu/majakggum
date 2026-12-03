// 패 표기 → 본문과 같은 모양의 패 그림 HTML. 브라우저에서 내용을 바꿔 끼울 때 씁니다(글 본문은 rehype-tiles.mjs).
import { parseTileGroups, tileSrc } from './tiles.mjs';

const img = (t: any) => `<img class="tile" src="${tileSrc(t)}" alt="" width="60" height="78">`;
const tile = (t: any) => (!t.side ? img(t) : `<span class="tile-side${t.stack ? ' tile-side--stack' : ''}">${t.stack ? img(t) + img(t) : img(t)}</span>`);

export function tilesHtml(code: string) {
  const groups: any[][] = parseTileGroups(code);
  const label = groups.map((g) => g.map((t) => t.name).join(' ')).join(', ');
  return `<span class="tiles tiles--inline" role="img" aria-label="패 ${label}">${groups.map((g) => `<span class="tile-grp">${g.map(tile).join('')}</span>`).join('')}</span>`;
}
