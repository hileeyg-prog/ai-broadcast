// 결과물 이미지 템플릿. 모든 문구는 esc()로 이스케이프한 뒤 넣는다.
import type { Summary } from "../types";
export const C = { navy: "#0B1730", blue: "#1F5FD6", gold: "#F0C35A", dgold: "#9A6A00", ivory: "#FAF6EC", mute: "#4A5670", red: "#C0392B", line: "#C9C2B0" };
export const esc = (s: string) => (s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
const br = (s: string) => esc(s).replace(/\\n|\n/g, "<br>");
const shell = (w: number, h: number, body: string) =>
  `<!doctype html><html lang="ko"><head><meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;600;700;800;900&display=block"><style>body{margin:0}*{box-sizing:border-box}</style></head><body><div style="width:${w}px;height:${h}px;overflow:hidden;font-family:'Noto Sans KR',sans-serif">${body}</div></body></html>`;
const FOOT = "유량작가 · 처음 만난 비트코인 &amp; AI";

export function summaryHTML(s: Summary) {
  const kc = s.tone === "주의" ? C.red : C.blue;
  const colors = [kc, C.navy, C.dgold];
  const stats = s.stats.slice(0, 3).map((x, i) => `<div style="flex:1;background:#fff;border-radius:20px;padding:22px 20px;display:flex;flex-direction:column;gap:6px"><span style="font-size:46px;font-weight:900;color:${colors[i]};letter-spacing:-2px;line-height:1.1">${esc(x.value)}</span><span style="font-size:24px;font-weight:600;color:${C.mute};line-height:1.35">${br(x.label)}</span></div>`).join("");
  const rem = s.remember.slice(0, 3).map((t, i) => `<li style="display:flex;gap:16px;align-items:flex-start;font-size:32px;line-height:1.4;font-weight:700"><span style="flex:0 0 44px;height:44px;border-radius:50%;background:${C.blue};color:#fff;display:flex;align-items:center;justify-content:center;font-size:26px">${i + 1}</span><span>${esc(t)}</span></li>`).join("");
  return shell(1080, 1350, `<div style="width:1080px;height:1350px;background:${C.ivory};color:${C.navy};padding:72px 80px 64px;display:flex;flex-direction:column;gap:30px">
<div style="display:flex;justify-content:space-between;align-items:center"><span style="background:${kc};color:#fff;font-size:28px;font-weight:800;padding:8px 18px;border-radius:10px">${esc(s.kicker)}</span><span style="font-size:26px;font-weight:700;color:${C.mute}">오늘의 3분 정리</span></div>
<h1 style="margin:0;font-size:80px;line-height:1.18;font-weight:900;letter-spacing:-3px">${br(s.title)}</h1>
<p style="margin:0;font-size:34px;line-height:1.55;font-weight:500;color:${C.mute}">${esc(s.lead)}</p>
<div style="display:flex;gap:18px">${stats}</div>
<div style="background:#fff;border-radius:24px;padding:32px 34px;display:flex;flex-direction:column;gap:18px"><span style="font-size:28px;font-weight:800;color:${C.blue}">오늘 기억할 것</span><ol style="margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:16px">${rem}</ol></div>
<div style="background:${C.navy};color:#fff;border-radius:24px;padding:28px 34px;font-size:36px;line-height:1.45;font-weight:800">${esc(s.closing)}</div>
<div style="margin-top:auto;display:flex;justify-content:space-between;align-items:flex-end;border-top:2px solid ${C.line};padding-top:20px"><div style="display:flex;flex-direction:column;gap:4px"><span style="font-size:28px;font-weight:800">${FOOT}</span><span style="font-size:20px;color:${C.mute}">${esc(s.source)}</span></div><span style="font-size:22px;color:${C.mute}">교육 목적 · 투자 권유 아님</span></div></div>`);
}

// 인스타 카드: 첫 줄 = 제목, 나머지 = 본문. 첫 장과 끝 장은 진한 바탕.
export function cardHTML(text: string, n: number, total: number) {
  const [head, ...rest] = (text || "").split(/\n/);
  const dark = n === 1 || n === total;
  const bg = dark ? C.navy : C.ivory, fg = dark ? "#fff" : C.navy, sub = dark ? "#C9D3E8" : C.mute;
  return shell(1080, 1350, `<div style="width:1080px;height:1350px;background:${bg};color:${fg};padding:96px 88px 72px;display:flex;flex-direction:column;gap:40px">
<div style="display:flex;justify-content:space-between;font-size:28px;font-weight:800"><span style="color:${C.gold}">AI시대 비트코인</span><span style="color:${sub}">${n} / ${total}</span></div>
<div style="width:96px;height:10px;background:${C.gold};border-radius:5px"></div>
<h1 style="margin:0;font-size:${n === 1 ? 104 : 76}px;line-height:1.2;font-weight:900;letter-spacing:-3px">${esc(head)}</h1>
<p style="margin:0;font-size:40px;line-height:1.6;font-weight:500;color:${sub}">${br(rest.join("\n"))}</p>
<div style="margin-top:auto;display:flex;justify-content:space-between;font-size:24px;color:${sub};border-top:2px solid ${dark ? "#2A3A5C" : C.line};padding-top:22px"><span style="font-weight:800">${FOOT}</span><span>${n === total ? "교육 목적 · 투자 권유 아님" : "넘겨 보세요 →"}</span></div></div>`);
}

// 틱톡 장면(1080×1920). 위아래 안전 영역(상단 220, 하단 380)을 비운다.
export function sceneHTML(text: string, n: number, total: number, aiVoice = false) {
  const [head, ...rest] = (text || "").split(/\n/);
  return shell(1080, 1920, `<div style="width:1080px;height:1920px;background:${n % 2 ? C.navy : C.ivory};color:${n % 2 ? "#fff" : C.navy};padding:260px 80px 420px;display:flex;flex-direction:column;justify-content:center;gap:48px">
<span style="align-self:flex-start;background:${C.gold};color:${C.navy};font-size:34px;font-weight:900;padding:10px 22px;border-radius:12px">${n} / ${total}</span>
<h1 style="margin:0;font-size:96px;line-height:1.22;font-weight:900;letter-spacing:-3px">${esc(head)}</h1>
<p style="margin:0;font-size:48px;line-height:1.55;font-weight:600;opacity:.85">${br(rest.join("\n"))}</p>
<span style="font-size:30px;opacity:.7">@유량작가 · 교육 목적 · 투자 권유 아님${aiVoice && n === total ? " · AI 음성 포함" : ""}</span></div>`);
}
