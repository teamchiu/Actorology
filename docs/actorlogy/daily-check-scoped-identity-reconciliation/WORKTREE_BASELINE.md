# Daily Check Scoped Identity Reconciliation

Uncommitted, non-authoritative audit evidence. No source/Manifest pin changes; no stage, commit, deployment, migration or cloud mutation authorized by this report.

Branch: fix/daily-check-scoped-identity-rollout-v0.1

HEAD: f39312e9487a78bc9e785c6dd564a31731c585d2

Baseline captured using git status --short, git diff --name-status, git diff --stat and untracked inventory. Index empty. Overall tracked diff: 17 files, 300 insertions, 717 deletions (includes unrelated generated changes; not candidate scope).

Daily Check candidate: 29 files, 12 modified and 17 untracked. Existing functional snapshot preserved byte-for-byte throughout reconciliation.

Snapshot SHA-256: `10e9c699c886aceeb64ba117cce48dadbc9c510aac65db3654a3f498dc09ba60`.

The JSON artifact records all 44 baseline individual files and four aggregate excluded groups. Candidate hash recipe is documented there. Manifest byte hash: `65af7f4387013c8af4198fc040065dee83a08fb9ff5456291510554089098823`.

Unrelated preserved: .env.example, functions/lib/**, .agents/**, agency-agents/**, .serena/**, .repomixignore, repomix-output.xml, skills-lock.json, HUMAN-APPROVAL-051 draft. test-results/.last-run.json is generated output, not candidate code. Junction metadata only was hashed; external targets were not traversed.

