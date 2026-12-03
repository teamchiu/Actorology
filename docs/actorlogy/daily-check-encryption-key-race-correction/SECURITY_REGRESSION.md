# Security regression
AES-GCM-256 remains nonextractable. No raw-key export, localStorage/sessionStorage copy, console payload/key logging or server transmission was introduced. Bounded scan of runtime storage for exportKey/localStorage/sessionStorage/console/fetch had no matches (rg exit 1 means no matches).
Native probes inspected ciphertext records and local/sessionStorage for synthetic plaintext sentinels; copies 0. Error metadata contains only sterile code/name and, for inspection, existing record id. No raw key material is contained in artifacts.
Origin and account scoping unchanged. Rules, Firebase, App Check, IAM, dependencies and authorization boundaries unchanged relative to the captured dirty baseline.
Cloud mutation initiated by this correction 0; migration 0. Local emulator behavior is not production authorization.
