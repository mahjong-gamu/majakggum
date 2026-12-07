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
