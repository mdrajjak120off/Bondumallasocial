# Security Specification — বন্ধুমেলা (Bondhumela)

## 1. Data Invariants
1. **Identity Integrity**: A user can only create or edit their own profile (`/users/{uid}`), their own posts (`/posts/{postId}`), their own comments (`/posts/{postId}/comments/{commentId}`), and their own reactions (`/posts/{postId}/reactions/{uid}`).
2. **PII Isolation**: User email addresses reside strictly inside `/users/{uid}/private/info` and are readable/writable only by the owner or verified admins.
3. **1-to-1 Private Messages**: Messages in `/chats/{chatId}/messages/{messageId}` are strictly readable and writable only by the two UIDs in the parent `/chats/{chatId}.participants` list—never by third parties or admins.
4. **Blocked User Enforcement**: Users marked `isBlocked == true` on `/users/{uid}` cannot create posts, comments, reactions, friend requests, or send chat messages.
5. **Admin Privilege Protection**: Admin status is verified via `request.auth.token.email_verified == true` and either the trusted `/admins/{uid}` document or the bootstrapped verified admin email. Regular users cannot self-assign admin roles or unblock themselves.
6. **Temporal Integrity**: `createdAt` equals `request.time` on creation and is immutable on update; `updatedAt` equals `request.time` on updates.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unverified Admin Email Spoof**: Payload creating an announcement with `email: "rahimspvlogs@gmail.com"` when `email_verified: false`.
2. **Shadow Field Injection on Profile**: Updating `/users/{uid}` with `{ displayName: "New", isBlocked: false, role: "admin" }`.
3. **Self-Unblock Attempt**: Blocked user updating `/users/{uid}` with `{ isBlocked: false }`.
4. **Cross-User Post Edit**: User B updating User A's post `text`.
5. **Cross-User Comment Delete**: User B (non-admin, non-author) deleting User A's comment.
6. **Third-Party Private Message Read/Write**: User C attempting `get` or `list` or `create` on `/chats/userA_userB/messages/{msgId}`.
7. **Admin Private Message Snooping**: Admin (not a participant) attempting to read `/chats/userA_userB/messages/{msgId}`.
8. **Reaction Counter Tampering**: User A updating `posts/{postId}` with `likeCount: 999999` without delta bounds or atomic reaction doc.
9. **Spoofed Friend Request**: User A creating a friendship doc with `requesterId: "userB"`.
10. **Friend Request Self-Accept**: Requester User A updating `friendships/{pairId}` from `pending` to `accepted` (only `recipientId` can accept).
11. **Oversized ID Poisoning**: Creating a document at `/posts/${"a".repeat(200)}` violating `isValidId()`.
12. **Timestamp Backdating**: Creating a post with a client-forged `createdAt` in the past instead of `request.time`.
