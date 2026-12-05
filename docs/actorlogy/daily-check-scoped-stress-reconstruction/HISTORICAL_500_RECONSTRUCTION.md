# Historical HTTP 500 reconstruction

Corrected independent audit records two unchanged scoped suite runs, each 13 PASS/1 FAIL on A/H, with fetch timeout and server HTTP 500 observed. The first full failure output was truncated; the retry retained the exact TimeoutError. No historical ordinal, server exception, machine code or authoritative/candidate postcondition survived. Classification: `HISTORICAL_STRESS_500 = OBSERVED_BUT_UNATTRIBUTED`.

The later clean original suite logged two 500s for intentionally corrupt-record tests. Those are distinct cases and are not merged into historical A/H evidence. The new failed reconstruction independently produced four 500s, but cannot retroactively identify the older exception.
