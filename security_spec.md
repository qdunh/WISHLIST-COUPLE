# Security Specification — Đôi Mình Couple Wishlist

## 1. Data Invariants
1. A `UserProfile` at `/users/{userId}` can only be read or written by the authenticated verified user whose `request.auth.uid == userId`.
2. A `CoupleSpace` at `/couples/{coupleId}` uses the normalized 6-character uppercase alphanumeric Join Code (`^[A-Z0-9]{6}$`) as its document ID (`joinCode == coupleId`).
3. A `CoupleSpace` can have at most two partners (`partner1Id` and `partner2Id`). Once `partner2Id` is claimed, a third user cannot join or overwrite `partner1Id` or `partner2Id`.
4. `list` queries on `/couples` are strictly restricted to documents where `resource.data.partner1Id == request.auth.uid || resource.data.partner2Id == request.auth.uid`.
5. `WishItem` documents at `/couples/{coupleId}/wishes/{wishId}` require the parent `/couples/{coupleId}` document to exist and include `request.auth.uid` as either `partner1Id` or `partner2Id` (Master Gate).
6. Once a `WishItem` reaches `status == 'fulfilled'`, it cannot be modified further (Terminal State Locking).
7. All `createdAt` and `updatedAt` timestamps must equal `request.time`, and `createdAt` / `createdBy` / `coupleId` / `partner1Id` / `joinCode` are immutable after creation.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated read/write**: Reading `/couples/ROSE26` or `/users/u1` without `request.auth`.
2. **Unverified email write**: Creating a couple space when `request.auth.token.email_verified == false`.
3. **Cross-user profile access**: User B reading or writing `/users/userA`.
4. **Blanket couple listing**: Listing `/couples` without matching `partner1Id == uid` or `partner2Id == uid`.
5. **Shadow field injection**: Creating a wish with an extra unknown field `{ isAdmin: true }` or `{ shadow: 1 }`.
6. **ID poisoning**: Writing to `/couples/INVALID_CODE_TOO_LONG_123456` or non-alphanumeric ID.
7. **Join code hijack (3rd party overwrite)**: User C attempting to join `/couples/ROSE26` when `partner2Id` is already set to User B.
8. **Self-pair spoofing**: User A attempting to set `partner1Id: "userB"` when creating `/couples/ROSE26`.
9. **Creator spoofing on wish**: User A creating a wish with `createdBy: "userB"`.
10. **Non-member wish read/write**: User C (not partner1 or partner2) attempting to read, list, create, or update `/couples/ROSE26/wishes/w1`.
11. **Array size / type poisoning**: Creating a wish with `lovedBy: ["u1", "u2", "u3"]` (>2) or `lovedBy: [123]`.
12. **Terminal state bypass**: Updating a wish whose existing `status` is `'fulfilled'` back to `'open'`, or forging client `createdAt` / `updatedAt` timestamps not equal to `request.time`.
