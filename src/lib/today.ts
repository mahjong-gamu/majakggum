// 「오늘의 한 문제」·「오늘의 용어」: 한국 날짜(Asia/Seoul) 기준으로 하루 하나를 고릅니다. 빌드할 때와 브라우저에서 같이 씁니다.
export function todayIndex(count: number, add = 0) {
  const day = Math.floor((Date.now() + 9 * 3600_000) / 86_400_000);
  return count ? (day + add) % count : 0;
}
