# Lock-cycle boundaries

For an exhausted window with first lock `[1000,901000)`, requests at 900999 reject without extension. At 901000, if the same window remains active/exhausted, the next request rejects and establishes successor lock `[901000,1801000)`. No quota reopens merely because lock expired. Sequential model verifies exact expiry and two immutable cycles.

Concurrent threshold discovery at one timestamp converges on one modeled cycle. Late earlier timestamps and cycle election versus terminal rollover require a shared authoritative predecessor decision; independent event creates are insufficient. Model sequential/list election is an ideal atomic oracle, not proof that Firestore can implement it without additional operations/contended reads. No full lock-cycle PASS is claimed.
