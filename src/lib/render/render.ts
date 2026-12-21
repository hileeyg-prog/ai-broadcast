// 렌더 작업자: 헤드리스 크롬으로 PNG, ffmpeg로 MP4. 서버(작업자)에서만 실행한다.
import { execFile } from "child_process";
import { promisify } from "util";
import { promises as fs } from "fs";
import path from "path";
import type { Job, Outputs } from "../types";
import { summaryHTML } from "./templates";
import { visualHTML, fromText } from "./visual";
const run = promisify(execFile);
const CHROME = process.env.CHROME_PATH || "google-chrome";
// Vercel 서버에는 크롬·ffmpeg가 없어서, 서버용 크롬(@sparticuz/chromium)과 ffmpeg-static을 쓴다.
const ON_VERCEL = !!process.env.VERCEL;
export const assetDir = (id: string) => path.join(ON_VERCEL ? "/tmp" : path.join(process.cwd(), ".data"), "assets", id);

type Browser = import("puppeteer-core").Browser;
// 크롬 한 번 띄워 여러 장을 찍는다. Vercel은 서버용 크롬, 그 밖에는 설치된 크롬.
async function withBrowser<T>(fn: (b: Browser) => Promise<T>): Promise<T> {
  const puppeteer = await import("puppeteer-core");
  let b: Browser;
  if (ON_VERCEL) {
    const chromium = (await import("@sparticuz/chromium")).default;
    b = await puppeteer.launch({ args: chromium.args, executablePath: await chromium.executablePath(), headless: true });
  } else {
    b = await puppeteer.launch({ executablePath: CHROME.startsWith("/") ? CHROME : "/usr/bin/google-chrome", args: ["--no-sandbox", "--disable-gpu"], headless: true });
  }
  try { return await fn(b); } finally { await b.close(); }
}
async function openPage(b: Browser, html: string, w: number, h: number) {
  const page = await b.newPage();
  await page.setViewport({ width: w, height: h });
  await page.setContent(html, { waitUntil: "load", timeout: 45000 });
  await page.evaluate(() => document.fonts.ready);
  return page;
}
async function shot(html: string, out: string, w: number, h: number) {
  await withBrowser(async (b) => {
    const page = await openPage(b, html, w, h);
    await page.screenshot({ path: out as `${string}.png`, clip: { x: 0, y: 0, width: w, height: h } });
  });
}
// 움직이는 장면: 등장 효과 구간(MOTION_MS)만 프레임으로 찍고, 나머지는 마지막 프레임을 늘여 쓴다(서버 부담을 줄이려고).
const FPS = 24, MOTION_MS = 1600;
async function motionFrames(b: Browser, html: string, dir: string, w: number, h: number) {
  await fs.mkdir(dir, { recursive: true });
  const page = await openPage(b, html, w, h);
  const n = Math.round((MOTION_MS / 1000) * FPS);
  for (let f = 0; f <= n; f++) {
    await page.evaluate((ms) => (window as unknown as { __seek: (m: number) => void }).__seek(ms), (f * 1000) / FPS);
    await page.screenshot({ path: path.join(dir, `f${String(f).padStart(3, "0")}.jpg`) as `${string}.jpg`, type: "jpeg", quality: 88, clip: { x: 0, y: 0, width: w, height: h } });
  }
  await page.close();
}
// 장면들을 이어 붙인 영상: 장면마다 등장 효과 → 멈춤, 장면 사이 밀어내기, 아래 금색 진행 막대.
async function motionVideo(htmls: string[], durs: number[], out: string, w: number, h: number) {
  const tmp = out + ".frames"; await fs.rm(tmp, { recursive: true, force: true });
  await withBrowser(async (b) => { for (let i = 0; i < htmls.length; i++) await motionFrames(b, htmls[i], path.join(tmp, String(i)), w, h); });
  const X = 0.5, N = htmls.length, total = durs.reduce((a, c) => a + c, 0) - X * (N - 1);
  let off = 0; const xf: string[] = []; let last = "[v0]";
  for (let i = 1; i < N; i++) { off += durs[i - 1] - X; const o2 = i === N - 1 ? "[vx]" : `[x${i}]`; xf.push(`${last}[v${i}]xfade=transition=slideleft:duration=${X}:offset=${off.toFixed(2)}${o2}`); last = o2; }
  const prep = htmls.map((_, i) => `[${i}]fps=${FPS},tpad=stop_mode=clone:stop_duration=${(durs[i] - MOTION_MS / 1000).toFixed(2)},trim=duration=${durs[i]},setsar=1[v${i}]`);
  if (N === 1) xf.push("[v0]null[vx]");
  const bar = `drawbox=x=0:y=ih-14:w='iw*t/${total.toFixed(2)}':h=14:color=0xF0C35A@1:t=fill`;
  const filter = prep.concat(xf).join(";") + `;[vx]${bar},format=yuv420p[v]`;
  const args = ["-y", "-v", "error", ...htmls.flatMap((_, i) => ["-framerate", String(FPS), "-i", path.join(tmp, String(i), "f%03d.jpg")]),
    "-filter_complex", filter, "-map", "[v]", "-c:v", "libx264", "-crf", "23", "-preset", ON_VERCEL ? "ultrafast" : "veryfast", "-r", String(FPS), "-movflags", "+faststart", out];
  await run(await ffmpegPath(), args, { timeout: 280000 });
  await fs.rm(tmp, { recursive: true, force: true });
}
async function ffmpegPath() {
  if (process.env.FFMPEG_PATH) return process.env.FFMPEG_PATH;
  if (ON_VERCEL) return (await import("ffmpeg-static")).default as unknown as string;
  return "ffmpeg";
}

export const ASSETS = /^(summary\.png|card-[1-9]\.png|scene-[1-9]\.png|yt-[1-9]\.png|short\.mp4|reels\.mp4|youtube\.mp4)$/;

// 장면 길이(초): 첫 장면 6초, 마지막 10초, 가운데 11초. 5장면이면 약 50초.
export const sceneDurations = (n: number) => Array.from({ length: n }, (_, i) => (i === 0 ? 6 : i === n - 1 ? 10 : 11));

// 시각화 정보가 없던 예전 작업도 보이도록 글에서 기본 카드를 만든다.
const cardsOf = (o: Outputs) => o.instagram.cards.map((c, i, a) => o.instagram.visuals?.[i] ?? fromText(c, i + 1, a.length));
const scenesOf = (o: Outputs) => o.tiktok.scenes.slice(0, 9).map((c, i, a) => o.tiktok.visuals?.[i] ?? fromText(c, i + 1, a.length));
const slidesOf = (o: Outputs) => o.youtube.outline.slice(0, 9).map((c, i, a) => o.youtube.slides?.[i] ?? fromText(c.replace(/^\d+:\d+\s*/, "").replace(/\s*—\s*/, "\n"), i + 1, a.length));
const cardHTMLv = (o: Outputs, i: number, total: number) => visualHTML(cardsOf(o)[i], i + 1, total, 1080, 1350);
const sceneHTMLv = (o: Outputs, i: number, total: number) => visualHTML(scenesOf(o)[i], i + 1, total, 1080, 1920, { theme: i % 2 ? "light" : "dark", safeTop: 230, safeBottom: 400, foot: "@유량작가" + ((o.tiktok.voice ?? []).includes("AI") && i === total - 1 ? " · AI 음성 포함" : "") });
const slideHTMLv = (o: Outputs, i: number, total: number) => visualHTML(slidesOf(o)[i], i + 1, total, 1920, 1080, { theme: i === 0 || i === total - 1 ? "dark" : "light", label: (o.youtube.outline[i] ?? "").match(/^\d+:\d+/)?.[0] ?? "AI시대 비트코인" });

export async function renderAsset(job: Job, name: string): Promise<string> {
  if (!ASSETS.test(name) || !job.outputs) throw new Error("없는 결과물");
  const dir = assetDir(job.id); await fs.mkdir(dir, { recursive: true });
  const out = path.join(dir, name);
  try { await fs.access(out); return out; } catch {}
  const o = job.outputs;
  const n = Number(name.match(/-(\d)\./)?.[1] ?? 0);
  if (name === "summary.png") await shot(summaryHTML(o.summary), out, 1080, 1350);
  else if (name.startsWith("card-")) {
    if (n > o.instagram.cards.length) throw new Error("없는 카드");
    await shot(cardHTMLv(o, n - 1, o.instagram.cards.length), out, 1080, 1350);
  } else if (name.startsWith("scene-")) {
    const N = scenesOf(o).length; if (n > N) throw new Error("없는 장면");
    await shot(sceneHTMLv(o, n - 1, N), out, 1080, 1920);
  } else if (name.startsWith("yt-")) {
    const N = slidesOf(o).length; if (n > N) throw new Error("없는 챕터");
    await shot(slideHTMLv(o, n - 1, N), out, 1920, 1080);
  } else if (name === "short.mp4") {
    const N = scenesOf(o).length;
    await motionVideo(Array.from({ length: N }, (_, i) => sceneHTMLv(o, i, N)), sceneDurations(N), out, 1080, 1920);
  } else if (name === "reels.mp4") {
    // 인스타 릴스: 카드 8장을 세로 영상으로(장당 4초)
    const N = cardsOf(o).length;
    await motionVideo(Array.from({ length: N }, (_, i) => visualHTML(cardsOf(o)[i], i + 1, N, 1080, 1920, { safeTop: 230, safeBottom: 400 })), Array(N).fill(4), out, 1080, 1920);
  } else if (name === "youtube.mp4") {
    // 유튜브 가로 요약 영상: 챕터마다 7초
    const N = slidesOf(o).length;
    await motionVideo(Array.from({ length: N }, (_, i) => slideHTMLv(o, i, N)), Array(N).fill(7), out, 1920, 1080);
  }
  return out;
}
