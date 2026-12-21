import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 결과물 이미지·영상 렌더용 서버 크롬과 ffmpeg를 함수 묶음에 포함한다.
  serverExternalPackages: ["@sparticuz/chromium", "puppeteer-core", "ffmpeg-static"],
  outputFileTracingIncludes: {
    "/api/jobs/[id]/asset/[name]": ["./node_modules/@sparticuz/chromium/bin/**", "./node_modules/ffmpeg-static/ffmpeg"],
    "/api/health/render": ["./node_modules/@sparticuz/chromium/bin/**", "./node_modules/ffmpeg-static/ffmpeg"],
  },
};

export default nextConfig;
