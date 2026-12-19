# CLAUDE.md

<!-- ai-workflow: version=1.4.0 strategy=feature-strategy tracker=github stack=frontend -->

## 프로젝트 목적 / 현재 범위

드론 비행 가능/제한/불가 구역을 실시간 지도 기반으로 제공하는 서비스. 현재 구현 범위는 Kakao Map 지도 뷰 위에 공공 API 데이터를 폴리곤으로 표시하는 것까지다. 필터, 로그인, DB, AI 추천, 커뮤니티 기능은 아직 범위 밖이다 (자세한 내용은 [ROADMAP.md](./docs/ROADMAP.md), [ARCHITECTURE.md](./docs/ARCHITECTURE.md#out-of-scope-future) 참고). 범위 밖 기능을 임의로 구현하지 않는다.

## 명령어

- `pnpm dev` — 개발 서버 실행
- `pnpm build` — 프로덕션 빌드
- `pnpm preview` — 프로덕션 빌드 로컬 미리보기
- `pnpm lint` — Biome 린트 검사
- `pnpm lint:fix` — Biome 린트 자동 수정
- `pnpm format` — Prettier로 코드 포맷
- `pnpm test` — Vitest 실행 (watch 모드 없음, 1회 실행)
- `pnpm test:watch` — Vitest watch 모드 (개발 중 수동 실행용)
- `pnpm test:coverage` — 커버리지 리포트 (`coverage/`, git 제외)
- `pnpm typecheck` — TypeScript 타입 검사 (`tsc`)
- `pnpm format:check` — Prettier 검사만 수행 (CI에서 사용)

## 코드 작성 후 규칙

- 코드를 작성하거나 수정한 뒤에는 커밋 전에 `pnpm format`(Prettier), `pnpm lint`(Biome), `pnpm typecheck`를 실행해 포맷/린트 이슈를 정리한다. husky + lint-staged pre-commit 훅이 커밋 시 변경 파일에 대해 이를 자동 실행한다.
- **신규 코드**(이번 작업에서 새로 추가한 파일/함수/컴포넌트 — 기존 파일 안에 섞여 있어도 신규 추가분 기준)는 작업을 마무리할 때 `/code-organizer` 스킬(dopeboy0608-skills 플러그인)로 import 순서와 훅/상태/이펙트 구조를 정렬하고, 이후 필요하다고 판단되면 `/fowler-refactor`(같은 플러그인)로 구조 개선을 제안받아 검토한다(코드 적용은 사용자 승인 후에만).
- **기존 코드 수정**은 대량 diff로 협업자와 충돌할 수 있으므로 `/code-organizer`를 자동 적용하지 않는다. 사용자가 필요하다고 판단해 명시적으로 요청할 때만 정렬한다. `/fowler-refactor`도 기본적으로 사용하지 않고, 사용자가 명시적으로 호출할 때만 예외로 적용을 검토한다.
- 코드에는 WHY(왜 이렇게 했는지: 숨은 제약, 비직관적인 동작 이유, 트레이드오프 등)를 설명하는 주석을 남긴다. WHAT(무엇을 하는지)은 이름으로 표현하고 주석으로 반복하지 않는다. 이 규칙은 Claude Code의 기본 "주석 없이 작성" 동작보다 우선한다.

## 테스트 하네스 적용 기준

별도 요청이 없어도 아래 상황에 해당하면 자동으로 적용한다 (이슈 #11, [ARCHITECTURE.md](./docs/ARCHITECTURE.md) 참고).

- 새 기능을 시작하기 전에는 [docs/spec/TEMPLATE.md](./docs/spec/TEMPLATE.md)를 복사해 `docs/spec/<이슈번호>-<기능명>.md`로 스펙(입력/기대 동작/엣지케이스)을 먼저 정리한다.
- 입출력이 명확하고 부수효과 없는 순수 함수(좌표 변환 등, 기준은 ARCHITECTURE.md "TDD 적용 기준" 참고)는 테스트를 먼저 쓰고 구현한다(TDD).
- axios 기반 API 호출(VWorld 등) 로직을 추가/수정할 때는 MSW로 정상/에러 응답 등 엣지케이스를 테스트로 검증한다.
- Kakao Maps SDK(`kakao.maps.*`, `react-kakao-maps-sdk`)를 다루는 코드를 테스트할 때는 실제 SDK를 로딩하지 않고 ARCHITECTURE.md "Kakao Maps SDK 모킹 전략"에 따라 모킹한다.
- 코드 작성/수정을 마치면 `pnpm test`도 실행해 통과를 확인한다.
- E2E 테스트(Playwright 등)가 필요하다고 판단되는 시점(지도 기능 고도화, 회귀 검증 필요 등)이 오더라도 임의로 도입하지 않고, 먼저 사용자에게 제안해 동의를 받은 뒤 적용한다.

## 참고 문서

- Rsbuild: https://rsbuild.rs/llms.txt
- Rspack: https://rspack.rs/llms.txt

## 디렉터리 구조

```
src/
  pages/                    # 라우트가 렌더링하는 화면 컴포넌트
    MapPage.tsx
  features/
    map/                    # 도메인: Kakao Map 초기화/컨테이너
      components/
      hooks/
      queries/              # 도메인 전용 TanStack Query 훅 (필요 시)
      store/                # 도메인 전용 zustand (필요 시)
      types.ts              # 도메인 전용 타입 (필요 시)
      constants.ts          # 도메인 전용 상수 (필요 시)
    airspace/                # 도메인: 공공 API 폴리곤(GeoJSON → Kakao Map Polygon) 조회/렌더링 (범위 확장 시)
  components/               # 여러 feature가 공유하는 순수 공용 UI 컴포넌트
  routes/                   # TanStack Router 라우트 정의(경로/loader). pages/를 얇게 렌더링만 한다
  api/                      # axios 인스턴스 등 공통 API 클라이언트 (도메인 전용 조회 훅은 features/*/queries)
  store/                    # 전역 zustand 스토어 (도메인 전용 상태는 features/*/store)
  types/                    # 여러 도메인이 공유하는 타입
  constants/                # 여러 도메인이 공유하는 상수
  assets/                   # svg/이미지 등 정적 에셋
docs/draft/                 # 장기 비전 초안 (참고용, 현재 범위 아님)
```

코드 정렬(import 순서, 컴포넌트 내부 훅/상태/이펙트 구조) 규칙은 `/code-organizer` 스킬(dopeboy0608-skills 플러그인) 참고.

## 기술 스택

- React + TypeScript, 빌드 도구: rsbuild
- 패키지 매니저: pnpm (npm/yarn 명령 사용 금지)
- 지도: Kakao Map API (`react-kakao-maps-sdk`)
- 스타일: Tailwind CSS(레이아웃/spacing) + Ant Design(컴포넌트, theme token으로 커스터마이즈). Tailwind로 antd 내부 스타일을 직접 오버라이드하지 않는다.
- 상태 관리: zustand
- 라우팅: TanStack Router
- 데이터 조회: 기본은 axios 직접 사용. 호출 로직은 그대로 컴포넌트/훅에 두지 않고 API 호출 유틸 함수로 만들어 사용한다. 캐싱, 재시도, 백그라운드 리페치 등 TanStack Query의 기능이 필요하다고 판단되면 임의로 도입하지 말고 먼저 사용자에게 제안하고 동의를 받은 뒤 적용한다. axios 인스턴스는 `api/` 아래에서만 생성한다.

## 금지 사항

- API 키를 코드에 하드코딩하지 않는다. `.env`의 `VITE_` 접두 환경 변수로 관리한다.
- 현재 범위(1단계) 밖의 기능(로그인, DB, AI 추천 등)을 별도 논의 없이 구현하지 않는다.

## GitHub 이슈 관리

이슈 등록/수정/상태변경은 `gh` CLI로 처리한다. 생성·수정·상태변경 같은 외부에 보이는 액션은 매번 사용자 확인을 받은 뒤 실행한다.

- **생성**: 사용자가 명시적으로 요청할 때만 등록한다 (작업 시작 시 자동 생성하지 않음).
- **라벨**: `bug`, `feature`, `chore`, `docs`, `in-progress` 를 사용한다. 저장소에 없으면 최초 1회 사전 안내 후 `gh label create`로 생성한다.
- **상태 변경**: 사용자가 "이슈 #N 작업 시작" 등으로 명시하면 `in-progress` 라벨을 부여한다. 이슈를 닫을 때는 항상 확인을 받는다.
- **브랜치 컨벤션**: `타입/이슈번호-설명` 형식을 쓴다. 타입은 `feature/`, `bug/`, `chore/`, `docs/` (예: `feature/12-kakao-map-init`). 현재 작업과 연결된 이슈 번호는 브랜치명에서 자동 인식하고, 인식할 수 없으면 대화 중 확인한다.
- **PR 연결**: 관련 이슈가 있는 PR은 설명에 `Closes #N`을 자동으로 추가한다 (세부 규칙은 필요 시 추가 논의).
- **PR 없이 직접 push하는 경우**: 커밋 메시지에 closing 키워드(`Closes #N` 등)를 쓰지 않는다. 작업 완료 후 "이슈 #N 닫을까요?" 확인을 받고 `gh issue close`로 처리한다.
- **브랜치 삭제**: PR 머지 후에도 브랜치(로컬/원격)를 자동으로 삭제하지 않는다. 사용자가 명시적으로 요청할 때만 삭제한다.
- **서브태스크와 링크**: 전략이 스토리를 서브태스크로 나누면 스토리 이슈 아래 sub-issue로 연결해 만든다. `gh` 버전이 지원하는 명령을 확인하고, 연결 명령이 없으면 `gh api`로 sub-issues REST 엔드포인트를 쓴다.

## 이슈 작업 시작 워크플로우

이슈에 착수할 때는 `issue-start` 스킬(`.claude/skills/issue-start/`)로 시작한다. 이 스킬이 이슈 내용을 읽고 아래 두 경로 중 하나를 추천하며, 최종 선택은 항상 사용자가 한다.

- **작은 작업(바로 구현)**: 브랜치 생성 → 구현 → 테스트/포맷/린트 → (요청 시) 커밋/PR. 스펙은 위 "테스트 하네스 적용 기준"의 `docs/spec/` 규칙을 따른다.
- **큰 작업**: 사용자가 `/feature-strategy`(명시 호출 스킬)를 실행한다. `issue-start`가 이슈를 준비하고 붙여넣기용 명령을 넘겨준다. 절차와 산출물은 이 스킬을 따른다.

추천 기준은 [ARCHITECTURE.md "작업 분기 기준"](./docs/ARCHITECTURE.md#작업-분기-기준)에 있다. 두 경로 모두 위 이슈/브랜치 컨벤션을 따르고, 커밋/PR은 사용자가 명시적으로 요청할 때만 한다(아래 전략 규칙에 달리 적힌 경우 제외).

## 큰 작업 워크플로우: feature-strategy

- **스킬**: `feature-strategy`가 큰 작업 절차 전체(스토리 요구사항 → 서브태스크 로드맵 → 서브태스크 하나씩, 커밋 전마다 사람이 확인)를 진행한다. 플러그인 네임스페이스 이름은 `dopeboy0608-skills:feature-strategy`다.
- **기능 문서**: `docs/feature/<이슈번호>-<slug>.md`(파일명에 `#` 없음). 로드맵, 결정 로그, 진행 로그를 담는다.
- **서브태스크**: 스토리 이슈의 **sub-issue**로 만든다(스토리 본문 체크리스트 아님). 기능 문서는 태스크 목록이 아니다.
- **이슈 생성 승인**: 이슈 생성은 원래 "사용자의 명시적 요청 시에만"이지만, `feature-strategy` Phase B에서 사용자가 로드맵과 서브태스크 01~02 초안을 확인·승인하는 단계가 그 명시적 요청에 해당한다. 승인 후에만 sub-issue를 만든다.
- **브랜치**: **스토리**당 브랜치 하나(`타입/스토리이슈번호-설명`, 예: `feature/12-description`). 서브태스크마다 브랜치를 만들지 않는다.
- **커밋**: 서브태스크 커밋 메시지에는 **서브태스크 이슈 번호**를 넣는다.
- **Draft PR**: 첫 서브태스크 커밋 뒤 Draft PR을 열지 먼저 묻는다(타인에게 보임). PR 설명의 `Closes #N`은 **스토리 이슈에만** 쓰고 sub-issue는 닫지 않는다.
- **체크포인트**: 스킬 지침대로 매 커밋 전에 멈추고 사용자의 확인을 기다린다.
- **필요 조건**: `dopeboy0608-skills` 플러그인(`feature-strategy` 제공).

## 일별 작업 히스토리 로그

커밋 이력만으로는 특정 시점의 판단 배경(왜 이렇게 바꿨는지)을 파악하기 어려우므로, `docs/history/YYYY-MM-DD.md`에 하루 단위로 작업 이력을 타임라인으로 남긴다. 이 디렉터리는 git으로 추적한다. 워크트리·클라우드 세션처럼 새로 체크아웃한 환경에서도 이력이 누락되지 않게 하기 위해서다. 저장소가 공개이므로 API 키·토큰·개인정보·비공개 URL은 기록하지 않는다.

- **기록 단위**: 사용자 요청 단위(하나의 작업)가 완료될 때마다 기록한다. 커밋 단위로 잘게 쪼개지 않는다.
- **기록 시점**: 확인 없이 자동으로 기록한다.
- **시각 기준**: 한국 표준시(KST, UTC+9)로 적고, 파일 날짜도 KST 날짜 기준으로 나눈다. 클라우드 세션의 서버 시계는 UTC라서 `date`를 그대로 쓰면 9시간 어긋나므로 `TZ=Asia/Seoul date`로 확인한다.
- **포맷**:
  ```
  ## HH:MM — <제목>
  - 이유: <왜 이 작업을 했는지>
  - 변경 내용: <무엇을/어떻게 바꿨는지>
  - 관련 이슈: #N (있는 경우)
  - 관련 커밋: <hash> (있는 경우)
  ```
- **Notion 동기화**: 개인 Notion 페이지("💾 작업 히스토리", Drone OpenSky 프로젝트 하위)에 날짜별 하위 페이지로 동기화할 수 있다. 토큰 사용 이슈로 자동 동기화하지 않고, 사용자가 명시적으로 요청할 때만 수행한다. 기본 대상은 오늘 날짜 파일이며, 날짜를 지정하면 해당 날짜 파일을 사용한다. 이미 해당 날짜의 하위 페이지가 있으면 로컬 파일 내용으로 완전히 덮어쓴다 (로컬 파일이 source of truth).

## 트러블슈팅 로그

디버깅, 원인 조사, 기술적 의사결정(예: 특정 방식이 왜 안 되는지 검토) 등 문제 해결 과정으로 판단되는 대화나 작업은 `docs/TROUBLE_SHOOTING.md`에 누적 기록한다. 이 파일은 일별 작업 히스토리 로그와 달리 동일한 문제를 겪을 수 있는 다른 사람에게 참고가 되는 공개 레퍼런스 성격이다.

- **기록 대상**: 단순 신규 기능 추가/구현이 아니라, 문제 원인을 찾거나("왜 안 되는지"), 여러 대안을 검토해 기술적 판단을 내린 경우.
- **기록 시점**: 확인 없이 자동으로 기록한다.
- **포맷**:
  ```
  ## YYYY-MM-DD HH:MM — <문제/주제>
  - 증상: <무엇이 문제였는지>
  - 원인: <근본 원인 또는 검토 결과>
  - 해결/결론: <어떻게 해결했는지 또는 어떤 판단을 내렸는지>
  - 관련 이슈/PR: <있는 경우>
  ```
