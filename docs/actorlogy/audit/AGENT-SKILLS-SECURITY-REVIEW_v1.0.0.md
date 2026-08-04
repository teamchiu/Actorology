# Actorology External Skill Security Review v1.0.0

- Review date: `2026-07-30`
- Review method: complete target `SKILL.md` reads, license and source verification, file/script inventory, static network/credential/write-scope scan, official skill validation, and bounded startup/syntax tests
- Real actor data used: `NO`
- Secrets read or written: `NO`

## Decision rules

- `LOW`: guidance-only or deterministic local behavior with bounded writes and no secret/network dependency.
- `MODERATE`: optional network/package behavior, broad code-writing capability, or an MCP process that requires explicit scope controls.
- `HIGH`: mandatory external services, credential discovery, remote installers, broad writes, or live-system context changes.
- `REJECTED`: violates the Actorology task boundary or installation acceptance criteria.

## Review matrix

| Name | Source / version / commit | License / author | Scripts | Network and domains | Environment / packages | Write scope / secret handling / telemetry | Risk | Decision |
|---|---|---|---:|---|---|---|---|---|
| `security-threat-model` | `openai/skills`; main `49f948faa9258a0c61caceaf225e179651397431` | OpenAI curated; license not declared in skill folder | 0 | No required network | None required | Writes a user-requested Markdown threat model; no credential behavior found | LOW | INSTALL |
| Superpowers | `obra/superpowers`; Codex manifest `6.2.0` | MIT; Jesse Vincent / Prime Radiant | Plugin skill library | Optional visual-companion logo request to Prime Radiant; normal plugin workflows may use development tools | `SUPERPOWERS_DISABLE_TELEMETRY` disables optional version beacon | Interactive read/write development workflows; no sideloading permitted | MODERATE | MANUAL UI ONLY |
| `firebase-basics` | `google/skills`; `c8b32091ffadf19557e8092660518b97848c8069` | Apache-2.0; Google | 0 bundled | npm, Node.js, Firebase/Google, GitHub references | Mandates `npx skills add firebase/agent-skills -y` and `firebase-tools@latest` | Mandates login, active-project selection, and can create a Firebase project; no secret file created by the skill itself | REJECTED | DO NOT INSTALL |
| `google-cloud-waf-security` | same Google commit | Apache-2.0; Google | 0 | Documentation links under `docs.cloud.google.com` | None | Guidance-only; no automatic cloud changes | LOW | INSTALL |
| `google-cloud-waf-reliability` | same Google commit | Apache-2.0; Google | 0 | Documentation links under `docs.cloud.google.com` | None | Guidance-only; no automatic cloud changes | LOW | INSTALL |
| `google-cloud-waf-cost-optimization` | same Google commit | Apache-2.0; Google | 0 | Documentation links under `docs.cloud.google.com` | None | Guidance-only; no automatic cloud changes | LOW | INSTALL |
| `literature-review` | `K-Dense-AI/scientific-agent-skills`; `v2.61.0`; `ab2f84ab10597c59fac186ecda6d5edd5dcc8b92` | MIT; K-Dense Inc.; skill `1.5` | 5 | OpenRouter, Parallel, Crossref/literature services, package registries | Optional/required paths include `OPENROUTER_API_KEY`, `.env` discovery, `requests`, Parallel CLI, Pandoc/LaTeX | Mandates AI figures and PDF behavior; offers `curl -fsSL ... | bash`; writes figures/reviews | REJECTED | DO NOT INSTALL |
| `scientific-critical-thinking` | same K-Dense release; skill `1.2` | MIT; K-Dense Inc. | 0 | Core offline; optional OpenRouter only for explicitly requested figures | Optional `OPENROUTER_API_KEY`; no package install | Guidance-only; external transmission warning included | MODERATE | INSTALL WITH LOCAL FRONTMATTER SHIM |
| `statistical-analysis` | same K-Dense release; skill `1.1` | MIT; K-Dense Inc. | 1 | No script network found; optional PyPI installs when user chooses | Optional `uv pip install` for scientific packages | Bounded analysis outputs/plots in the working directory; no secret handling | MODERATE | INSTALL |
| `peer-review` | same K-Dense release; skill `2.1` | MIT; K-Dense Inc. | 8 | Bundled tools explicitly local-only | Python 3.11 standard library | Bounded JSON/CSV/Markdown reports; forbids external transmission and credential access | LOW | INSTALL WITH LOCAL FRONTMATTER SHIM |
| `scientific-writing` | same K-Dense release; skill `2.0` | MIT; K-Dense Inc. | 9 | Bundled tools explicitly offline | Python 3.11 standard library | Bounded local scaffolds/audits; strict confidentiality and no-fabrication rules | LOW | INSTALL WITH LOCAL FRONTMATTER SHIM |
| `hypothesis-generation` | same K-Dense release; skill `2.1` | MIT; K-Dense Inc. | 8 | Bundled tools explicitly local-only | Python 3.11 standard library | Bounded local schemas, ledgers, matrices, and preregistration scaffold; no credentials | LOW | INSTALL WITH LOCAL FRONTMATTER SHIM |
| Context7 MCP | npm `@upstash/context7-mcp@3.2.5`; verified npm integrity | MIT; Upstash | Packaged Node server | `api.context7.com`/Context7 documentation service and npm during first acquisition | Optional `CONTEXT7_API_KEY`; no key configured | npm cache writes plus read-only documentation responses; no repository data sent in test | MODERATE | INSTALL PINNED |

## Rejected-skill rationale

### Firebase Basics

The skill's mandatory prerequisites conflict with this task:

- installs the full `firebase/agent-skills` collection rather than the requested subset;
- uses unpinned `firebase-tools@latest`;
- requires Firebase login;
- selects or adds an active project;
- can create a project.

These are not guidance-only behaviors and could cross the explicit no-Firebase-change/no-production-connection boundary.

### Literature Review

The skill violates multiple acceptance criteria:

- remote `curl | bash` installation path;
- `.env` credential discovery;
- OpenRouter API transmission and API-key path;
- mandatory AI-generated figures;
- mandatory/strong PDF-generation behavior;
- external package/system-tool installation;
- multiple network services and broad output writes.

The skill was not installed. The other five K-Dense targets remain independently useful without it.

## Local compatibility modifications

Codex's official validator accepts only `name`, `description`, `allowed-tools`, `license`, and `metadata` in skill frontmatter. These source skills used an additional top-level `compatibility` key:

- `scientific-critical-thinking`
- `peer-review`
- `scientific-writing`
- `hypothesis-generation`

Only that key was removed from the installed copy. Compatibility and security guidance remains in each body. Source and installed SHA-256 values are recorded in the lock/report evidence. Automatic updates are blocked until the local shim is reconciled.

## Validation evidence

- Official `quick_validate.py` with `python -X utf8`: all 9 newly installed global skills valid.
- Official `quick_validate.py`: all 6 repository skills valid.
- Python AST syntax parse: 26 installed external scripts passed.
- `agents/openai.yaml`: all 6 repository files parsed.
- Required Actorology governance paths: 10 checked, 0 missing.
- Secret scan: no secret values written.
- Context7: initialized, listed two tools, completed React documentation resolution, and exited.

## Final security disposition

`EXTERNAL SKILL SECURITY REVIEW: COMPLETE`
