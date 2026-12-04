// 본문(마크다운)을 그리는 플러그인 목록. astro.config.mjs(글)와 용어 사전(src/lib/glossary.ts)이 같은 목록을 씁니다.
// remarkCjkFriendly: **日本(일본)**가 처럼 한글·한자 바로 앞뒤의 굵게(**)도 제대로 굵게 표시합니다.
// rehypeTiles: 백틱으로 감싼 패 표기(`3456m234p`)를 패 그림으로 바꿉니다.
// remarkGfm: 표·각주 등. 물결표 한 개는 취소선으로 읽지 않음(범위 표기 5~6% 때문). 취소선은 ~~두 개~~.
// Astro 기본 GFM은 이 설정을 못 받아서 끄고(gfm = false) 여기서 직접 넣습니다.
import remarkGfm from 'remark-gfm';
import remarkCjkFriendly from 'remark-cjk-friendly';
import rehypeTiles from './rehype-tiles.mjs';

export const gfm = false;
export const remarkPlugins = [[remarkGfm, { singleTilde: false }], remarkCjkFriendly];
export const rehypePlugins = [rehypeTiles];
