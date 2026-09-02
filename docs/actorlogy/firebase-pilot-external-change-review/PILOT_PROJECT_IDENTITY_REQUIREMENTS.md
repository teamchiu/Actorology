# Pilot Project Identity Requirements

AFECR-001 / AFECR-0.1-DRAFT / parent APRIR-0.1-DRAFT

Correction authority: HUMAN-APPROVAL-028 / baseline 14a1e5cb64e0c63b96214ddd14041920f5b82d7e

Status: **FIREBASE_PILOT_EXTERNAL_CHANGE_AUTHORIZATION_REVIEW**

Review date: 2026-09-02

> REVIEW ONLY. This document authorizes no Firebase/GCP access or mutation, IAM change, Hosted E2E, deployment, Production Write/Pilot, retention execution, or real token/data access.

| field | value |
| --- | --- |
| pilotProjectId | UNRESOLVED |
| pilotProjectNumber | UNRESOLVED |
| pilotWebAppId | UNRESOLVED |
| candidateNamingRequirement | PRODUCT_OWNER_SELECTED_DEDICATED_ACTOROLOGY_PILOT_IDENTIFIER |
| candidateAvailability | UNVERIFIED |
| existingCliAlias | team-chiu-os |
| existingCliAliasAuthority | NON_AUTHORITATIVE_FOR_PILOT_AND_MUST_NOT_BE_ACCESSED_OR_REUSED_WITHOUT_SEPARATE_APPROVAL |
| identityDecision | PRODUCT_OWNER_EXACT_PROJECT_ID_INPUT_REQUIRED_BEFORE_GATE_A |
| gateARequirement | PRODUCT_OWNER_EXACT_PROJECT_ID_INPUT |
| idConflictAction | STOP_NO_ALTERNATE_ID_AUTOMATICALLY_SELECTED |
| hardcodedPilotIdAllowed | false |
| automaticProjectSelectionAllowed | false |
| automaticProjectGuessingAllowed | false |

No actual Pilot Project ID was invented, selected, or guessed. The existing local CLI alias is evidence of repository state only and is neither selected nor authorized for Pilot use. Availability remains **UNVERIFIED** because project access/search is prohibited. An ID conflict requires **STOP / NO_ALTERNATE_ID_AUTOMATICALLY_SELECTED**.
