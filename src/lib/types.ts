export type InputKind = "text" | "voice" | "photo" | "link" | "file";
export interface InputItem {
  id: string;
  kind: InputKind;
  label: string;          // 칩에 보이는 짧은 이름
  text?: string;          // 글·링크·붙여넣기
  blob?: Blob;            // 녹음·사진·파일 (기기 안에만 보관)
  mime?: string;
  durationSec?: number;
  createdAt: number;
}
export type JobStatus =
  | "접수" | "제작 중" | "검증 중" | "승인 대기" | "승인 완료" | "예약 확인" | "발행 확인";
export interface Fact { text: string; source: string; url?: string; date?: string; kind?: string; }
export interface Direction { reader: string; claim: string; title: string; hook?: string; facts?: Fact[]; }
// 시각화 카드 한 장(인스타 카드·틱톡 장면·유튜브 챕터 공용)
export type VisualKind = "cover" | "number" | "bars" | "compare" | "flow" | "check" | "timeline" | "quote" | "end";
export interface VisualItem { label: string; value?: string; note?: string; bad?: boolean }
export interface Visual { kind: VisualKind; title: string; text?: string; big?: string; unit?: string; icon?: string; items?: VisualItem[]; source?: string }
export interface Outputs {
  instagram: { cards: string[]; caption: string; visuals?: Visual[]; titles?: string[] };
  tiktok: { scenes: string[]; script: string; post: string; hooks?: string[]; voice?: VoiceSrc[]; visuals?: Visual[] };
  youtube: { titles: string[]; description: string; outline: string[]; slides?: Visual[] };
  kakao: { post: string; sourceLink?: string; title?: string };
  // 취재 단계에서 모은 근거(결과 화면 '근거' 탭)
  sources?: Fact[];
  // 검수 메모
  review?: { score: number; notes: string[] };
  summary: Summary;   // 카톡 정리 이미지 1장
  comic?: Comic;      // 교육 만화 A면·B면
}
export interface Line { who: string; text: string }
// 교육 만화 A면·B면 (작가 참고: Bitcoin Q&A 012~014/100 형식)
export interface Comic {
  series: string;     // 연재 이름 (예: Bitcoin Q&A, 회귀 채굴자)
  no: string;         // 번호 (예: 012/100, 제1화)
  title: string;      // 질문형 큰 제목
  hero: { scene: string; lines: Line[] };                          // 맨 위 큰 장면
  steps: { title: string; scene: string; diagram?: string; lines: Line[] }[]; // ①~④ (2×2 컷)
  points: string[];   // 핵심 포인트 3개
  analogy: string;    // 쉽게 비유하면?
  oneLine: string;    // 한 줄 정리 (강조할 말은 **굵게**)
  b: {
    concepts: { name: string; desc: string; icon: string }[];      // 핵심 개념 3가지
    talk: { sec: string; title: string; note: string }[];          // 1분 발표 순서
    debate: { q: string; answer: string };                         // 함께 토론하기
    reflect: { blank: string; examples: string[] };                // 나의 생각 정리
  };
  image?: string;     // 그려진 A면 그림 파일 이름 (있으면 그림으로 보여 줌)
  // 예전 4컷 형식
  episode?: string; panels?: { caption: string; scene: string; lines: Line[] }[]; next?: string;
}
export interface Summary {
  kicker: string; tone: "주의" | "기본";
  title: string; lead: string;
  stats: { value: string; label: string }[];   // 3개
  remember: string[];                            // 3개
  closing: string; source: string;
}
export interface Job {
  id: string;
  status: JobStatus;
  createdAt: number;
  memo: string;
  links: string[];
  messages: { from: "작가" | "디오"; text: string; at: number }[];
  directions?: Direction[];
  chosen?: number;
  outputs?: Outputs;
  checks?: { ok: boolean; note: string }[];
  // 외부 AI 분석(예: 제미나이 유튜브 분석). 같은 링크를 다시 분석하지 않게 저장한다.
  analyses?: { url: string; by: string; text: string; at: number }[];
  costWon: number;
  // 디오가 뒤에서 작업 중이면 무엇을 하는지와 시작 시각. 끝나면 지운다.
  analysisErrors?: string[];
  working?: string;
  workStarted?: number;
  // 취재 단계 결과(방향 선택 후 웹 검색으로 모은 팩트)
  research?: Fact[];
  researchFor?: string;
  // 디오 진행 단계(대화 화면에 보여 줌)
  progress?: { label: string; at: number; done?: number; detail?: string }[];
}

// 장면별 목소리: 작가 육성(녹음에서 잘라 씀) 또는 AI 음성(작가 목소리 복제). AI가 하나라도 있으면 "AI 음성 포함" 표기.
export type VoiceSrc = "육성" | "AI" | "없음";
