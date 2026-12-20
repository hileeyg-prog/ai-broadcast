// Supabase 연결(서버 전용). 환경 변수가 없으면 null → 파일 저장으로 동작한다.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
let c: SupabaseClient | null | undefined;
export function db(): SupabaseClient | null {
  if (c !== undefined) return c;
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  c = url && key ? createClient(url, key, { auth: { persistSession: false } }) : null;
  return c;
}
