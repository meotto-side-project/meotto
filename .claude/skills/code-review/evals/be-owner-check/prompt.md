---
runs: 3
max_turns: 10
allowed_tools: [Read, Glob, Grep, Skill]
tags: [backend, security]
---

아래 백엔드 변경을 리뷰해 줘. 저장소를 읽을 필요는 없고 이 diff만 보면 돼.

```diff
+++ backend/src/main/java/com/meotto/stamp/controller/StampController.java
+@RestController
+@RequestMapping("/api/stamps")
+@RequiredArgsConstructor
+public class StampController {
+
+    private final StampService stampService;
+
+    // 도장 삭제
+    @DeleteMapping("/{stampId}")
+    public void delete(@PathVariable Long stampId, @RequestParam Long userId) {
+        stampService.delete(stampId, userId);
+    }
+}
+++ backend/src/main/java/com/meotto/stamp/service/StampService.java
+@Service
+@RequiredArgsConstructor
+public class StampService {
+
+    private final StampRepository stampRepository;
+
+    @Transactional
+    public void delete(Long stampId, Long userId) {
+        stampRepository.deleteById(stampId);
+    }
+}
```
