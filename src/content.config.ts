import { defineCollection } from 'astro:content';
import { glob, file } from 'astro/loaders';
import { TILE_PATTERN } from './lib/tiles.mjs';
import { GLOSSARY_CATEGORIES } from './lib/glossary-meta.mjs';
import { z } from 'astro/zod';

// 모든 게시판 공통 항목
const base = {
  title: z.string(),
  date: z.coerce.date(), // 게시 날짜(사이트에 보이는 날짜·정렬 기준)
  excerpt: z.string(), // 목록·홈 카드에 보이는 한두 줄 요약
  meta: z.string().optional(), // 날짜 옆에 붙는 짧은 정보 (예: "옥탁 반장전 · 2위")
  cover: z.string().optional(), // 대표 이미지 경로 (예: /images/visits/abc.jpg)
  draft: z.boolean().default(false), // true면 사이트에 안 보임
  publishAt: z.coerce.date().optional(), // 예약 게시 시각 (예: "2026-11-01T20:00:00+09:00") — 이 시각 전에는 사이트에 안 보임
  claude: z.boolean().default(false), // true면 글 맨 아래에 "Claude의 도움을 받아 작성했습니다" 알림이 붙음
};

// 사람은 닉네임 대신 동1국 기준 자리로 적습니다
const seatName = z.enum(['동가', '남가', '서가', '북가']);

// 후로(울기) 한 묶음: "456p" 처럼 패만 적거나,
// { tiles: "456p", called: 1 } — called = 옆으로 눕힐(가져온) 패의 순서(1부터)
// { tiles: "5555m", closed: true } — 안깡(양끝을 뒷면으로)
const meld = z.union([
  z.string(),
  z.object({ tiles: z.string(), called: z.number().int().optional(), closed: z.boolean().default(false) }),
]);

const tablePlayer = z.object({
  score: z.union([z.string(), z.number()]), // 그 시점 점수
  river: z.string().default(''), // 버림패 (순서대로)
  riichi: z.number().int().optional(), // 리치 선언패가 버림패 중 몇 번째인지 (1부터) — 옆으로 눕혀 표시
  tsumogiri: z.array(z.number().int()).optional(), // 쯔모기리한 버림패가 river 중 몇 번째인지 (1부터, 화면에 보이는 river 기준) — 어둡게 표시
  melds: z.array(meld).default([]), // 후로패
  hand: z.string().optional(), // 손패 (상대 것) — 안 쓰면 뒷면으로 표시. 내 손패는 moment.hand 에
});

// 주요 국면 한 개의 형식 (moment 하나, 또는 moments 목록의 한 칸)
const momentSchema = z.object({
  id: z.string().optional(), // 국면 주소 이름 (예: e1-2, s1h1-10) — 없으면 국·본장·순목으로 만듦
  main: z.boolean().default(false), // true = 대표 국면 (글을 열면 먼저 보이고, 홈·목록 카드도 이 국면 기준)
  kyoku: z.string(), // 국 (예: 남4)
  honba: z.number().int().default(0), // 본장
  kyotaku: z.number().int().default(0), // 공탁 (리치봉 수)
  turn: z.number().int().optional(), // 순목
  title: z.string(), // 국면 제목 (예: 리치 판단)
  situation: z.string().optional(), // 한 줄 상황 설명
  dora: z.string().default(''), // 도라 표시패 (여러 장이면 이어서: 4m7p)
  callFrom: seatName.optional(), // (선택) 울기 판단일 때 울 대상 패를 버린 자리 — 그 자리 river 맨 끝 패에 빨간 테두리
  // 자리별 점수·버림패·후로 (동1국 기준 자리로)
  players: z
    .object({ 동가: tablePlayer.optional(), 남가: tablePlayer.optional(), 서가: tablePlayer.optional(), 북가: tablePlayer.optional() })
    .default({}),
  hand: z.string(), // 내 손패
  draw: z.string().optional(), // 쯔모패
  candidates: z
    .array(z.object({ action: z.string(), prob: z.number(), pick: z.enum(['ai', 'me', 'both', 'other']).default('other') }))
    .default([]),
  why: z.string().optional(), // 대국 중 내 판단
  mortalWhy: z.string().optional(), // Mortal의 선택 이유 추정
  after: z.string().optional(), // 그 뒤 결과 한 줄
  grade: z.enum(['AI 일치', '기타 불일치', '부정확', '실수', '대실수']).optional(), // 고쿠잔 수 평가 (고쿠잔 한국어 화면의 공식 이름)
  rank: z.string().optional(), // 내 선택이 AI 후보 중 몇 번째인지 (예: "4/12" = 12개 중 4번째)
  quiz: z.boolean().default(false), // 메인 화면 「나라면 뭘 버릴까?」(오늘의 한 문제)에 나오는 국면
});

const reviews = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/reviews' }),
  schema: z.object({
    ...base,
    played: z.coerce.date().optional(), // 대국 날짜 — 없으면 date
    hand: z.string().optional(), // 카드에 보일 대표 손패
    majsoul: z.string().optional(), // 작혼 패보 링크
    mortal: z.string().optional(), // Mortal 리뷰 원본 링크
    ai: z.enum(['고쿠잔', 'Mortal']).optional(), // 복기 AI — 없으면 예전 Mortal 글
    engine: z.string().optional(), // 평가 모델 이름 (예: 제니스 1.0)
    gokujan: z.string().url().optional(), // 고쿠잔 리뷰 링크
    myseat: seatName, // 내 자리 (동1국 기준)
    // 최종 결과 (순위대로): pt = 포인트 등락 (예: "+45.0", "-12")
    finals: z
      .array(z.object({ rank: z.string(), seat: seatName, score: z.string(), pt: z.string().optional() }))
      .default([]),
    metrics: z
      .object({
        rating: z.string().optional(), // 레이팅
        match: z.string().optional(), // 일치율
        bad: z.string().optional(), // 악수율
        coach: z.string().optional(), // 빅코치 판단
        // 아래는 고쿠잔 글 (match 는 함께 씀)
        grade: z.string().optional(), // 기존 평가 — 작성기는 쓰지 않음(비워 둠)
        points: z.string().optional(), // 기존 평가 — 작성기는 쓰지 않음(비워 둠)
        newGrade: z.string().optional(), // 고쿠잔 새 평가 등급 — 이 사이트는 이것만 씀
        newPoints: z.string().optional(), // 고쿠잔 새 평가 점수 — 이 사이트는 이것만 씀
        miss: z.string().optional(), // 실착률
        inaccuracy: z.string().optional(), // 부정확 횟수
        mistake: z.string().optional(), // 실수 횟수
        blunder: z.string().optional(), // 대실수 횟수
      })
      .default({}),
    // 국별 흐름 — 한 국에 한 줄
    rounds: z
      .array(
        z.object({
          kyoku: z.string(), // 국 (예: 동1, 남4) → "동1국 0본장" 으로 표시
          honba: z.number().int().default(0), // 본장
          result: z.enum(['화료', '방총', '타가화료', '유국']),
          how: z.enum(['쯔모', '론']).optional(), // 화료·타가화료일 때
          winner: seatName.optional(), // 화료한 사람 (방총·타가화료일 때)
          from: seatName.optional(), // 방총한 사람 (론 화료일 때)
          draw: z.string().optional(), // 유국 종류 (기본: 황패유국 / 구종구패, 사풍연타, 사가리치, 사깡산개 …)
          tenpai: z.string().optional(), // 황패유국 때 텐파이한 사람 (예: "남가, 서가" / "전원 노텐")
          note: z.string().optional(), // 역·점수 등 짧은 메모 (예: 리치·탕야오·도라2 7700)
          delta: z.string(), // 내 점수 변화
          key: z.boolean().default(false), // true = 주요 국면이 나온 국
        }),
      )
      .default([]),
    // 주요 국면 — 하나면 moment, 여럿이면 moments (최대 5개, 대국 진행 순)
    moment: momentSchema.optional(),
    moments: z.array(momentSchema).min(1).max(5).optional(),
    tags: z.array(z.string()).default([]), // 글 태그 (예: ["타패 선택", "울기 판단"])
  }),
});

const simple = (dir: string) =>
  defineCollection({
    loader: glob({ pattern: '**/*.md', base: `./src/content/${dir}` }),
    schema: z.object({
      ...base,
      source: z.string().optional(), // 뉴스 원문 링크
      place: z.string().optional(), // 마장 주소·위치
      instagram: z.string().optional(), // 같은 내용의 인스타 카드뉴스 게시물 링크 (마작 뉴스)
    }),
  });

// 용어 사전 (src/data/glossary.yaml). 형식이 틀리면 빌드가 멈춥니다. id 중복·관련 용어 id 확인은 src/lib/glossary.ts 에서 합니다.
const glossary = defineCollection({
  loader: file('./src/data/glossary.yaml'),
  schema: z
    .object({
      id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'id 는 영문 소문자·숫자·가운데 줄(-)만 씁니다'),
      term: z.string().min(1),
      ja: z.string(),
      aka: z.array(z.string()), // 다른 이름: 찾기에 쓰고, 글에서는 쓰지 않는 표기
      ok: z.array(z.string()).default([]), // 함께 쓰는 표기: 확정 표기와 함께 글에 써도 되는 말(예: 1샹텐). 없으면 생략
      category: z.enum(GLOSSARY_CATEGORIES as [string, ...string[]]),
      short: z.string().min(1),
      tiles: z.string().regex(TILE_PATTERN, '패 표기 형식이 아닙니다').nullable(), // 대표 예시 패 (본문과 같은 표기)
      han: z.union([z.object({ closed: z.number(), open: z.number().nullable() }).strict(), z.object({ yakuman: z.literal(true) }).strict()]).nullable(),
      rule_note: z.string().nullable(), // 룰 비교 칸(M리그 기준, 작혼과 다른 점)
      detail: z.string(), // 마크다운
      related: z.array(z.string()),
      sources: z.array(z.string()),
      check: z.boolean(), // true 면 「확인 필요」 표시
    })
    .strict(),
});

// 공부 게시판: 공통 항목 + 연재 묶음
const study = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/study' }),
  schema: z.object({
    ...base,
    series: z.string().optional(), // 연재 이름 (src/content/series/<이름>.md 와 같게, 예: riichi-101)
    seriesOrder: z.number().int().optional(), // 연재 안 순서 (1부터) — 이전/다음 글이 이 순서로 나옴
  }),
});

// 연재 목차 페이지 (src/content/series/<이름>.md → /study/<이름>/). 게시판 목록·메인·RSS·이전/다음 글에는 안 나옴
const series = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/series' }),
  schema: z.object({
    ...base,
    label: z.string(), // 연재 글 위 표시에 쓰는 이름 (예: 리치 마작 입문 연재)
  }),
});

export const collections = {
  glossary,
  reviews,
  study,
  series,
  visits: simple('visits'),
  news: simple('news'),
};
