# FALEX Firestore Security Specification

## 1. Data Invariants
1. **Owner-Only PII**: A user's private `users/{userId}` document (containing email and preferences) can only be read, created, updated, or deleted by `request.auth.uid == userId` with verified email.
2. **Two-Partner Ceiling**: A `couples/{coupleId}` document can contain at most 2 distinct UIDs in `partnerIds` (`partnerIds.size() >= 1 && partnerIds.size() <= 2`). A third user can never join an already connected couple.
3. **Couple-Scoped Access & Instant Revocation**: All shared couple resources (`gameRooms`, `gameQuestions`, `gameAnswers`, `albums`, `memories`, `importantDates`, `loveNotes`, `dailyChallenges`) require both membership in `partnerIds` AND `getUserCoupleId() == coupleId` (checked against the requester's `users/{uid}` profile) and `isCoupleMember(coupleId)` on single-doc operations, ensuring instant loss of access upon partner disconnect.
4. **Answer Confidentiality Before Dual Submission**: In `gameAnswers/{answerId}`, a partner cannot read (`get` or `list`) the other partner's answer before submitting their own (`isRevealed == true`), and `isRevealed: true` is rejected on creation unless the partner's answer already exists.
5. **Temporal Integrity & Immutable Fields**: All `createdAt` timestamps must equal `request.time` on creation and remain immutable on update. All `updatedAt` timestamps must equal `request.time` on both creation and update. Owner/creator/couple IDs are immutable after creation.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Identity Spoofing on Profile Creation**: Creating `/users/victimUid` while authenticated as `attackerUid`.
2. **PII Snooping**: Calling `getDoc('/users/partnerUid')` to read another user's email address.
3. **Unverified Email Bypass**: Attempting writes with `request.auth.token.email_verified == false`.
4. **Shadow Field Injection**: Creating a `/memories/mem1` payload with an unexpected ghost field `isAdmin: true`.
5. **Resource Exhaustion / ID Poisoning**: Creating `/memories/mem_...(200 chars)...` or setting `caption` > 500 characters.
6. **Three-Way Couple Hijack**: Updating a `connected` couple (`/couples/c1`) to add a 3rd UID into `partnerIds`.
7. **Timestamp Forgery**: Creating a `/loveNotes/n1` with a backdated `createdAt` not equal to `request.time`.
8. **Premature Answer Peek (`get`)**: Calling `getDoc` on a partner's unrevealed `/gameAnswers/room1_q0_partnerUid` before submitting own answer.
9. **Premature Answer Reveal (`create` cheat)**: Submitting `/gameAnswers/room1_q0_attackerUid` with `isRevealed: true` when the partner's answer does not exist yet.
10. **Cross-Couple List Scraping**: Querying `/loveNotes` or `/memories` without a `coupleId` / `partnerIds` constraint matching the requester's active couple.
11. **Terminal State Mutation**: Updating a `gameRooms/{roomId}` document whose `status` is already `'completed'`.
12. **Notification Spoofing**: Creating `/notifications/n1` with `senderId: 'someoneElse'` or targeting a user outside the sender's connected couple.
