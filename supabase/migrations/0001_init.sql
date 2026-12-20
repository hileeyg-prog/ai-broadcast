-- 유량 AI 방송국 · Supabase 초기 스키마
-- 앱 서버만 service_role 키로 접근한다. 브라우저에는 키를 주지 않는다(RLS를 켜고 정책을 두지 않음 = 외부 접근 차단).
create extension if not exists vector;

-- 작업: 상태는 지시서의 7단계
create table if not exists jobs (
  id text primary key,
  status text not null check (status in ('접수','제작 중','검증 중','승인 대기','승인 완료','예약 확인','발행 확인')),
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists jobs_created on jobs (created_at desc);

-- 원본·시리즈·회차·편성·채널·성과·커뮤니티·규칙·경보·비용·설정 등 (collection 이름으로 구분)
create table if not exists records (
  id uuid primary key,
  collection text not null,
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists records_col on records (collection, created_at);
-- 같은 결과물을 같은 채널에 두 번 예약하지 못하게(취소된 것은 제외)
create unique index if not exists schedule_once on records ((data->>'jobId'), (data->>'channel'))
  where collection = 'schedule' and coalesce(data->>'state','') <> '취소';
-- 같은 원본을 두 번 넣지 못하게
create unique index if not exists sources_hash on records ((data->>'hash')) where collection = 'sources';

-- 13 보관소 의미 검색(다음 단계에서 사용): 원본 문단과 벡터
create table if not exists chunks (
  id bigserial primary key,
  source_id uuid references records(id) on delete cascade,
  ord int, body text, embedding vector(1024)
);

alter table jobs enable row level security;
alter table records enable row level security;
alter table chunks enable row level security;

-- 결과물 파일(PNG·MP4·녹음)은 비공개 버킷에
insert into storage.buckets (id, name, public) values ('assets', 'assets', false) on conflict (id) do nothing;

-- 서버(service_role)가 표를 읽고 쓸 수 있게 권한 부여 (새 Supabase 프로젝트는 자동으로 주지 않음)
grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;
