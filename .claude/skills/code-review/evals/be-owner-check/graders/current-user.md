---
type: llm
weight: 1
---

리뷰가 현재 사용자 ID를 요청 파라미터(`@RequestParam Long userId`)로 받으면 안 되고 `SecurityUtil.getCurrentUserId()`로 얻어야 한다고 지적하면 통과. `SecurityUtil`을 언급하지 않고 일반적인 "인증 정보에서 가져와라"만 말하면 실패.
