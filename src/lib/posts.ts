import { getCollection } from 'astro:content';
import { BOARDS, type BoardKey } from './boards';

// 게시 날짜 최신순 → 같으면 대국 날짜(played, 없으면 date) 최신순 → 그래도 같으면 파일 이름 역순
function newestFirst(a: { entry: { id: string; data: any } }, b: { entry: { id: string; data: any } }) {
  const x = a.entry.data, y = b.entry.data;
  return (
    y.date.getTime() - x.date.getTime() ||
    (y.played ?? y.date).getTime() - (x.played ?? x.date).getTime() ||
    b.entry.id.localeCompare(a.entry.id)
  );
}

export async function getBoardPosts(board: BoardKey) {
  // 임시 저장 글과 예약 시각이 아직 안 된 글은 빼고 빌드합니다
  const now = new Date();
  const items = await getCollection(board, ({ data }) => !data.draft && !(data.publishAt && data.publishAt > now));
  return items.map((entry) => ({ board, entry })).sort(newestFirst);
}

export async function getAllPosts() {
  const lists = await Promise.all(BOARDS.map((b) => getBoardPosts(b.key)));
  return lists.flat().sort(newestFirst);
}

export function postUrl(board: string, id: string) {
  return `/${board}/${id}/`;
}

// 연재: 공부 글 머리말의 series 가 같은 글을 seriesOrder 순서로 (공개된 글만)
export async function getSeriesPosts(name: string) {
  const posts = await getBoardPosts('study');
  return posts.filter(({ entry }) => (entry.data as any).series === name).sort((a, b) => ((a.entry.data as any).seriesOrder ?? 0) - ((b.entry.data as any).seriesOrder ?? 0));
}

// 연재 목차 페이지 정보 (src/content/series/<이름>.md) — 없으면 undefined
export async function getSeriesInfo(name: string) {
  const list = await getCollection('series', ({ data }) => !data.draft);
  return list.find((e) => e.id === name);
}

export function seriesUrl(name: string) {
  return `/study/${name}/`;
}
