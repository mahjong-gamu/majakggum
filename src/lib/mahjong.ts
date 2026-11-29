// 국·자리 계산 도우미
export const SEATS = ['동가', '남가', '서가', '북가'] as const;
export type Seat = (typeof SEATS)[number];
const WINDS = ['동', '남', '서', '북'];
const HANJA: Record<string, string> = { 東: '동', 南: '남', 西: '서', 北: '북' };

// "남4" / "南4" → { wind: '남', num: 4 }
export function parseKyoku(kyoku: string) {
  const k = kyoku.trim();
  const wind = HANJA[k[0]] ?? k[0];
  const num = Number.parseInt(k.slice(1), 10) || 1;
  return { wind, num };
}

// "남4", 1 → "남4국 1본장"
export function kyokuLabel(kyoku: string, honba = 0) {
  const { wind, num } = parseKyoku(kyoku);
  return `${wind}${num}국 ${honba}본장`;
}

// 그 국에서 해당 자리(동1국 기준)의 자풍. N국의 오야는 동1국 기준 N번째 자리입니다.
export function seatWind(seat: Seat, kyoku: string) {
  const { num } = parseKyoku(kyoku);
  const i = SEATS.indexOf(seat);
  return WINDS[(((i - (num - 1)) % 4) + 4) % 4];
}

// 내 자리 기준 위치: 아래(나) → 오른쪽(하가) → 위(대가) → 왼쪽(상가)
export function seatsAround(me: Seat) {
  const i = SEATS.indexOf(me);
  return {
    bottom: SEATS[i],
    right: SEATS[(i + 1) % 4],
    top: SEATS[(i + 2) % 4],
    left: SEATS[(i + 3) % 4],
  };
}

// 내 닉네임 — 내 자리 옆에 "(마작껌)"처럼 붙습니다
export const MY_NAME = '마작껌';
export const withMe = (seat: string | undefined, me: string) => (seat === me ? `${seat}(${MY_NAME})` : seat ?? '');

export function formatScore(v: string | number) {
  return typeof v === 'number' ? v.toLocaleString('en-US') : v;
}

// 국면 이름: "동1국 0본장 2순" (본장이 0이어도 항상 적고, 순목이 없으면 순은 뺌)
export function momentLabel(mo: { kyoku: string; honba?: number; turn?: number }) {
  return `${kyokuLabel(mo.kyoku, mo.honba ?? 0)}${mo.turn ? ` ${mo.turn}순` : ''}`;
}

// 국면 주소 이름 — 작성기와 같은 규칙: 동/남/서/북 → e/s/w/n, 국 번호, 본장이 있으면 h본장, 순목이 있으면 -순목
// 예: 남1국 1본장 10순 → s1h1-10
const WIND_ID: Record<string, string> = { 동: 'e', 남: 's', 서: 'w', 북: 'n' };
export function momentBaseId(mo: { kyoku: string; honba?: number; turn?: number }) {
  const { wind, num } = parseKyoku(mo.kyoku);
  return `${WIND_ID[wind] ?? 'k'}${num}${mo.honba ? `h${mo.honba}` : ''}${mo.turn ? `-${mo.turn}` : ''}`;
}

// 글의 주요 국면 목록: moments 가 있으면 그것, 아니면 moment 하나. id 가 없으면 만들고, 겹치면 뒤에 x2, x3
export function momentsOf(data: any): any[] {
  const list: any[] = data?.moments ?? (data?.moment ? [data.moment] : []);
  const used = new Set<string>();
  return list.map((mo) => {
    const base = mo.id || momentBaseId(mo);
    let id = base;
    for (let n = 2; used.has(id); n++) id = `${base}x${n}`;
    used.add(id);
    return { ...mo, id };
  });
}

// 대표 국면: main: true 인 국면, 없으면 첫 번째
export function mainMoment(data: any): any | undefined {
  const list = momentsOf(data);
  return list.find((mo) => mo.main) ?? list[0];
}
