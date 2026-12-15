---
name: log-metrics
description: 하네스 주간 점검을 즉시 실행해 열어 볼 PR(리뷰에서 고친 PR, CI 실패, 후속 Fix, Revert)과 하네스 변경 목록을 보여 주고, eval 케이스로 옮길 후보를 짚는다. 개발자 입력 없이 실행되는 읽기 전용 리포트다. 같은 리포트가 매주 GitHub Actions(Harness Metrics)에서도 만들어진다.
disable-model-invocation: true
argument-hint: "[집계 기간(일), 기본 28]"
---

# 하네스 주간 점검

대상 기간: $ARGUMENTS (없으면 28일)

측정 방식 전체는 `docs/metrics/sdd-pilot.md`를 따른다. 평소에는 매주 월요일 GitHub Actions `Harness Metrics`가 같은 리포트를 고정 이슈 "하네스 주간 점검"에 댓글로 남기므로 실행하지 않아도 된다. 지난 주차는 그 이슈의 댓글을 읽는다 (`gh issue list --search "in:title 하네스 주간 점검"`).

## 원칙

- 읽기 전용. 파일을 수정하지 않고, 사용자에게 값을 묻지 않는다.
- 비율·평균 같은 요약 숫자를 만들어 내지 않는다. 리포트에 있는 PR만 다룬다.

## 1. 실행

```bash
node .github/scripts/harness-metrics.mjs --days <기간>
```

`gh` 인증이 필요하다. 실패하면 오류를 그대로 보고하고 멈춘다.

## 2. eval 후보 짚기

리포트를 보여 준 뒤, "eval 후보"와 "후속 Fix" PR의 리뷰 코멘트를 읽는다 (`gh api repos/{owner}/{repo}/pulls/<n>/comments`).

- 지적마다 **AI가 프로젝트 규칙이나 스킬 절차를 어긴 것**인지, 사람 취향·요구 변경인지 나눈다.
- 규칙 위반이면 어느 스킬의 eval 케이스로 옮길지(스킬 이름, 상황 한 줄, 채점 기준 한 줄)를 제안한다. 케이스 파일은 만들지 않는다.
- 리뷰 후 수정 비율만 높고 코멘트가 없으면 원인 후보(rebase, 리뷰 전 대규모 작업, 초안 상태 리뷰)를 적는다.
- "CI 실패" PR은 실패한 워크플로 이름으로 검증 단계가 놓친 종류(BE 테스트, 포맷, 커밋 규칙 등)를 짚는다.

## 하지 않는 것

- 리포트만으로 하네스가 나아졌다/나빠졌다고 단정하지 않는다. 하네스 효과는 스킬 eval의 Δ로 본다.
- 스킬 eval(`claude plugin eval`)을 실행하지 않는다. eval은 스킬을 바꾸는 PR에서 `/create-pr`이 다룬다.
