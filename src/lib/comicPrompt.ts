// 만화 A면 그림 프롬프트(챗GPT·제미나이에 붙여 넣기용). 작가 확정 스타일: Bitcoin Q&A 021~033 예시.
import type { Comic } from "./types";
const plain = (s: string) => (s ?? "").replace(/\*\*/g, "").replace(/\\n|\n/g, " ").trim();
export function comicPrompt(c: Comic) {
  const [num, total = "100"] = (c.no || "001/100").split("/");
  const say = (l: { who: string; text: string }) => `${l.who}: '${plain(l.text)}'`;
  const steps = c.steps.slice(0, 4).map((s, i) =>
    `Panel ${i + 1} — yellow circle number ${i + 1} + highlighted title '${plain(s.title)}'. Scene: ${plain(s.scene)}.${s.diagram ? ` Small labeled diagram in the middle (label '모식도'): ${plain(s.diagram)}.` : ""} Speech bubbles: ${s.lines.map(say).join(" / ")}.`).join("\n");
  return `세로형(3:4) 한국어 교육 학습만화 한 장을 그려 주세요. 아래 글자는 한 글자도 바꾸지 말고 그대로 써 주세요.

STYLE: Hand-drawn Korean educational comic page, colored pencil and crayon on white paper, thick wobbly black ink outlines, bright cheerful colors, light-blue diagonal pencil hatching backgrounds in every panel, warm and friendly like a children's textbook. Portrait 3:4, high resolution, all text in clear hand-lettered Korean.

FIXED CHARACTERS (same look every episode):
- 민준: boy with short black hair, blue t-shirt.
- 서연: girl with long brown wavy hair, pink top.
- 비트냥: black-and-white tuxedo cat mascot, big yellow eyes, blue bandana, gold coin with 'B' on its chest, often raising one paw while explaining.

LAYOUT (top to bottom):
1. Top-left: pink tilted label 'BitCoin Q&A' and a kraft-paper tag with big red number '${num}' and '/${total}' under it.
2. Big title across the top in chunky hand-drawn letters, key words in orange and sky-blue, rest in black, yellow highlighter stroke under it: '${plain(c.title)}'
3. Wide hero scene: ${plain(c.hero.scene)}. Speech bubbles: ${c.hero.lines.map(say).join(" / ")}.
4. 2×2 grid of four panels with thick borders:
${steps}
5. Bottom row of three boxes with pink/green tape-style headers:
- '핵심 포인트' with three red check marks: ${c.points.map((p) => `'${plain(p)}'`).join(", ")}
- '쉽게 비유하면?' with a light bulb icon and small drawing: '${plain(c.analogy)}'
- '한 줄 정리' with a red push pin: '${plain(c.oneLine)}' (important words in red and blue)
6. Very bottom: a strip of little pine trees and blue mountains, a wooden signpost 'Bitcoin' 'Q&A', and '${num}/${total}' in the bottom-right corner.

Do not add prices, price predictions or investment advice. Spell all Korean text exactly as written.`;
}
