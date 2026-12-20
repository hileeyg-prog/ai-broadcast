import { NextResponse } from "next/server";
export const maxDuration = 300;
import { askText } from "@/lib/dio";
import { insert } from "@/lib/store";
const MODES: Record<string, string> = {
  칼럼: "다음 자료로 신문 칼럼(1,800자 안팎)을 써라. 시사 도입 → 데이터 → 질문 → 철학적 제언.",
  블로그: "다음 자료로 블로그 글(소제목 3~4개, 2,500자 안팎)을 써라.",
  대본: "다음 자료로 유튜브 본편 8분 대본을 장면표(장면·화면·내레이션)로 써라.",
  채굴체: "다음 자료를 '권토중래' 비트코인 마이닝 연재 문체(짧은 문장, 현장감, 안티 FOMO)로 다시 써라.",
  교열: "다음 글을 교열하라. 고친 곳마다 [원문 → 수정, 이유]를 끝에 표로 붙여라.",
  번역: "다음 글을 자연스러운 영어로 번역하라. 고유명사와 숫자는 그대로 둔다.",
  주장검증: "다음 글에서 사실 주장을 모두 뽑아, 주장 / 확인할 출처 / 위험도(상·중·하)로 표를 만들어라. 확인 못 한 것은 [확인 필요].",
  답글초안: "다음 독자 질문에 유량작가 이름으로 짧고 따뜻한 답글 초안을 써라. 투자 권유는 하지 않는다.",
  질문분류: "다음 독자 질문을 [입문·지갑·세금·사기의심·강의문의·기타] 중 하나로만 답하라.",
};
export async function POST(req: Request) {
  const { mode, text } = (await req.json()) as { mode: string; text: string };
  if (!MODES[mode] || !text?.trim()) return NextResponse.json({ error: "모드와 글이 필요합니다" }, { status: 400 });
  try {
    const out = await askText(`${MODES[mode]}\n\n---\n${text.slice(0, 30000)}`, mode === "질문분류" ? 20 : 6000);
    if (!["질문분류", "답글초안"].includes(mode)) await insert("drafts", { mode, input: text.slice(0, 500), output: out });
    return NextResponse.json({ out });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message === "NO_KEY" ? "디오(Claude API 키)가 아직 연결되지 않았습니다" : "디오 호출 실패" }, { status: 503 });
  }
}
