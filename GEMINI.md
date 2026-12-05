# TEAM CHIU OS — ANTIGRAVITY / CODEX DEVELOPMENT RULES

## Type/Data Stability Rules

1. **No Implicit Any**: Do not use implicit `any` in application code. Use `unknown` and assert types safely, or provide an explicit `Record<string, unknown>` or generic interface when dealing with dynamic API responses.
2. **Centralized Types**: All shared types (e.g., `ActorHealthRecord`, `SceneSummary`, `ProductionCheckinSummary`) must be defined in the `src/types/` directory and exported from `src/types/index.ts`. Do not define core data models inside components or API service files unless they are strictly local.
3. **Safe Error Handling**: Catch blocks should use `catch (err: unknown)`. Explicitly cast to an `Error` object or a specific type before accessing `.message` or `.code`. (e.g., `const e = err as Error; console.error(e.message)`).
4. **API Mapping**: Always use mapping functions (e.g., `mapApiItem`, `mapHealthSummary`) to safely transform raw `snake_case` API response data to frontend `camelCase` domain models.
5. **Lint Stability**: Keep the build and lint error-free (`npm run lint` and `npm run build` should pass). For strictly unavoidable type overrides, use `/* eslint-disable-next-line @typescript-eslint/no-explicit-any */` or `@ts-expect-error` sparingly and intentionally, never globally unless absolutely necessary for complex data manipulation.

## Security Backlog (Step 10 Findings)
- **Brute-Force Risk**: 6자리 PIN 기반 인증은 무차별 대입 공격(Brute-force)에 취약합니다.
- **Rate Limit**: 클라이언트 SDK 단독 검증 구조로는 실패 횟수 제한(Rate Limiting)이나 Lockout 정책 적용이 어렵습니다.
- **Cloud Functions Validation**: 운영 규모가 확대되기 전에 클라이언트 인증을 백엔드 엔드포인트(Cloud Functions)로 이관하여 검증해야 합니다.
- **Firebase App Check**: 봇에 의한 PIN 무단 스캐닝을 방어하기 위해 App Check 적용 검토가 필요합니다.
- **PIN Complexity**: 보안성 확보를 위해 PIN 길이를 확대하거나 영문자 혼합 코드로 개선하는 것을 검토해야 합니다.
