# 하네스 측정

하네스(규칙, 스킬, 에이전트)가 제 역할을 하는지 본다. **기능을 개발하는 사람은 아무것도 입력하지 않는다.**

핵심은 순환 하나다: **실제 실패를 찾는다 → 스킬 eval 케이스로 옮긴다 → 스킬을 고친다 → eval Δ로 나아졌는지 확인한다.**

| 층 | 역할 | 언제, 누가 | 결과 위치 |
|---|---|---|---|
| 1. 스킬 eval | 스킬이 있을 때와 없을 때의 차이(Δ), 케이스당 비용·턴. 하네스 효과를 숫자로 보는 유일한 곳 | 스킬을 바꾸는 PR에서 `/create-pr`이 실행 (하네스 수정자만) | PR 본문 "검증 결과", 아래 eval 기록 |
| 2. 주간 점검 | 실제 PR 중 열어 볼 것(리뷰에서 고친 PR, CI 실패, 후속 Fix, Revert)과 하네스 변경 목록 | 매주 월요일 GitHub Actions `Harness Metrics` 자동 실행 | 고정 이슈 "하네스 주간 점검"에 매주 댓글 (Actions 실행 요약, 아티팩트에도 남음) |

## 1. 스킬 eval (`claude plugin eval`)

- 케이스 위치: `.claude/skills/<스킬>/evals/<케이스>/prompt.md` + `graders/*.md`
- 실행: `claude plugin eval .claude/skills/<스킬> --no-publish` (기본 3회, 스킬 없는 기준선을 자동으로 같이 돌려 Δ를 낸다)
- 실행하는 사람의 Claude 로그인으로 돈다 (Pro 플랜에서 동작 확인). 구독 계정이면 표시 비용은 정가 기준 추정치이고 실제 청구는 없지만, 사용 한도를 쓴다. API 키로 로그인했으면 실제로 청구된다.
- Pro 한도를 아끼려면 평소에는 `--runs 1`로 돌리고, 머지 직전에만 기본 3회로 돌린다. 기본 3회는 스킬 없는 기준선까지 케이스당 6회 실행과 채점 호출이 든다.
- 결과 폴더 `evals/results/`는 커밋하지 않는다.

### 케이스 만드는 기준

- **실제 실패에서 만든다.** AI가 규칙을 어겨 리뷰에서 고친 일이 있으면, 그 상황을 케이스로 옮긴다. 스킬 하나당 3~5개로 시작해 전체 20~50개를 목표로 한다.
- 채점은 **경로가 아니라 결과**를 본다. 기준마다 grader 파일을 하나씩 둔다.
- 두 사람이 따로 채점해도 같은 결과가 나올 만큼 기준을 구체적으로 쓴다. 0%가 반복되면 에이전트보다 케이스나 grader 문제를 먼저 의심한다.
- 프로젝트 고유 규칙(예: `SecurityUtil`, 주석 금지)을 채점해야 Δ가 의미 있다. 일반 상식으로도 통과하는 기준만 있으면 스킬 가치가 안 보인다.
- 점수가 오르면 grader가 너무 느슨한지 의심하고, 결과 리포트의 대화 기록을 직접 몇 개 읽는다.
- 늘 100%인 케이스는 회귀 방지용으로 남긴다. 개선 여부를 보려면 아직 실패하는 케이스가 있어야 한다.

### eval 기록

스킬을 바꾼 PR마다 한 줄 추가한다. 같은 스킬의 Δ와 비용 추이를 본다.

| 날짜 | PR | 스킬 | 케이스 수 × 회 | with | without | Δ | 비용(추정) | 비고 |
|---|---|---|---|---|---|---|---|---|
| 2026-12-12 | (PR 생성 후 기입) | code-review | 1 × 1 | 1.00 | 0.25 | +0.75 | $0.23 | 1회 실행, 참고용. 첫 실행(with 0.75)에서 `no-fix` grader가 권장 표의 위치 없는 항목까지 실패 처리해 범위를 "반드시 수정" 표로 좁히고 재실행 |

## 2. 주간 점검 (자동)

`.github/scripts/harness-metrics.mjs`가 GitHub 기록만으로 **열어 볼 PR 목록**을 만든다. 비율·중앙값 같은 요약 숫자는 내지 않는다. 로컬에서 바로 보려면 `/log-metrics`.

| 섹션 | 기준 | 볼 것 |
|---|---|---|
| eval 후보 | 작성자·봇을 뺀 인라인 리뷰 코멘트가 있거나, 첫 사람 리뷰 이후 커밋의 변경 줄이 PR 전체의 30% 이상 (merge 커밋 제외) | AI가 규칙을 어긴 지적이면 해당 스킬의 eval 케이스로 옮긴다 |
| CI 실패 | PR의 `pull_request` 워크플로 실행이 실패(`failure`, `timed_out`, `startup_failure`) | 검증 단계(`/verify-feature`, 로컬 명령)가 놓친 실패인지 |
| 후속 Fix | 머지 후 14일 안에 같은 F-ID의 `[Fix]` PR(또는 fix/bug 라벨)이 머지됨 | AC 누락이나 테스트 빈틈인지 |
| Revert | 제목이 `[Revert]` 또는 `Revert`로 시작하는 머지 PR | 되돌린 원인 |
| 하네스 변경 | 기간 내 머지된 PR 중 `.claude`, `CLAUDE.md`, `AGENTS.md`를 바꾼 PR (머지일 기준) | eval 기록과 대조할 기준점 |

## 요약 숫자를 내지 않는 이유

2026-12에 리뷰 후 수정률, 리뷰 코멘트 수, 승인만 된 PR 비율, CI 실패 비율, 후속 Fix 비율, 작성 시간을 계산해 봤다 (28일, PR 51개).

- 대부분 0이었다 (수정률 중앙값 0%, 코멘트 중앙값 0, 후속 Fix 0%, Revert 0). 값이 0에 붙어 있으면 하네스를 바꿔도 변화를 잡을 수 없다.
- 리뷰 있는 PR의 76%가 변경 요청·코멘트 없이 승인만 됐다. 수정률이 낮은 것은 품질보다 리뷰가 가벼운 탓일 수 있어, 수정률로 하네스를 평가할 수 없다.
- 작성 시간(첫 커밋→PR 생성)은 AI가 구현을 마친 뒤 PR 직전에 한꺼번에 커밋하는 흐름이라 대부분 몇 분이었다.
- 거의 모든 PR이 하네스로 만들어져 하네스 없는 비교군도 없다. "스킬이 없었다면"은 eval의 without 기준선이 대신 답한다.

그래서 PR 기록은 숫자 대신 실패 사례를 찾는 데 쓴다. 팀 규모나 리뷰 방식이 바뀌어 값이 0에서 벗어나면 다시 검토한다.

## 해석 규칙

- eval 1회 실행은 결론으로 쓰지 않는다. 스킬 변경 전후를 비교할 때는 같은 케이스를 기본 3회로 돌린다.
- 작업시간, 토큰 비용은 PR 단위로 재지 않는다. 개인 플랜에서는 자동 수집할 방법이 없고(팀 분석 대시보드, OpenTelemetry 수집기 필요), 자가 입력은 개발자 부담만 늘린다. 하네스 비용은 eval의 케이스당 비용·턴으로 본다.

## 참고

- [Demystifying evals for AI agents](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents) (Anthropic)
- [Improving skill-creator: Test, measure, and refine Agent Skills](https://claude.com/blog/improving-skill-creator-test-measure-and-refine-agent-skills) (Anthropic)
- [The Anatomy of Harness Engineering](https://developers.googleblog.com/en/the-anatomy-of-harness-engineering-how-to-evaluate-iterate-and-guard-ai-coding-agents/) (Google)
- [Harness engineering for coding agent users](https://www.martinfowler.com/articles/harness-engineering.html) (Martin Fowler)
