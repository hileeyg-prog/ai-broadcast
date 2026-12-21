// 디오(AI 편집장). ANTHROPIC_API_KEY가 서버에 있을 때만 실제로 호출한다.
import Anthropic from "@anthropic-ai/sdk";
import type { Visual, Direction, Outputs } from "./types";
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
export async function askText(prompt: string, maxTokens = 4000, jobId?: string, search = 0, effort?: "low" | "medium" | "high"): Promise<string> {
  const c = client();
  if (!c) throw new Error("NO_KEY");
  // search > 0이면 Anthropic 서버의 웹 검색 도구를 켠다(검색 1회 약 1.5센트).
  // 링크가 있으면 웹 페이지 읽기 도구도 켠다(대화에 나온 주소만 읽을 수 있다).
  const tools = search > 0 ? [
    { type: "web_search_20260318", name: "web_search", max_uses: search },
    ...(/https?:\/\//.test(prompt) ? [{ type: "web_fetch_20260318", name: "web_fetch", max_uses: 3 }] : []),
  ] : undefined;
  const messages: Anthropic.MessageParam[] = [{ role: "user", content: prompt }];
  const sys = await system();
  let text = "";
  for (let turn = 0; turn < 4; turn++) {
    // 긴 답은 스트리밍으로 받는다(요청 시간 초과 방지). effort를 낮추면 생각 시간이 줄어 빨라진다.
    const r = await c.messages.stream({ model: MODEL, max_tokens: maxTokens, system: sys, messages,
      ...(effort ? { output_config: { effort } } : {}),
      ...(tools ? { tools: tools as unknown as Anthropic.ToolUnion[] } : {}) } as Anthropic.MessageStreamParams).finalMessage();
    await logCost(r.usage, jobId);
    const searches = (r.usage as { server_tool_use?: { web_search_requests?: number } }).server_tool_use?.web_search_requests ?? 0;
    if (searches) await insert("costs", { service: "웹 검색", won: Math.ceil(searches * 15), jobId: jobId ?? "" });
    text += r.content.map((b) => (b.type === "text" ? b.text : "")).join("");
    if (r.stop_reason === "refusal") throw new Error("디오가 이 요청을 처리하지 않았습니다(안전 정책).");
    if (r.stop_reason !== "pause_turn") break;
    messages.push({ role: "assistant", content: r.content }); // 검색이 길어지면 이어서 진행
  }
  return text;
}
async function askJSON<T>(prompt: string, maxTokens = 4000, search = 0, effort?: "low" | "medium" | "high"): Promise<T> {
  const text = await askText(prompt + "\n\n마지막 답은 JSON 하나만 출력하라. 설명 문장이나 코드 울타리 없이.", maxTokens, undefined, search, effort);
  return JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
}

export async function proposeDirections(material: string, feedback = ""): Promise<{ summary: string; directions: Direction[] }> {
  return askJSON(`작가가 넣은 자료:\n${material}\n\n${feedback ? `작가가 앞선 방향안에 준 의견(반드시 반영):\n${feedback}\n\n` : ""}먼저 자료에 링크가 있으면 web_fetch로 그 페이지를 읽어 제목·채널·날짜·설명을 확인하고(유튜브는 제목과 설명란), 웹 검색으로 같은 주제의 최신 보도와 공식 자료를 확인하라.
링크를 끝내 읽지 못해도 '가안'이라고 쓰지 말고, 검색으로 확인한 시사 사실로 방향을 확정하라. 못 읽은 부분만 요약에 한 줄로 밝힌다.
그다음 자료 요지를 2문장으로 요약하고, 방향 3안을 제시하라.
각 방향에는 그 주장을 뒷받침하는 팩트 2~3개를 붙인다. 팩트는 숫자·기관 발표·직접 인용 중 하나이며, 반드시 검색으로 확인한 것만 쓰고 출처(기관·매체명), 날짜, 주소를 단다.
검색으로 확인하지 못한 내용은 팩트에 넣지 않는다. 숫자를 지어내지 않는다.
제목은 반드시 후킹한다: 22자 이내, 첫 3글자에 시선을 잡는다. 세 안은 서로 다른 기법을 쓴다 — ①구체적 숫자 ②뜻밖의 반전·대비 ③독자에게 직접 묻는 질문. 팩트의 숫자나 인용을 제목에 끌어온다.
밋밋한 교훈형("~해야 한다", "~를 보자")과 추상어만 있는 제목은 금지. 다만 과장·공포 조장·가격 전망·매수 유도는 쓰지 않는다(FOMO 금지).
claim은 한 줄로 날카롭게, 독자는 구체적으로 쓴다.
형식: {"summary":"...","directions":[{"reader":"누구에게","claim":"핵심 주장 한 줄","title":"제목","facts":[{"text":"팩트 한 문장(숫자·인용 포함)","source":"기관 또는 매체","date":"YYYY-MM-DD","url":"https://..."}]}]}`, 6000, 6);
}

export async function makeOutputs(material: string, d: Direction, extra: string): Promise<Outputs> {
  // 채널 문안과 교육 만화를 동시에 써서 시간을 절반으로 줄인다(Vercel 5분 한도).
  const base = `자료:\n${material}\n\n선택한 방향: 독자=${d.reader} / 주장=${d.claim} / 제목=${d.title}
확인된 팩트(이것만 숫자·인용의 근거로 쓰고, 출처를 함께 밝힌다):\n${(d.facts ?? []).map((f) => `- ${f.text} (${f.source}${f.date ? ", " + f.date : ""}${f.url ? ", " + f.url : ""})`).join("\n") || "- 없음: 숫자는 [확인 필요]로 표시"}\n작가 추가 요청: ${extra || "없음"}`;
  const [ch, cm] = await Promise.all([
        (async () => { const c = await askJSON<Omit<Outputs, "comic">>(base + `\n채널별 결과물을 만들어라.\n형식: {"instagram":{"cards":["카드1 문구",...8장],"caption":"..."},
"tiktok":{"scenes":["장면1 자막(훅)",...정확히 5개: 1 훅·2 문제·3 팩트·4 반전·5 작가 결론],"script":"50초 대본(장면 순서대로)","post":"게시글"},
"youtube":{"titles":["제목1","제목2","제목3"],"description":"설명란(챕터 시간표 포함)","outline":["00:00 챕터 제목 — 이 구간에서 할 말 한 문장",...6~8개, 8~12분 본편 기준]},
"kakao":{"post":"카톡 공유글. 문단 둘, 문장은 '-. '로 시작. 원천 영상 링크가 있으면 반드시 포함","sourceLink":"원천 링크 또는 빈칸"},
"summary":{"kicker":"머리표 6자 이내","tone":"주의 또는 기본","title":"정리 이미지 제목 20자 이내, 줄바꿈은 \\n","lead":"두 문장 요약","stats":[{"value":"핵심 숫자","label":"설명 12자 이내"},...3개],"remember":["오늘 기억할 것",...3개],"closing":"철학적 한 줄 결론","source":"출처: ..."}}\n인스타 카드 문구는 첫 줄이 큰 제목, 다음 줄부터 본문이다.`, 9000, 0, "medium");
      try { Object.assign(c, await makeVisuals(base, c)); } catch (e) { console.error("visuals", e); }
      return c; })(),
    askJSON<{ comic: Outputs["comic"] }>(base + `\n교육 만화 대본을 만들어라.\n형식: {"comic":{"series":"연재 이름(자료에 작가 연재가 있으면 그것, 없으면 Bitcoin Q&A)","no":"번호 예: 015/100 또는 제2화","title":"질문형 제목 22자 이내, 줄바꿈은 \\n",
"hero":{"scene":"맨 위 큰 장면 그림 설명(인물·소품·배경)","lines":[{"who":"민준|서연|비트냥|인물명","text":"말풍선 40자 이내"},...3개]},
"steps":[{"title":"단계 제목 10자 이내","scene":"그림 설명 한 문장","diagram":"컷 가운데 넣을 모식도 한 줄(예: 해시 ≤ 목표값, 입력A→해시). 없으면 빈칸","lines":[{"who":"비트냥","text":"설명 말풍선 25자 이내"},{"who":"민준 또는 서연","text":"질문이나 깨달음 말풍선 20자 이내"}]},...정확히 4개],
"points":["핵심 포인트 18자 이내",...3개],"analogy":"쉽게 비유하면? 일상 비유 두 문장","oneLine":"한 줄 정리. 핵심어는 **굵게**",
"b":{"concepts":[{"name":"개념 8자 이내","desc":"설명 두 줄 이내","icon":"이모지 하나"},...3개],
"talk":[{"sec":"15초","title":"발표 소제목","note":"한 문장 보충"},{"sec":"30초",...},{"sec":"15초",...}],
"debate":{"q":"함께 토론할 질문","answer":"참고 답변·이유 두 문장"},
"reflect":{"blank":"빈칸 두 개(____)가 있는 생각 정리 문장 두 줄, 줄바꿈은 \\n","examples":["생각의 예 1","생각의 예 2"]}}}\n교육 만화(A면·B면): 교과서 학습만화처럼 쉽게. 인물은 고정 캐릭터 민준(파란 티 소년), 서연(분홍 옷 소녀), 비트냥(파란 두건에 B 코인을 단 흑백 고양이, 설명 담당)을 쓴다. 단계는 원리 순서대로 ①~④(2×2 컷), 각 컷은 비트냥의 설명 한 마디와 아이의 질문 또는 깨달음 한 마디(흔한 오해를 바로잡는 "~는 아니네" 형식 권장), 가운데 모식도. 한 줄 정리는 "~는 ~이며, ~는 아닙니다"처럼 오해를 짚는다. 결론(한 줄 정리)은 작가 철학(검증·주권·참여)으로 맺는다. 숫자는 확인된 팩트만. 가격 전망·FOMO 금지.`, 6000, 0, "medium"),
  ]);
  return { ...ch, comic: cm.comic } as Outputs;
}

// 시각화 설계: 인스타 카드·틱톡 장면·유튜브 챕터마다 숫자·그래프·비교·흐름도 중 맞는 모양을 고른다.
const VISUAL_SPEC = `시각화 한 장 형식: {"kind":"cover|number|bars|compare|flow|check|timeline|quote|end","title":"큰 글자 22자 이내(줄바꿈 \\n)","text":"보충 한두 문장(선택)","big":"큰 숫자(number·cover, 예: 2,413명)","unit":"단위(선택)","icon":"btc|ai|up|down|warn|key|lock|bank|globe|clock|people|check|idea|chip|mine|wallet|law|money 또는 이모지 하나","items":[{"label":"항목 18자 이내","value":"숫자나 날짜(bars는 숫자 필수, timeline은 날짜)","note":"짧은 설명(선택)","bad":false}],"source":"출처 기관·매체(숫자를 쓴 장은 필수)"}
kind 고르는 법: 첫 장 cover(icon 필수), 숫자 하나가 핵심이면 number, 여러 숫자 비교는 bars(items 2~5개, value 숫자), 두 가지 대비는 compare(items 정확히 2개), 원리·절차는 flow(items 3~4개), 해야 할 것/하지 말 것은 check(items 3~4개, 하지 말 것은 bad:true), 시간 순서는 timeline(items 3~5개), 인물 발언은 quote(title=인용문, text=말한 사람), 마지막 장 end(작가 결론, items에 행동 2~3개).
같은 kind를 연달아 두 번 넘게 쓰지 않는다. 숫자는 확인된 팩트만 쓰고 지어내지 않는다. 가격 전망 금지.`;
async function makeVisuals(base: string, ch: Omit<Outputs, "comic">) {
  return askJSON<{ instagram: { visuals: Visual[] }; tiktok: { visuals: Visual[] }; youtube: { slides: Visual[] } }>(base + `
이미 쓴 문안을 '보여 주는 그림'으로 바꿔라. 문안의 내용과 순서를 그대로 따른다.
인스타 카드 문안(${ch.instagram.cards.length}장):\n${ch.instagram.cards.map((c, i) => `${i + 1}. ${c.replace(/\n/g, " / ")}`).join("\n")}
틱톡 장면(${ch.tiktok.scenes.length}개):\n${ch.tiktok.scenes.map((c, i) => `${i + 1}. ${c.replace(/\n/g, " / ")}`).join("\n")}
유튜브 챕터(${ch.youtube.outline.length}개):\n${ch.youtube.outline.map((c, i) => `${i + 1}. ${c}`).join("\n")}
${VISUAL_SPEC}
형식: {"instagram":{"visuals":[카드 수만큼]},"tiktok":{"visuals":[장면 수만큼]},"youtube":{"slides":[챕터 수만큼]}}`, 9000, 0, "low").then((v) => ({
    instagram: { ...ch.instagram, visuals: v.instagram?.visuals?.slice(0, ch.instagram.cards.length) },
    tiktok: { ...ch.tiktok, visuals: v.tiktok?.visuals?.slice(0, ch.tiktok.scenes.length) },
    youtube: { ...ch.youtube, slides: v.youtube?.slides?.slice(0, ch.youtube.outline.length) },
  }));
}

// 검증: 금지 표현과 필수 고지를 기계적으로 확인한다.
export function checkOutputs(o: Outputs) {
  const all = JSON.stringify(o);
  const banned = ["무조건 오른다", "지금 사", "100배", "놓치면", "확정 수익", "원금 보장"];
  const checks = banned.filter((b) => all.includes(b)).map((b) => ({ ok: false, note: `금지 표현: "${b}"` }));
  checks.push({ ok: all.includes("투자 권유 아님"), note: "'교육 목적 · 투자 권유 아님' 표기" });
  checks.push({ ok: !all.includes("[확인 필요]"), note: "확인 안 된 수치 없음" });
  checks.push({ ok: !!o.summary && o.summary.stats?.length === 3, note: "카톡 정리 이미지 내용(숫자 3개)" });
  checks.push({ ok: o.instagram.cards.length >= 6 && o.tiktok.scenes.length >= 5 && o.youtube.outline.length >= 6, note: "카드 6장 이상, 틱톡 5장면, 유튜브 챕터 6개 이상" });
  checks.push({ ok: (o.comic?.steps?.length ?? 0) === 4 && (o.comic?.b?.concepts?.length ?? 0) === 3, note: "교육 만화 A면 4컷·B면 개념 3개" });
  return checks;
}
