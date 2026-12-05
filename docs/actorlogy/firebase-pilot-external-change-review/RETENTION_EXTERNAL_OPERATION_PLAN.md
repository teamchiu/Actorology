# Retention External Operation Plan

AFECR-001 / AFECR-0.1-DRAFT / parent APRIR-0.1-DRAFT

Correction authority: HUMAN-APPROVAL-028 / baseline 14a1e5cb64e0c63b96214ddd14041920f5b82d7e

Status: **FIREBASE_PILOT_EXTERNAL_CHANGE_AUTHORIZATION_REVIEW**

Review date: 2026-09-02

> REVIEW ONLY. This document authorizes no Firebase/GCP access or mutation, IAM change, Hosted E2E, deployment, Production Write/Pilot, retention execution, or real token/data access.

## Required Sequence

1. DRY_RUN
2. OPERATOR_REVIEW
3. PRODUCT_OWNER_EXECUTION_APPROVAL
4. EXECUTE_ONLY_IF_SEPARATELY_AUTHORIZED
5. VERIFY_COUNTS_EXCLUSIONS_AND_RECEIPT

The sequence cannot begin beyond design review while `endedAt` authority is unresolved. This does not block Gate A project creation. `retentionExecutionEnabled` remains **false**. Scheduler creation, dry-run against hosted data, destructive execution and verification are separate external actions and are not authorized here.
