// 시각화 카드: 숫자·막대그래프·비교표·흐름도·체크리스트·인용·연표를 한 장에 그린다.
// 같은 HTML을 정지 이미지(PNG)와 움직이는 영상(MP4) 양쪽에 쓴다. 영상은 window.__seek(ms)로 시간을 옮겨 가며 찍는다.
import type { Visual } from "../types";
import { C, esc } from "./templates";

type Theme = "dark" | "light";
const br = (s?: string) => esc(s ?? "").replace(/\\n|\n/g, "<br>");
const FONT = `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;600;700;800;900&display=block">`;

// 숫자 문자열에서 세어 올라갈 수 있는 부분을 찾는다(예: "2,413명" → 2413, 접두 "", 접미 "명").
function countable(s: string) {
  const m = (s ?? "").match(/^(\D*?)(\d[\d,]*(?:\.\d+)?)(.*)$/);
  if (!m) return null;
  const n = Number(m[2].replace(/,/g, ""));
  return Number.isFinite(n) ? { pre: m[1], n, post: m[3], dec: (m[2].split(".")[1] ?? "").length, comma: m[2].includes(",") } : null;
}
function num(s: string, cls = "") {
  const c = countable(s);
  if (!c) return `<span class="${cls}">${esc(s)}</span>`;
  return `<span class="${cls}">${esc(c.pre)}<span data-count="${c.n}" data-dec="${c.dec}" data-comma="${c.comma ? 1 : 0}">${esc(s.slice(c.pre.length, s.length - c.post.length))}</span>${esc(c.post)}</span>`;
}

const ICONS: Record<string, string> = { btc: "₿", ai: "🤖", up: "📈", down: "📉", warn: "⚠️", key: "🔑", lock: "🔒", bank: "🏦", globe: "🌍", clock: "⏳", people: "👥", check: "✅", idea: "💡", chip: "🧠", mine: "⛏️", wallet: "👛", law: "⚖️", money: "💰" };
const icon = (s?: string) => (s ? ICONS[s] ?? s : "");

function body(v: Visual, W: number, H: number, fg: string, sub: string, card: string, wide: boolean) {
  const S = (px: number) => Math.round(px * (wide ? H / 1080 : (W / 1080) * (H / W > 1.6 ? 1.18 : 1))); // 크기 비율
  const items = (v.items ?? []).slice(0, 6);
  const titleSize = v.kind === "cover" ? S(wide ? 92 : 108) : S(wide ? 64 : 72);
  const title = `<h1 class="a a1" style="margin:0;font-size:${titleSize}px;line-height:1.18;font-weight:900;letter-spacing:-0.03em">${br(v.title)}</h1>`;
  const text = v.text ? `<p class="a a2" style="margin:0;font-size:${S(wide ? 34 : 38)}px;line-height:1.55;font-weight:500;color:${sub}">${br(v.text)}</p>` : "";
  const ic = icon(v.icon);
  switch (v.kind) {
    case "cover":
      return `${ic ? `<div class="a a0 pop" style="font-size:${S(150)}px;line-height:1">${ic}</div>` : ""}${title}${text}
${v.big ? `<div class="a a3" style="font-size:${S(120)}px;font-weight:900;color:${C.gold};letter-spacing:-0.03em">${num(v.big)}</div>` : ""}`;
    case "number":
      return `${title}<div class="a a2 pop" style="display:flex;align-items:baseline;gap:${S(16)}px;margin:${S(10)}px 0">
<span style="font-size:${S(wide ? 200 : 230)}px;font-weight:900;line-height:1;color:${C.gold};letter-spacing:-0.04em">${num(v.big ?? "")}</span>
${v.unit ? `<span style="font-size:${S(64)}px;font-weight:800">${esc(v.unit)}</span>` : ""}</div>${text}`;
    case "bars": {
      const vals = items.map((i) => countable(i.value ?? "")?.n ?? 0), max = Math.max(1, ...vals);
      return `${title}<div style="display:flex;flex-direction:column;gap:${S(26)}px;margin-top:${S(10)}px">${items.map((it, i) => `
<div class="a a${i + 2}"><div style="display:flex;justify-content:space-between;font-size:${S(34)}px;font-weight:700;margin-bottom:${S(10)}px"><span>${esc(it.label)}</span>${num(it.value ?? "", "bv")}</div>
<div style="height:${S(46)}px;background:${card};border-radius:${S(23)}px;overflow:hidden"><div class="bar" style="--w:${Math.max(4, (vals[i] / max) * 100)}%;animation-delay:${300 + i * 180}ms;height:100%;border-radius:${S(23)}px;background:${i === 0 ? C.gold : i === 1 ? C.blue : "#8FA3C8"}"></div></div></div>`).join("")}</div>${text}`;
    }
    case "compare": {
      const [a, b] = [items[0] ?? { label: "" }, items[1] ?? { label: "" }];
      const box = (it: typeof a, col: string, k: number) => `<div class="a a${k} pop" style="flex:1;background:${card};border-radius:${S(28)}px;padding:${S(36)}px ${S(30)}px;display:flex;flex-direction:column;gap:${S(14)}px;border-top:${S(12)}px solid ${col}">
<span style="font-size:${S(36)}px;font-weight:800;color:${col}">${esc(it.label)}</span>
${it.value ? `<span style="font-size:${S(70)}px;font-weight:900;line-height:1.1">${num(it.value)}</span>` : ""}
${it.note ? `<span style="font-size:${S(30)}px;line-height:1.45;color:${sub}">${br(it.note)}</span>` : ""}</div>`;
      return `${title}<div style="display:flex;gap:${S(24)}px;align-items:stretch">${box(a, C.blue, 2)}<div class="a a3" style="align-self:center;font-size:${S(48)}px;font-weight:900;color:${C.gold}">VS</div>${box(b, C.red, 4)}</div>${text}`;
    }
    case "flow":
      return `${title}<div style="display:flex;flex-direction:${wide ? "row" : "column"};gap:${S(18)}px;align-items:stretch">${items.map((it, i) => `
${i ? `<div class="a a${i + 2}" style="align-self:center;font-size:${S(46)}px;color:${C.gold};font-weight:900">${wide ? "→" : "↓"}</div>` : ""}
<div class="a a${i + 2} pop" style="flex:1;background:${card};border-radius:${S(24)}px;padding:${S(24)}px ${S(28)}px;display:flex;gap:${S(20)}px;align-items:center">
<span style="flex:0 0 ${S(64)}px;height:${S(64)}px;border-radius:50%;background:${C.gold};color:${C.navy};display:flex;align-items:center;justify-content:center;font-size:${S(34)}px;font-weight:900">${i + 1}</span>
<span style="display:flex;flex-direction:column;gap:${S(6)}px"><b style="font-size:${S(38)}px;line-height:1.25">${esc(it.label)}</b>${it.note ? `<span style="font-size:${S(28)}px;color:${sub};line-height:1.4">${esc(it.note)}</span>` : ""}</span></div>`).join("")}</div>`;
    case "check":
      return `${title}<ul style="margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:${S(22)}px">${items.map((it, i) => `
<li class="a a${i + 2}" style="display:flex;gap:${S(22)}px;align-items:flex-start;background:${card};border-radius:${S(22)}px;padding:${S(26)}px ${S(28)}px">
<span class="pop" style="flex:0 0 ${S(56)}px;height:${S(56)}px;border-radius:${S(14)}px;background:${it.bad ? C.red : "#1E9E62"};color:#fff;display:flex;align-items:center;justify-content:center;font-size:${S(36)}px;font-weight:900">${it.bad ? "✕" : "✓"}</span>
<span style="font-size:${S(38)}px;font-weight:700;line-height:1.4">${esc(it.label)}${it.note ? `<br><small style="font-size:${S(28)}px;font-weight:500;color:${sub}">${esc(it.note)}</small>` : ""}</span></li>`).join("")}</ul>`;
    case "timeline":
      return `${title}<div style="position:relative;display:flex;flex-direction:column;gap:${S(26)}px;padding-left:${S(54)}px">
<div class="line" style="position:absolute;left:${S(18)}px;top:${S(10)}px;bottom:${S(10)}px;width:${S(6)}px;background:${C.gold};border-radius:3px"></div>${items.map((it, i) => `
<div class="a a${i + 2}" style="position:relative"><span style="position:absolute;left:-${S(50)}px;top:${S(8)}px;width:${S(30)}px;height:${S(30)}px;border-radius:50%;background:${C.gold};box-shadow:0 0 0 ${S(8)}px ${card}"></span>
<b style="display:block;font-size:${S(32)}px;color:${C.gold}">${esc(it.value ?? "")}</b><span style="font-size:${S(38)}px;font-weight:700;line-height:1.35">${esc(it.label)}</span>${it.note ? `<br><span style="font-size:${S(28)}px;color:${sub}">${esc(it.note)}</span>` : ""}</div>`).join("")}</div>`;
    case "quote":
      return `<div class="a a1" style="font-size:${S(180)}px;line-height:.6;color:${C.gold};font-weight:900">“</div>
<blockquote class="a a2" style="margin:0;font-size:${S(wide ? 58 : 64)}px;line-height:1.4;font-weight:800;letter-spacing:-0.02em">${br(v.title)}</blockquote>
${v.text ? `<p class="a a3" style="margin:0;font-size:${S(32)}px;color:${sub}">— ${br(v.text)}</p>` : ""}`;
    case "end":
    default:
      return `${ic ? `<div class="a a0 pop" style="font-size:${S(120)}px;line-height:1">${ic}</div>` : ""}${title}${text}
${items.length ? `<div style="display:flex;flex-direction:column;gap:${S(14)}px">${items.map((it, i) => `<div class="a a${i + 3}" style="font-size:${S(36)}px;font-weight:700">• ${esc(it.label)}</div>`).join("")}</div>` : ""}`;
  }
}

/** 시각화 한 장. W×H 크기, n/total 쪽 번호, kind별 레이아웃. */
export function visualHTML(v: Visual, n: number, total: number, W: number, H: number, opt: { theme?: Theme; label?: string; foot?: string; safeTop?: number; safeBottom?: number } = {}) {
  const wide = W > H;
  const dark = (opt.theme ?? (n === 1 || n === total ? "dark" : "light")) === "dark";
  const bg = dark ? `radial-gradient(1200px 900px at 85% -10%, #1F3A75 0%, ${C.navy} 55%)` : `linear-gradient(180deg, #FFFDF6 0%, ${C.ivory} 100%)`;
  const fg = dark ? "#fff" : C.navy, sub = dark ? "#C9D3E8" : C.mute, card = dark ? "rgba(255,255,255,.09)" : "#fff";
  const S = (px: number) => Math.round(px * (wide ? H / 1080 : (W / 1080) * (H / W > 1.6 ? 1.18 : 1)));
  const pad = wide ? `${S(80)}px ${S(110)}px` : `${opt.safeTop ?? S(90)}px ${S(80)}px ${opt.safeBottom ?? S(70)}px`;
  const deco = `<div class="spin" style="position:absolute;right:-${S(160)}px;top:-${S(160)}px;width:${S(520)}px;height:${S(520)}px;border-radius:50%;border:${S(40)}px solid ${dark ? "rgba(240,195,90,.10)" : "rgba(31,95,214,.06)"}"></div>
<div style="position:absolute;left:-${S(120)}px;bottom:-${S(120)}px;width:${S(360)}px;height:${S(360)}px;border-radius:50%;background:${dark ? "rgba(31,95,214,.18)" : "rgba(240,195,90,.16)"}"></div>`;
  const css = `body{margin:0}*{box-sizing:border-box}
.a{animation:rise .7s cubic-bezier(.2,.8,.2,1) both}.a0{animation-delay:0ms}.a1{animation-delay:80ms}.a2{animation-delay:260ms}.a3{animation-delay:420ms}.a4{animation-delay:560ms}.a5{animation-delay:700ms}.a6{animation-delay:840ms}.a7{animation-delay:980ms}
.pop{animation-name:pop}.bar{width:var(--w);animation:grow 1s cubic-bezier(.2,.8,.2,1) both}.line{animation:drop 1.2s ease-out both}.spin{animation:spin 30s linear both}
@keyframes rise{from{opacity:0;transform:translateY(40px)}to{opacity:1;transform:none}}
@keyframes pop{0%{opacity:0;transform:scale(.6)}70%{opacity:1;transform:scale(1.06)}100%{opacity:1;transform:scale(1)}}
@keyframes grow{from{width:0}to{width:var(--w)}}@keyframes drop{from{transform:scaleY(0);transform-origin:top}to{transform:scaleY(1);transform-origin:top}}
@keyframes spin{from{transform:rotate(0)}to{transform:rotate(360deg)}}`;
  const seek = `<script>
const fmt=(x,d,c)=>{let s=x.toFixed(d);if(c){const p=s.split('.');p[0]=p[0].replace(/\\B(?=(\\d{3})+(?!\\d))/g,',');s=p.join('.')}return s};
window.__seek=(ms)=>{document.getAnimations().forEach(a=>{a.pause();a.currentTime=ms});
document.querySelectorAll('[data-count]').forEach(el=>{const t=+el.dataset.count,p=Math.min(1,Math.max(0,(ms-250)/1100)),e=1-Math.pow(1-p,3);el.textContent=fmt(t*e,+el.dataset.dec,el.dataset.comma==='1')})};
window.__seek(99999);</script>`;
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8">${FONT}<style>${css}</style></head><body>
<div style="position:relative;width:${W}px;height:${H}px;overflow:hidden;font-family:'Noto Sans KR',sans-serif;background:${bg};color:${fg}">${deco}
<div style="position:relative;height:100%;padding:${pad};display:flex;flex-direction:column;gap:${S(wide ? 30 : 40)}px">
<div class="a a0" style="display:flex;justify-content:space-between;align-items:center;font-size:${S(28)}px;font-weight:800"><span style="color:${C.gold}">${esc(opt.label ?? "AI시대 비트코인")}</span><span style="color:${sub}">${n} / ${total}</span></div>
<div style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:${S(wide ? 30 : 40)}px">${body(v, W, H, fg, sub, card, wide)}</div>
${v.source ? `<div class="a a5" style="font-size:${S(22)}px;color:${sub}">출처: ${esc(v.source)}</div>` : ""}
<div style="display:flex;justify-content:space-between;font-size:${S(24)}px;color:${sub};border-top:2px solid ${dark ? "#2A3A5C" : C.line};padding-top:${S(20)}px"><span style="font-weight:800">${opt.foot ?? "유량작가 · 처음 만난 비트코인 &amp; AI"}</span><span>${n === total ? "교육 목적 · 투자 권유 아님" : wide || H / W > 1.6 ? "" : "넘겨 보세요 →"}</span></div>
</div></div>${seek}</body></html>`;
}

/** 예전 작업(시각화 정보 없음)을 위한 변환: 첫 줄 제목 + 본문 → 기본 카드 */
export function fromText(text: string, n: number, total: number): Visual {
  const [head, ...rest] = (text || "").split(/\n/);
  return { kind: n === 1 ? "cover" : "end", title: head, text: rest.join("\n") };
}
