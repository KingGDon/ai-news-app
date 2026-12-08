import type { NewArticle, NewCategory } from "./schema";

// 검토용 예제 데이터. 회사·법안·수치는 모두 가상이며 URL은 example.com을 쓴다.
// DB에 저장할 때는 SAMPLE_USER_ID를 실제 Clerk userId로 바꿔야 한다.
export const SAMPLE_USER_ID = "user_sample_demo";

const categoryIds = {
  product: "11111111-1111-4111-8111-111111111111",
  research: "22222222-2222-4222-8222-222222222222",
  business: "33333333-3333-4333-8333-333333333333",
  policy: "44444444-4444-4444-8444-444444444444",
  etc: "55555555-5555-4555-8555-555555555555",
};

export const sampleCategories: NewCategory[] = [
  {
    id: categoryIds.product,
    userId: SAMPLE_USER_ID,
    name: "모델/제품",
    description: "새 AI 모델, 제품, 기능 출시",
  },
  {
    id: categoryIds.research,
    userId: SAMPLE_USER_ID,
    name: "연구",
    description: "논문, 벤치마크, 기술 연구 성과",
  },
  {
    id: categoryIds.business,
    userId: SAMPLE_USER_ID,
    name: "투자·비즈니스",
    description: "투자 유치, 인수합병, 사업 전략",
  },
  {
    id: categoryIds.policy,
    userId: SAMPLE_USER_ID,
    name: "규제·정책",
    description: "법률, 규제, 정부 정책",
  },
  {
    id: categoryIds.etc,
    userId: SAMPLE_USER_ID,
    name: "기타",
    description: "위 항목에 해당하지 않는 소식",
    isFallback: true,
  },
];

const articles: Omit<
  NewArticle,
  "userId" | "guid" | "fetchedAt" | "notionPageUrl"
>[] = [
  {
    id: "aaaaaaaa-0001-4000-8000-000000000001",
    source: "techcrunch",
    url: "https://example.com/techcrunch/nimbus-labs-on-device-model",
    publishedAt: new Date("2026-12-08T15:30:00Z"),
    categoryId: categoryIds.product,
    titleOriginal:
      "Nimbus Labs launches a compact model that runs entirely on your phone",
    titleKo: "Nimbus Labs, 휴대폰에서 완전히 구동되는 소형 모델 출시",
    summaryKo:
      "Nimbus Labs가 인터넷 연결 없이 스마트폰에서 동작하는 소형 언어 모델을 공개했다. 개인정보를 기기 밖으로 보내지 않는 점을 강점으로 내세웠다. 개발자용 SDK도 함께 제공한다.",
  },
  {
    id: "aaaaaaaa-0002-4000-8000-000000000002",
    source: "theverge",
    url: "https://example.com/theverge/reasoning-benchmark-study",
    publishedAt: new Date("2026-12-07T18:00:00Z"),
    categoryId: categoryIds.research,
    titleOriginal:
      "Researchers find popular reasoning benchmarks reward memorization",
    titleKo: '연구진 "인기 추론 벤치마크, 암기에 유리하게 작동"',
    summaryKo:
      "한 대학 연구팀이 널리 쓰이는 추론 평가의 문항을 조금 바꾸자 여러 모델의 점수가 크게 떨어졌다고 밝혔다. 연구팀은 모델이 추론보다 학습 데이터의 패턴에 의존했을 가능성을 지적했다. 새로운 평가 방식도 제안했다.",
  },
  {
    id: "aaaaaaaa-0003-4000-8000-000000000003",
    source: "techcrunch",
    url: "https://example.com/techcrunch/ledgerleaf-series-b",
    publishedAt: new Date("2026-12-06T13:00:00Z"),
    categoryId: categoryIds.business,
    titleOriginal:
      "Ledgerleaf raises $80M to bring AI agents to accounting teams",
    titleKo: "Ledgerleaf, 회계팀용 AI 에이전트로 8천만 달러 투자 유치",
    summaryKo:
      "회계 자동화 스타트업 Ledgerleaf가 시리즈 B에서 8천만 달러를 조달했다. 투자금은 장부 대조와 결산 업무를 처리하는 AI 에이전트 개발에 쓸 계획이다. 해외 시장 진출도 추진한다.",
  },
  {
    id: "aaaaaaaa-0004-4000-8000-000000000004",
    source: "theverge",
    url: "https://example.com/theverge/ai-labeling-bill",
    publishedAt: new Date("2026-12-05T20:15:00Z"),
    categoryId: categoryIds.policy,
    titleOriginal:
      "Lawmakers propose mandatory labels for AI-generated political ads",
    titleKo: "의원들, AI 생성 정치 광고에 표시 의무화 법안 발의",
    summaryKo:
      "가상의 법안은 AI로 만들거나 수정한 정치 광고에 이를 알리는 문구를 넣도록 요구한다. 위반한 광고주에게는 과태료를 부과한다. 표현의 자유를 둘러싼 논쟁이 예상된다.",
  },
  {
    id: "aaaaaaaa-0005-4000-8000-000000000005",
    source: "techcrunch",
    url: "https://example.com/techcrunch/ai-community-chess-night",
    publishedAt: new Date("2026-12-04T09:45:00Z"),
    categoryId: categoryIds.etc,
    titleOriginal:
      "Inside the weekly meetup where people play chess against homemade AI bots",
    titleKo: "직접 만든 AI 봇과 체스를 두는 주간 모임 현장",
    summaryKo:
      "개발자와 체스 애호가들이 매주 모여 직접 만든 AI 봇과 대국을 벌인다. 참가자들은 승패보다 봇의 엉뚱한 수를 함께 분석하는 데 재미를 느낀다. 모임은 초보자에게도 열려 있다.",
  },
];

export const sampleArticles: NewArticle[] = articles.map((article) => ({
  ...article,
  userId: SAMPLE_USER_ID,
  guid: article.url,
  fetchedAt: new Date("2026-12-09T00:00:00Z"),
  notionPageUrl: null,
}));
