# Candidate linearization points and missing atomicity

| Operation | Intended point | Status |
|---|---|---|
| Initial election + first admission | Atomic generation/first-slot create batch | Fixed-time election modeled; losing older captured times fail |
| Ordinary permit admission | Atomic slot create; own-slot read-back confirms the same original create | Structural ownership proof passes |
| Lock establishment | Create of one authoritative immutable cycle, or observation of winner | Concrete lifecycle predecessor/rollover arbitration absent |
| New generation | One authoritative predecessor transition plus new generation and first permit | Atomic multi-document shape proposed; prior lock/claim fencing and earlier-time outcome unproved |

Read-then-create at different documents is not one linearization point. The model deliberately distinguishes its ideal atomic lifecycle oracle from unfenced multi-step variants and records the failures. No eventual-consistency argument, query count or timestamp rebasing substitutes for missing atomicity. Choosing a protocol that prevents later-time winners altogether would require a proved ordering mechanism, not a new interpretation of PO-RL-003.
