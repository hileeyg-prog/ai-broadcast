import { all, getSettings } from "./store";
// 하루 비용 한도: 설정 daily_cap_won(기본 5,000원). 한국 시간 기준 오늘 쓴 금액을 더한다.
export const OUTPUT_ESTIMATE_WON = 1200;
function kstDay(ms: number) { return new Date(ms + 9 * 3600_000).toISOString().slice(0, 10); }
export async function budgetToday() {
  const [costs, st] = await Promise.all([all("costs"), getSettings()]);
  const today = kstDay(Date.now());
  const spent = costs.filter((c) => kstDay(Number(c.createdAt)) === today).reduce((a, c) => a + Number(c.won || 0), 0);
  const cap = Number(st.daily_cap_won || 5000);
  return { spent, cap, over: spent >= cap };
}
