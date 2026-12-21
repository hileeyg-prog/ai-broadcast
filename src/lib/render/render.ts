// 렌더 작업자: 헤드리스 크롬으로 PNG, ffmpeg로 MP4. 서버(작업자)에서만 실행한다.
import { execFile } from "child_process";
import { promisify } from "util";
import { promises as fs } from "fs";
import path from "path";
import type { Job } from "../types";
import { summaryHTML, cardHTML, sceneHTML } from "./templates";
const run = promisify(execFile);
const CHROME = process.env.CHROME_PATH || "google-chrome";
// Vercel 서버에는 크롬·ffmpeg가 없어서, 서버용 크롬(@sparticuz/chromium)과 ffmpeg-static을 쓴다.
const ON_VERCEL = !!process.env.VERCEL;
export const assetDir = (id: string) => path.join(ON_VERCEL ? "/tmp" : path.join(process.cwd(), ".data"), "assets", id);

async function shot(html: string, out: string, w: number, h: number) {
  if (ON_VERCEL) {
    const chromium = (await import("@sparticuz/chromium")).default;
    const puppeteer = await import("puppeteer-core");
    const browser = await puppeteer.launch({ args: chromium.args, executablePath: await chromium.executablePath(), headless: true, defaultViewport: { width: w, height: h } });
    try {
      const page = await browser.newPage();
      await page.setContent(html, { waitUntil: "load", timeout: 45000 });
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({ path: out as `${string}.png`, clip: { x: 0, y: 0, width: w, height: h } });
    } finally { await browser.close(); }
    return;
  }
  const src = out.replace(/\.png$/, ".html");
  await fs.writeFile(src, html);
  await run(CHROME, ["--headless=new", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", `--window-size=${w},${h}`, `--screenshot=${out}`, "file://" + src], { timeout: 60000 });
}
async function ffmpegPath() {
  if (process.env.FFMPEG_PATH) return process.env.FFMPEG_PATH;
  if (ON_VERCEL) return (await import("ffmpeg-static")).default as unknown as string;
  return "ffmpeg";
}

export const ASSETS = /^(summary\.png|card-[1-9]\.png|scene-[1-9]\.png|short\.mp4)$/;

// 장면 길이(초): 첫 장면 6초, 마지막 10초, 가운데 11초. 5장면이면 약 50초.
export const sceneDurations = (n: number) => Array.from({ length: n }, (_, i) => (i === 0 ? 6 : i === n - 1 ? 10 : 11));

export async function renderAsset(job: Job, name: string): Promise<string> {
  if (!ASSETS.test(name) || !job.outputs) throw new Error("없는 결과물");
  const dir = assetDir(job.id); await fs.mkdir(dir, { recursive: true });
  const out = path.join(dir, name);
  try { await fs.access(out); return out; } catch {}
  const o = job.outputs;
  if (name === "summary.png") await shot(summaryHTML(o.summary), out, 1080, 1350);
  else if (name.startsWith("card-")) {
    const n = +name[5]; const cards = o.instagram.cards;
    if (n > cards.length) throw new Error("없는 카드");
    await shot(cardHTML(cards[n - 1], n, cards.length), out, 1080, 1350);
  } else if (name.startsWith("scene-")) {
    const n = +name[6]; await shot(sceneHTML(o.tiktok.scenes[n - 1] ?? "", n, o.tiktok.scenes.length, (o.tiktok.voice ?? []).includes("AI")), out, 1080, 1920);
  } else if (name === "short.mp4") {
    const N = Math.min(o.tiktok.scenes.length, 9);
    const scenes: string[] = [];
    for (let i = 0; i < N; i++) scenes.push(await renderAsset(job, `scene-${i + 1}.png`)); // 크롬을 하나씩 띄워 메모리를 아낀다
    const d = sceneDurations(N), X = 0.6;
    // Vercel(CPU 1개)에서는 느린 줌 효과를 빼고 빠른 설정으로 만든다.
    const z = ON_VERCEL ? "scale=1080:1920,fps=24,setsar=1" : "zoompan=z='min(zoom+0.0005,1.05)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=1080x1920:fps=30,setsar=1";
    let off = 0; const xf: string[] = []; let last = "[v0]";
    for (let i = 1; i < N; i++) { off += d[i - 1] - X; const o2 = i === N - 1 ? "[vx]" : `[x${i}]`; xf.push(`${last}[v${i}]xfade=transition=slideleft:duration=${X}:offset=${off.toFixed(2)}${o2}`); last = o2; }
    const filter = scenes.map((_, i) => `[${i}]${z}[v${i}]`).concat(xf).join(";") + ";[vx]format=yuv420p[v]";
    const args = ["-y", "-v", "error", ...scenes.flatMap((s, i) => ["-loop", "1", "-framerate", "30", "-t", String(d[i]), "-i", s]),
      "-filter_complex", filter, "-map", "[v]", "-c:v", "libx264", "-crf", "22", "-preset", ON_VERCEL ? "ultrafast" : "veryfast", "-movflags", "+faststart", out];
    await run(await ffmpegPath(), args, { timeout: 300000 });
  }
  return out;
}
