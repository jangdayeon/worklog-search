# worklog-search

Korean and English guide for full initial setup, from Meilisearch Docker run to local app execution.

## KR - 개요

`worklog-search`는 업무 기록을 Markdown 파일과 Meilisearch 인덱스에 동시에 저장하고, 웹 UI에서 빠르게 검색하는 경량 앱입니다.

### KR - 기능
- 입력 필드: `title`, `content(markdown)`, `link(text)`, `tags(선택)`
- 저장 시 서버가 현재 시각을 `createdAt`으로 자동 저장
- 원문을 `/data/entries/*.md`로 저장
- Meilisearch 인덱싱 및 검색
- 태그 필터 검색
- 코드 블록 문법 하이라이트 렌더링
- 검색창 타이핑 시 실시간 검색 (debounce)

### KR - 기술 스택 및 버전
- Runtime: Node.js `20.x LTS` 권장
- Backend: Fastify `^4.28.1`
- Static serving: @fastify/static `^7.0.4`
- Search engine client: meilisearch JS SDK `^0.47.0`
- Env loader: dotenv `^16.4.5`
- Frontend markdown renderer: markdown-it `14.1.0` (CDN)
- Frontend code highlight: highlight.js `11.11.1` (CDN)
- Search engine server: Meilisearch `v1.12` (Docker 이미지 기준)

### KR - 사전 준비
1. Docker Desktop 설치 및 실행
2. Node.js 20+ 설치
3. 이 저장소 클론 후 프로젝트 폴더 진입

### KR - Meilisearch Docker 실행

#### 1) 기본 실행 (개발용)
```bash
docker run -it --rm -p 7700:7700 getmeili/meilisearch:v1.12
```

#### 2) API Key 포함 실행 (선택)
```bash
docker run -it --rm -p 7700:7700 \
  -e MEILI_MASTER_KEY=your_master_key \
  getmeili/meilisearch:v1.12
```

- 대시보드/헬스 체크: `http://localhost:7700`

### KR - 앱 초기 세팅

1) 환경 변수 파일 생성
```bash
cp .env.example .env
```

2) `.env` 값 설정 예시
```env
PORT=3000
MEILI_HOST=http://127.0.0.1:7700
MEILI_API_KEY=
INDEX_NAME=worklogs
```

- Meilisearch를 master key로 띄웠다면 `MEILI_API_KEY=your_master_key`로 설정

3) 의존성 설치
```bash
npm install
```

4) 개발 서버 실행
```bash
npm run dev
```

5) 접속
- App: `http://localhost:3000`

### KR - 사용 흐름
1. Insert 패널에서 제목/링크/태그/본문 입력
2. 저장하면 현재 시각이 자동 저장되고, Markdown 파일 + Meilisearch에 반영
3. Search 패널에서 검색어를 입력하면 즉시 검색
4. 태그를 체크하면 태그 기준으로 결과 필터링
5. Markdown 코드블록(````js`, ` ```ts ` 등) 렌더링 시 하이라이트 적용

### KR - 프로젝트 구조
```text
worklog-search/
  data/
    entries/          # 저장된 원본 markdown
  public/
    index.html        # UI
    main.js           # 브라우저 로직
    styles.css        # 스타일
  src/
    server.js         # API + static server
  .env.example
  package.json
  README.md
```

### KR - API
- `POST /api/entries`
- `GET /api/search?q=...&tags=tag1,tag2`
- `GET /api/tags`
- `GET /api/health`

---

## EN - Overview

`worklog-search` is a lightweight web app that stores work logs as Markdown files and in Meilisearch, then provides fast search in a simple UI.

### EN - Features
- Input fields: `title`, `content(markdown)`, `link(text)`, `tags(selectable)`
- Server automatically stores current timestamp as `createdAt`
- Saves source files under `/data/entries/*.md`
- Indexes documents in Meilisearch
- Tag-based filtering
- Syntax-highlighted code blocks in markdown view
- Live search while typing (debounced)

### EN - Stack and Versions
- Runtime: Node.js `20.x LTS` (recommended)
- Backend: Fastify `^4.28.1`
- Static serving: @fastify/static `^7.0.4`
- Search engine client: meilisearch JS SDK `^0.47.0`
- Env loader: dotenv `^16.4.5`
- Frontend markdown renderer: markdown-it `14.1.0` (CDN)
- Frontend code highlight: highlight.js `11.11.1` (CDN)
- Search engine server: Meilisearch `v1.12` (Docker image)

### EN - Prerequisites
1. Install and run Docker Desktop
2. Install Node.js 20+
3. Clone this repository and enter the project directory

### EN - Run Meilisearch with Docker

#### 1) Basic run (dev)
```bash
docker run -it --rm -p 7700:7700 getmeili/meilisearch:v1.12
```

#### 2) Run with API key (optional)
```bash
docker run -it --rm -p 7700:7700 \
  -e MEILI_MASTER_KEY=your_master_key \
  getmeili/meilisearch:v1.12
```

- Endpoint/health check: `http://localhost:7700`

### EN - App Initial Setup

1) Create env file
```bash
cp .env.example .env
```

2) Example `.env`
```env
PORT=3000
MEILI_HOST=http://127.0.0.1:7700
MEILI_API_KEY=
INDEX_NAME=worklogs
```

- If Meilisearch uses a master key, set `MEILI_API_KEY=your_master_key`

3) Install dependencies
```bash
npm install
```

4) Start dev server
```bash
npm run dev
```

5) Open app
- App: `http://localhost:3000`

### EN - Usage Flow
1. Enter title/link/tags/content in the Insert panel
2. Save to persist current timestamp automatically, then write to both Markdown and Meilisearch
3. Type in search input for live results
4. Check tags to filter search results
5. Use fenced code blocks (for example `js`, `ts`) to render highlighted code

### EN - Project Structure
```text
worklog-search/
  data/
    entries/          # stored markdown source files
  public/
    index.html        # UI
    main.js           # browser logic
    styles.css        # styles
  src/
    server.js         # API + static server
  .env.example
  package.json
  README.md
```

### EN - API
- `POST /api/entries`
- `GET /api/search?q=...&tags=tag1,tag2`
- `GET /api/tags`
- `GET /api/health`
