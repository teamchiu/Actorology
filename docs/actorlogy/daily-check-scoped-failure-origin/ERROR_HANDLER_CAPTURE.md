# First HTTP 500 capture status

The original reproduced failing run logged one sterile application 500 (`request_id=59ad9a5a-ef37-411b-9523-094b60870c62`, ordinal 1); three other 500 responses lacked an application request ID and could be emulator/proxy responses. Its `setupErrorHandler` intentionally logged only `INTERNAL_SERVER_ERROR`. Internal exception class, code, message, cause and stack were **not captured**.

The local-only diagnostic preload wraps the Express four-argument error handler and records safe class/code/message/short stack server-side without changing client responses. The disposable compiled Auth marker was backed up/restored. Seven subsequent instrumented fresh 20-request runs produced zero HTTP 500, so there is no first stress 500 exception from those runs. No exception should be inferred from unrelated corrupt-record 500 tests or from an exploratory existing-record candidate contention error.
