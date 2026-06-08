# TEAM CHIU OS — Frontend v1.1 SSOT (Frozen)

## 1. Zero-Trust Privacy & Network Isolation
1. **0-Second Privacy Shield**: Must be hardcoded inside `index.html` `<body>`, BEFORE `#root` with absolute fixed positioning. Toggled via vanilla DOM on visibilitychange/pagehide/blur.
2. **Auto-Lock Timeout**: Background 5 min => lock. Before unlock, keep shield ON.
3. **Lock State Network 0**: When locked, API Client throws immediately, React Query is disabled, offline queue flush stopped (Network 0).
4. **Encrypted Offline Queue**: Offline queue must be encrypted at rest (no plaintext in LocalStorage/IndexedDB). Locked => no decrypt, no flush, no display of queued payload.

## 2. Server-Authoritative Constraints
1. **Dumb Client**: Client never computes scores. Client renders server Allow-list DTO only.
2. **Allow-list DTO Strictness**: Responses MUST be whitelist-only. Any extra key (even null) is forbidden.
3. **Sterile Errors**: Standard error response ONLY (`{ error_code, message, request_id }`). No stack traces, table names, project meta in any 4xx/5xx response.
4. **Nocebo-safe Language**: Actor UI labels: OK / Watch / Focus only. Actor UI must NOT contain “RED/위험/부상/경고” words or red-alert language.

## 3. Core UI/UX Components
1. **BlockScale5**: Vertical 5-zone blocks (0/25/50/75/100), 64dp min hitbox, pointerdown haptics, 200ms debounce.
2. **Pain Placeholder**: Pain branch MUST use placeholder fixed height + opacity/pointer-events only. NO layout shift (0mm tolerance).
3. **CTA Reveal**: IntersectionObserver reveal + no-scroll exception for large screens + safe zone for palm touches.

## 4. Routes (Whitelist)
Allowed actor routes:
- `/me/checkin`
- `/me/today`
- `/me/trends`
- `/me/settings`
Any other routes (e.g. `/actors`, `/search`, `/compare`, `/rank`) are hard bans.
