# Historical blocked audit timeline (diagnostic evidence)

Source: corrected independent audit evidence and timestamped local command history, 2026-09-27 UTC. Command timestamps identify invocation, not necessarily child completion; overlap is stated only where output establishes it.

| UTC | Event | Classification |
| --- | --- | --- |
| 13:41:45 | Native Edge key-race suite invoked | CONFIRMED |
| 13:41:56 | Focused unit suite invoked | CONFIRMED |
| 13:43:18 / 13:43:51 | lint / build invoked | CONFIRMED |
| 13:44:13 | First `node scripts/daily-check-emulator-run.mjs` scoped suite invoked; A/H failed | CONFIRMED |
| 13:45:04 | Rules emulator suite invoked | CONFIRMED |
| 13:45:47 | Independent Auth probe invoked | CONFIRMED |
| 13:46:27 | Second scoped suite invoked; A/H failed | CONFIRMED |
| 13:46:33 | Full unit suite invoked | CONFIRMED |
| 13:48:57 / 13:50:09 / 13:51:34 | compat / rolling / browser emulator suites invoked | CONFIRMED |

The scoped runner creates a disposable temp emulator directory and runs Firebase `emulators:exec` per invocation. The first and retry were separate invocations; reuse of Java/Functions child PIDs between them is not established. Compat, rolling and browser E2E did **not** precede the historical scoped failures. Rules did not precede the first scoped invocation; exact overlap with its A/H request window is UNKNOWN. Full unit did not precede the retry invocation; exact overlap is UNKNOWN. Previous data/import/export and orphan child-process state are UNKNOWN from surviving evidence. A/H failed twice with fetch timeout; HTTP 500 was observed but lacks request-level attribution/postcondition.

Original runner ports: Firestore 18080, Auth 19099, Functions 15001, UI 14400, hub 14500. It uses `spawnSync` with inherited stdio, not a captured pipe. Exact parent terminal capture/backpressure is UNKNOWN.
