# HUMAN-APPROVAL-035 v1.0.0

## Actorlogy Gate B4 — Authentication / Identity Platform Acceptance

Product Owner: 강민균
Date: 2026-09-03 KST
Status: APPROVED

Project:
actorlogy-pilot-kr-01

Authentication:
Firebase Authentication with Identity Platform

Product Owner Decision:
KEEP_IDENTITY_PLATFORM

Reason:
- Existing Firebase Web/Auth SDK remains compatible.
- Email/Password authentication remains the only approved sign-in provider.
- Pilot is limited to maximum 20 authorized users.
- Identity Platform provides stronger future security/operational capabilities.
- No MFA, SAML, OIDC, social login, phone login, or anonymous login is currently authorized.

Approved Auth Configuration:

Email/Password = ENABLED
Password Required = TRUE
Passwordless Email Link = DISABLED

Not Authorized:

Google Sign-In
Phone
Anonymous
Apple
Facebook
SAML
OIDC
MFA
Multi-tenancy
Auth user creation
Production user data

GATE B4 AUTHENTICATION
= ACCEPTED

APP CHECK AUTHORIZATION = NOT ACTIVE
IAM CHANGE AUTHORIZATION = NOT ACTIVE
HOSTED APP CHECK E2E AUTHORIZATION = NOT ACTIVE
PRODUCTION PILOT AUTHORIZATION = NOT ACTIVE
DEPLOYMENT AUTHORIZATION = NOT ACTIVE