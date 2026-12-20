# AI 방송국 (유량작가)

휴대폰·PC 겸용 PWA. 작가용 4화면(넣기 · 디오와 대화 · 결과 확인 · 방송국)과 작업 API.
기준 문서: 개발 착수 지시서 v2.2.

## 실행
```
npm install
cp .env.example .env.local   # 키는 여기에만, 대화창이나 코드에 쓰지 않는다
npm run dev
```

## 환경 변수 (.env.example 참고)
- `ANTHROPIC_API_KEY` 디오(Claude API). 없으면 자료만 받아 두고 "연결 전"으로 표시
- `DIO_MODEL` 기본 claude-sonnet-5-5
- `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` 있으면 Supabase에 저장, 없으면 `.data/` 파일 저장
- `APP_PASSCODE`, `APP_SECRET` 있으면 작가 전용 잠금(접속 암호 한 번, 90일 기억)

## 1주차까지 된 것
- 첫 화면 혼합 입력(글·녹음·사진·카메라·링크·파일·붙여넣기), 칩, 기기 안 임시 저장(IndexedDB, 13초마다)
- 작업 접수 → 디오 방향 3안 → 결과물(인스타·틱톡·유튜브·카톡 문안) → 검증 → 승인
- 결과 확인 화면: 채널 탭, 복사, 승인, 카톡 공유 세트(휴대폰 공유 기능으로 공유글+이미지+MP4)
- 방송국: 이번 달 비용(25만 원 상한, 20만 원 알림), 연결 상태, 지난 작업

## 다음
- Supabase: 작업·파일 저장(현재 .data/ 파일 저장을 교체), 로그인
- 첨부 파일 업로드와 Whisper 받아쓰기, 유튜브 자막 읽기
- 카드 PNG·40초 MP4 렌더 작업자(헤드리스 크롬 + ffmpeg) → /api/jobs/{id}/asset/*
- 자동 게시는 플랫폼 심사 뒤(2단계), AI 영상(3단계)

## 관리자 16메뉴 (/admin)
01 대시보드(상태별 건수·대기 사유·오늘 일정·경보·시리즈 진행률·발행 일시 정지) · 02 원본 관리(중복 확인) · 03 리서치(주장 검증) ·
04 글쓰기(칼럼·블로그·대본·채굴체·교열·번역) · 05 이미지 · 06 영상(장면표·MP4) · 07 음성(Whisper 받아쓰기·동의/철회) · 08 SNS 문안 ·
09 편성·예약(승인 완료만, 중복 방지, 취소) · 10 채널(토큰은 저장 안 함) · 11 성과(주간 비교) · 12 크립토 아카데미(시리즈·회차·겹침 확인·단행본) ·
13 보관소(문단 검색·백업) · 14 커뮤니티(분류·답글 초안) · 15 자동화(작업 큐·재처리·지속 규칙·경보·비용) · 16 환경 설정(브랜드·고지·문체 예문·예산)

## 서버 준비물
- Node 20+, ffmpeg, 크롬(CHROME_PATH), Python + faster-whisper (받아쓰기 작업자)
- Supabase: supabase/migrations/0001_init.sql 실행 → 작가 로그인 뒤 owner 표에 작가 id 한 줄
- 렌더·받아쓰기는 Vercel 함수가 아닌 별도 작업자 서버(예: Fly.io·Railway)에서 돌린다

## 배포 상태
- 앱 주소: https://ai-broadcast-nine.vercel.app (Vercel, main 브랜치에 올리면 자동 배포)
- 필요한 환경 변수: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, APP_PASSCODE, APP_SECRET, ANTHROPIC_API_KEY, GEMINI_API_KEY(유튜브 분석) (GEMINI는 무료 등급 프로젝트 키)
- 연결 점검: /api/health (비밀 값은 보이지 않고 있음·없음과 오류 요약만 표시)
- 이미지·영상 렌더와 받아쓰기는 Vercel에서 돌지 않으므로 별도 작업 서버가 필요합니다.
