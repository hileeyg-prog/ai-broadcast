-- 유량 AI 방송국 · Supabase 초기 스키마 (지시서 v2.2 §4, v2.1 §7)
create extension if not exists vector;

create table jobs (
  id uuid primary key default gen_random_uuid(),
  status text not null default '접수' check (status in ('접수','제작 중','검증 중','승인 대기','승인 완료','예약 확인','발행 확인')),
  memo text, links text[] default '{}', directions jsonb, chosen int, outputs jsonb, checks jsonb,
  cost_won int default 0, series_id uuid, episode_no int,
  created_at timestamptz default now(), updated_at timestamptz default now()
);
create table job_messages (id bigserial primary key, job_id uuid references jobs on delete cascade, sender text check (sender in ('작가','디오')), body text, created_at timestamptz default now());
create table inputs (id uuid primary key default gen_random_uuid(), job_id uuid references jobs on delete cascade, kind text, label text, text text, storage_path text, mime text, duration_sec real, created_at timestamptz default now());

-- 02·13 원본과 지식 조각
create table sources (id uuid primary key default gen_random_uuid(), kind text, title text, url text, body text, hash text unique,
  visibility text default '비공개', rights text, version int default 1, created_at timestamptz default now(), updated_at timestamptz default now());
create table chunks (id bigserial primary key, source_id uuid references sources on delete cascade, ord int, page_or_time text, body text, topic text, embedding vector(1024));
create index on chunks using hnsw (embedding vector_cosine_ops);

-- 03 주장 검증
create table claims (id uuid primary key default gen_random_uuid(), job_id uuid references jobs on delete set null, claim text, evidence text, source_url text, verdict text, checked_at timestamptz);

-- 결과물·승인·발행
create table assets (id uuid primary key default gen_random_uuid(), job_id uuid references jobs on delete cascade, name text, storage_path text, sha256 text, channel text, created_at timestamptz default now());
create table approvals (id bigserial primary key, job_id uuid references jobs on delete cascade, approver text, approved_at timestamptz default now(), note text);
create table schedule (id uuid primary key default gen_random_uuid(), job_id uuid references jobs on delete cascade, channel text, at timestamptz,
  state text default '예약' check (state in ('예약','발행','취소','오류')), external_id text, url text, attempts int default 0, error text,
  created_at timestamptz default now(), updated_at timestamptz default now(), unique (job_id, channel, state));
create table publishing_control (id int primary key default 1 check (id = 1), paused boolean default false, paused_at timestamptz, reason text);

-- 07 음성 동의
create table consents (id uuid primary key default gen_random_uuid(), person text, scope text, recording_path text, label_required boolean default true, granted_at timestamptz, revoked_at timestamptz);

-- 10·11 채널과 성과 (토큰은 Vault에만, 여기엔 상태만)
create table channels (id uuid primary key default gen_random_uuid(), name text, account text, state text default '연결 전', last_test timestamptz, scopes text);
create table metrics (id bigserial primary key, schedule_id uuid references schedule on delete cascade, channel text, reach int, views int, saves int, shares int, measured_at timestamptz default now());

-- 12 시리즈와 회차
create table series (id uuid primary key default gen_random_uuid(), name text unique, total int, description text);
create table episodes (id uuid primary key default gen_random_uuid(), series_id uuid references series on delete cascade, no int, part text, chapter text,
  topic text, keywords text[], state text default '기획' check (state in ('기획','제작','발행')), job_id uuid references jobs on delete set null, in_book boolean default false, unique (series_id, no));

-- 14 커뮤니티, 15 자동화, 16 설정
create table community (id uuid primary key default gen_random_uuid(), question text, asker text, category text, draft_reply text, state text default '새 질문', created_at timestamptz default now());
create table rules (id uuid primary key default gen_random_uuid(), body text, active boolean default true, created_at timestamptz default now(), revoked_at timestamptz);
create table costs (id bigserial primary key, job_id uuid references jobs on delete set null, service text, won int, at timestamptz default now());
create table alerts (id bigserial primary key, level text, message text, resolved boolean default false, created_at timestamptz default now());
create table settings (key text primary key, value text, updated_at timestamptz default now());

-- 작가 한 명만 쓰는 앱: owner 표에 등록된 계정만 모든 표를 읽고 쓴다
create table owner (user_id uuid primary key references auth.users on delete cascade);
alter table owner enable row level security;
create policy owner_self on owner for select to authenticated using (user_id = auth.uid());
create or replace function is_owner() returns boolean language sql stable security definer set search_path = public
  as $$ select exists (select 1 from owner where user_id = auth.uid()) $$;
do $$ declare t text; begin
  foreach t in array array['jobs','job_messages','inputs','sources','chunks','claims','assets','approvals','schedule','publishing_control','consents','channels','metrics','series','episodes','community','rules','costs','alerts','settings'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy owner_all on %I for all to authenticated using (is_owner()) with check (is_owner())', t);
  end loop;
end $$;
-- 처음 한 번: 작가가 로그인한 뒤 SQL 편집기에서 insert into owner values ('<작가 user id>');
