# reCAPTCHA Enterprise Key Specification

Status: **FROZEN FOR FUTURE AUTHORIZATION**

| Field | Exact decision |
| --- | --- |
| Display name | `Actorlogy Pilot Web App Check` |
| Project | `actorlogy-pilot-kr-01` |
| Platform | WEB |
| Integration | SCORE / score-based |
| Checkbox/challenge | OFF |
| Allow all domains | FALSE |
| Domain verification | ON |
| AMP traffic | FALSE |
| Localhost | ABSENT |
| Key count | One dedicated key for the approved Pilot Web App |
| Key identifier/site key | Future verified create result; never guessed |

Exact domains:

- `actorlogy-pilot-kr-01.web.app`
- `actorlogy-pilot-kr-01.firebaseapp.com`

Firebase requires a score-based key for this provider and instructs production
integrations not to include localhost or checkbox challenge. Google warns that
disabling domain verification permits unrestricted use. Sources checked
2026-09-04: [Firebase Enterprise setup](https://firebase.google.com/docs/app-check/web/recaptcha-enterprise-provider),
[Firebase key guidance](https://firebase.google.com/docs/app-check/recaptcha-keys),
[Google website key creation](https://cloud.google.com/recaptcha/docs/create-key-website).

## HAP-044 corrected phase ownership

This exact key specification belongs only to future Gate C1B. C1B may prepare
one key but must not PATCH App Check or change local env. Any malformed key
causes STOP; correction/deletion needs an exact separate approved operation.
