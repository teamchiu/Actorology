# Error signature comparison

| Case | Internal signal | Client | Match to real failure |
| --- | --- | --- | --- |
| Deliberate 35s wait / configured 30s | emulator `timed out after ~30s`, socket hang-up; no app exception | 500 without JSON code/request ID at 35,860ms | NO_MATCH to reproduced JSON 500; historical client-timeout variant UNAVAILABLE |
| Isolated limiter contention (Mode A) | error-only app handler: gRPC code 10, `ABORTED: Transaction lock timeout` | JSON 500 with app request ID | MATCH to reproduced PRIMARY internal error/message/client shape |
| PRIMARY full route | 19 matching app-handler gRPC code 10 errors; no `timed out after ~30s` or socket-hang-up log; sampled emulator invocation durations about 18–21s | 19 JSON 500 + one 200 | reference case |

Firestore's official documentation explains that document contention can delay/fail transactions, SDK retries are finite, and transactions have a finite lock deadline. See https://firebase.google.com/docs/firestore/transaction-data-contention and https://firebase.google.com/docs/firestore/manage-data/transactions . These are platform context only; local emulator timings are not Production predictions. Separate raw Firestore debug file from the first failure was not preserved by the disposable runner, so low-level emulator stack beyond captured stdout and application gRPC error is unavailable.
