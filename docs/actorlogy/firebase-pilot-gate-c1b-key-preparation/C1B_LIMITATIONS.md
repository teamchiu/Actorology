# C1B Limitations

- gcloud SDK was present and the active account hash matched C1A, but the first
  service-enable subprocess timed out after 180 seconds without verified result.
- A gcloud failure rollback command also waited; it was interrupted to avoid
  further uncertainty. Exact Service Usage disable with dependent cascade false
  then restored and read back both APIs DISABLED.
- Key creation/pre-create current inventory/read-back were not reached.
- HAP-045 prohibits retry in the same Gate without explicit correction approval.
- Unbound service-account side effects remain UNVERIFIED.
