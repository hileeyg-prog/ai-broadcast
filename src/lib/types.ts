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
export interface Direction { reader: string; claim: string; title: string; }
export interface Outputs {
  instagram: { cards: string[]; caption: string };
  tiktok: { scenes: string[]; script: string; post: string };
  youtube: { titles: string[]; description: string; outline: string[] };
  kakao: { post: string; sourceLink?: string };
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
  costWon: number;
}
