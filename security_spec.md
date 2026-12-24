# Security Specification & Payload-First Verification

## Data Invariants
1. Unauthenticated callers cannot read or write any user profile, thread, or encrypted message.
2. Verified Google Auth is required for all writes (`request.auth.token.email_verified == true`).
3. Only the portfolio owner (`ashutoshs123445@gmail.com` with `email_verified == true`) can publish `/ownerConfig/encryption` or list all threads across visitors.
4. A visitor can only read, create, or update threads where `visitorUid == request.auth.uid`.
5. Messages inside `/threads/{threadId}/messages/{messageId}` require parent thread membership (`visitorUid == request.auth.uid` or admin) verified via `get()`.
6. All `createdAt` and `updatedAt` timestamps must strictly equal `request.time`.
7. `ciphertext` and key strings are strictly bounded in size (`<= 750000` bytes for encrypted media, `<= 1500` for wrapped keys) to prevent storage abuse.

## Adversarial Payloads Checked
1. Unauthenticated `get`/`list` on `/threads` -> `PERMISSION_DENIED`
2. Spoofed admin email with `email_verified: false` writing `/ownerConfig/encryption` -> `PERMISSION_DENIED`
3. Visitor A reading or listing Visitor B's thread -> `PERMISSION_DENIED`
4. Visitor A creating a thread with `visitorUid: "victimUid"` -> `PERMISSION_DENIED`
5. Shadow field injection (`{ isAdmin: true }`) on `/users/{uid}` or `/threads/{threadId}` -> `PERMISSION_DENIED`
6. Immutable field tampering (`visitorUid` or `createdAt` modified on update) -> `PERMISSION_DENIED`
7. Oversized `id` (> 128 chars or invalid regex) on document creation -> `PERMISSION_DENIED`
8. Message creation in another user's thread -> `PERMISSION_DENIED`
9. Message update modifying `senderUid`, `msgType`, or `createdAt` -> `PERMISSION_DENIED`
10. Backdated `createdAt` or `updatedAt` timestamp -> `PERMISSION_DENIED`
11. Unverified user creating a message -> `PERMISSION_DENIED`
12. Deleting another user's non-owned thread -> `PERMISSION_DENIED`
