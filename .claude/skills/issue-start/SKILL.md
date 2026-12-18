---
name: issue-start
description: 이슈 작업의 표준 시작점. 이슈 번호를 받아 내용을 읽고 "작은 작업(바로 구현)"과 "큰 작업(feature-strategy)" 중 하나를 이유와 함께 추천한 뒤, 사용자 확인 후 브랜치를 만든다. "이슈 #N 시작", "이슈 착수", 또는 /issue-start 명시 호출 시 사용한다.
argument-hint: 이슈 번호 (예: 24)
---

# issue-start

이슈 등록이 끝난 뒤 작업에 착수하는 표준 진입점이다. 분기 기준은 `docs/ARCHITECTURE.md`의 "작업 분기 기준"에 있고, 이 스킬은 그 기준을 적용만 한다. 기준을 바꿀 때는 ARCHITECTURE.md를 먼저 고친다.

## 절차

1. **이슈 번호**: `$ARGUMENTS`에 없으면 사용자에게 묻는다.
2. **이슈 읽기**: `gh issue view <N> --json number,title,body,labels,state`로 제목/본문/라벨을 읽는다.
3. **판단**: "작업 분기 기준"의 신호를 이슈에 적용해 하나를 추천한다.
   - **A. 작은 작업** (바로 구현)
   - **B. 큰 작업** (feature-strategy)
   - 두 신호가 섞이면 이슈의 핵심 리스크에 더 가까운 쪽으로 정하고 이유를 짧게 말한다.
4. **추천과 확인**: 이유를 1~2문장으로 설명하고 추천안을 제시한 뒤 사용자가 A/B를 고르게 한다. 사용자가 다르게 고르면 그대로 따른다. 추천은 힌트일 뿐이다.
5. **공통 준비** (두 경로 모두, CLAUDE.md "GitHub 이슈 관리" 준수):
   - `gh issue edit <N> --add-label in-progress` (먼저 확인받는다)
   - 기본 브랜치에서 브랜치를 만든다(이 저장소는 `master` 사용): `git checkout master && git pull origin master --ff-only && git checkout -b <타입>/<N>-<설명>`. 타입은 이슈 라벨로 정한다(`bug`→`bug/`, `feature`→`feature/`, `chore`→`chore/`, `docs`→`docs/`).
   - **A 경로:** 지금 브랜치를 만든다. **B 경로:** 여기서 브랜치를 만들지 않는다. 스토리 브랜치 하나는 feature-strategy가 구현 단계에 이르렀을 때 CLAUDE.md의 전략 규칙에 따라 만든다.
6. **분기**:
   - **A**: 스킬 호출 없이 이 대화에서 이슈 내용을 바탕으로 바로 구현한다. 끝나면 CLAUDE.md "명령어"의 포맷/린트/테스트 명령을 실행한다. 커밋/PR/머지는 사용자가 명시적으로 요청할 때만 한다.
   - **B**: 전략 스킬은 명시 호출 전용(`disable-model-invocation`)이라 Skill 도구로 `feature-strategy`를 호출할 수 없고, 그 절차를 흉내 내서도 안 된다. 대신 사용자가 승인한 공통 준비를 끝낸 뒤, 이슈 번호·제목·본문 요약·이미 아는 사실(기존 sub-issue, 목/API 상태 등)을 담은 붙여넣기용 명령 하나를 출력한다. 예: `/feature-strategy 이슈 #24: <제목> — <본문 요약>`. 플러그인 설치 환경에서는 `/dopeboy0608-skills:feature-strategy`임을 알리고, 라벨/브랜치 작업은 이미 끝났다고 안내한다. 명령을 찾을 수 없다고 하면 `ai-workflow-setup`(플러그인 확인)을 실행하라고 안내하고 멈춘다.

## 하지 않는 것

- 스스로 커밋, PR, 머지를 하지 않는다. 사용자의 요청을 기다린다.
- 분기 기준을 이 파일에 적지 않는다. ARCHITECTURE.md가 유일한 출처다.
