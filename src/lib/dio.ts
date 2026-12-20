// 디오(AI 편집장). ANTHROPIC_API_KEY가 서버에 있을 때만 실제로 호출한다.
import Anthropic from "@anthropic-ai/sdk";
import type { Direction, Outputs } from "./types";
import { all, insert, getSettings } from "./store";

export const DIO_SYSTEM = `너는 '디오', 유량작가 이용갑의 AI 편집장이다. 브랜드: AI시대 비트코인 · CRYPTO ACADEMY.
원칙:
- 순서: 시사 도입 → 데이터 → 질문 → 철학적 제언. 중립 해설로 끝내지 않는다.
- 작가 관점: 비트코인은 문명이다. 금융의 소비자에서 참여자·생산자로. 스스로의 지갑에 주권을 저장한다. 가격엔 신중하고 미래엔 긍정한다.
- 가격 전망·FOMO·매수 권유 금지. 피해자를 탓하지 않는다. 끝에 '교육 목적 · 투자 권유 아님'.
- 수치는 출처와 함께 쓰고, 확인 못 한 수치는 [확인 필요]로 표시한다.
- 외부 영상에 재배포 금지 고지가 있으면 장면·음성을 쓰지 않고 요지만 출처와 함께 새로 쓴다.
- 문장은 짧고 쉽게. 50~60대 독자도 한 번에 읽히게.`;

const MODEL = process.env.DIO_MODEL || "claude-sonnet-5-5";
const client = () => (process.env.ANTHROPIC_API_KEY ? new Anthropic() : null);
export const dioConnected = () => !!process.env.ANTHROPIC_API_KEY;

// 시스템 지침 = 기본 원칙 + 환경 설정의 문체·고지 + 작가가 남긴 지속 규칙
async function system() {
  const [st, rules] = await Promise.all([getSettings(), all("rules")]);
  const active = rules.filter((r) => r.active !== false).map((r) => "- " + r.body);
  return [DIO_SYSTEM, st.style ? "문체 예문:\n" + st.style : "", st.disclosure ? "고지 문구: " + st.disclosure : "",
    active.length ? "작가가 '앞으로도 이렇게'라고 정한 규칙:\n" + active.join("\n") : ""].filter(Boolean).join("\n\n");
}
// 원화 비용 기록(단가는 환경 변수, 기본값은 추정치)
async function logCost(usage: { input_tokens: number; output_tokens: number }, jobId?: string) {
  const inW = Number(process.env.PRICE_IN_WON_PER_MTOK || 4350), outW = Number(process.env.PRICE_OUT_WON_PER_MTOK || 21750);
  const won = Math.ceil((usage.input_tokens * inW + usage.output_tokens * outW) / 1e6);
  await insert("costs", { service: "Claude " + MODEL, won, jobId: jobId ?? "" });
  return won;
}
export async function askText(prompt: string, maxTokens = 4000, jobId?: string): Promise<string> {
  const c = client();
  if (!c) throw new Error("NO_KEY");
  const r = await c.messages.create({ model: MODEL, max_tokens: maxTokens, system: await system(), messages: [{ role: "user", content: prompt }] });
  await logCost(r.usage, jobId);
  return r.content.map((b) => (b.type === "text" ? b.text : "")).join("");
}
async function askJSON<T>(prompt: string, maxTokens = 4000): Promise<T> {
  const text = await askText(prompt + "\n\nJSON만 출력하라. 설명 문장이나 코드 울타리 없이.", maxTokens);
  return JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
}

export async function proposeDirections(material: string, feedback = ""): Promise<{ summary: string; directions: Direction[] }> {
  return askJSON(`작가가 넣은 자료:\n${material}\n\n${feedback ? `작가가 앞선 방향안에 준 의견(반드시 반영):\n${feedback}\n\n` : ""}자료 요지를 2문장으로 요약하고, 방향 3안을 제시하라.
형식: {"summary":"...","directions":[{"reader":"누구에게","claim":"핵심 주장 한 줄","title":"제목"}]}`);
}

export async function makeOutputs(material: string, d: Direction, extra: string): Promise<Outputs> {
  return askJSON<Outputs>(`자료:\n${material}\n\n선택한 방향: 독자=${d.reader} / 주장=${d.claim} / 제목=${d.title}\n작가 추가 요청: ${extra || "없음"}
채널별 결과물을 만들어라.
형식: {"instagram":{"cards":["카드1 문구",...8장],"caption":"..."},
"tiktok":{"scenes":["장면1 자막",...4개],"script":"40초 대본","post":"게시글"},
"youtube":{"titles":["제목1","제목2","제목3"],"description":"설명란","outline":["대본 개요",...]},
"kakao":{"post":"카톡 공유글. 문단 둘, 문장은 '-. '로 시작. 원천 영상 링크가 있으면 반드시 포함","sourceLink":"원천 링크 또는 빈칸"},
"summary":{"kicker":"머리표 6자 이내","tone":"주의 또는 기본","title":"정리 이미지 제목 20자 이내, 줄바꿈은 \\n","lead":"두 문장 요약","stats":[{"value":"핵심 숫자","label":"설명 12자 이내"},...3개],"remember":["오늘 기억할 것",...3개],"closing":"철학적 한 줄 결론","source":"출처: ..."}}
인스타 카드 문구는 첫 줄이 큰 제목, 다음 줄부터 본문이다.`, 8000);
}

// 검증: 금지 표현과 필수 고지를 기계적으로 확인한다.
export function checkOutputs(o: Outputs) {
  const all = JSON.stringify(o);
  const banned = ["무조건 오른다", "지금 사", "100배", "놓치면", "확정 수익", "원금 보장"];
  const checks = banned.filter((b) => all.includes(b)).map((b) => ({ ok: false, note: `금지 표현: "${b}"` }));
  checks.push({ ok: all.includes("투자 권유 아님"), note: "'교육 목적 · 투자 권유 아님' 표기" });
  checks.push({ ok: !all.includes("[확인 필요]"), note: "확인 안 된 수치 없음" });
  checks.push({ ok: !!o.summary && o.summary.stats?.length === 3, note: "카톡 정리 이미지 내용(숫자 3개)" });
  checks.push({ ok: o.instagram.cards.length >= 6 && o.tiktok.scenes.length >= 4, note: "카드 6장 이상, 틱톡 4장면" });
  return checks;
}
