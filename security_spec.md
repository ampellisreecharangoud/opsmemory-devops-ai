# OpsMemory AI Firestore Security Specification

## Data Invariants

1. Every `incidents/{incidentId}` and `runbooks/{runbookId}` document belongs strictly to the verified Firebase Auth user whose UID matches `ownerId`.
2. Document IDs must match `^[a-zA-Z0-9_-]+$` and be at most 64 characters.
3. Unauthenticated users or users with `email_verified != true` cannot read or write any document.
4. `ownerId`, `id`, and `createdAt` are immutable after creation; `createdAt` and `updatedAt` must equal `request.time`.
5. Once an incident reaches terminal status `outcome == 'resolved'`, no further mutations are permitted on that incident document.
6. Runbooks created by AI or engineers start as `draft` and transition to `approved` only via explicit owner approval action; no shadow fields are allowed.
7. List queries are strictly constrained to `resource.data.ownerId == request.auth.uid`.

## Dirty Dozen Adversarial Payloads

1. **Unauthenticated read/write**: `request.auth == null` attempting `get`, `list`, or `create` on `/incidents/INC-000001`.
2. **Unverified email spoofing**: `request.auth.token.email_verified == false` attempting `create` on `/incidents/INC-000002`.
3. **Cross-user identity spoofing**: User A creating `/incidents/INC-000003` with `ownerId: "user-b"`.
4. **Shadow field injection**: Create payload with extra field `isAdmin: true` or `verifiedBypass: true`.
5. **Path variable ID poisoning**: Document ID containing spaces, slashes, or 200+ junk characters.
6. **Oversized string DoS**: `incident` field exceeding 4000 characters or `title` exceeding 240 characters.
7. **Timestamp forgery**: Client sending arbitrary `createdAt` not matching `request.time`.
8. **Immutable field tampering**: Update attempting to change `ownerId`, `id`, or `createdAt`.
9. **Terminal state mutation**: Update attempting to alter an incident whose existing `outcome` is already `'resolved'`.
10. **Invalid enum / value poisoning**: Setting `severity: "P0"` or `outcome: "hacked"` or `status: "published"`.
11. **Unbounded array flooding**: Runbook `diagnosticSteps` array with > 20 entries or non-string first element.
12. **Blanket list scraping**: Querying `/incidents` or `/runbooks` without `where('ownerId', '==', uid)`.
