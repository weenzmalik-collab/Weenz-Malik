# Security Spec — Transaksi Dagang

## 1. Data Invariants
1. Every document in `/transactions/{transactionId}` and `/expenseTemplates/{templateId}` belongs exclusively to its `ownerId` (`request.auth.uid`).
2. Only signed-in users with `email_verified == true` may read, list, create, update, or delete their own documents.
3. All document IDs match `^[a-zA-Z0-9_\-]+$` with length `<= 128`.
4. `ownerId` and `createdAt` are immutable after creation; `createdAt` on create and `updatedAt` on create/update must equal `request.time`.
5. `status` is strictly limited to `Survei`, `Negosiasi`, `Transaksi Aktif`, `Selesai`, `Batal`. Once a transaction reaches terminal status (`Selesai` or `Batal`), further updates are denied (users duplicate the record to start a revised deal).
6. All string fields enforce explicit `.size()` bounds and arrays (`expenses`, `items`) are bounded to `<= 30` entries with first-element structural validation.
7. Shadow/ghost fields are blocked on `create` via `hasAll` + `hasOnly` and on `update` via `affectedKeys().hasOnly(...)`.

## 2. "Dirty Dozen" Attack Payloads
1. **Identity Spoof on Create**: `ownerId: "victim-uid"` when `auth.uid == "attacker-uid"`. -> DENIED
2. **Unverified Email Write**: `auth.token.email_verified == false`. -> DENIED
3. **Shadow Field Injection**: Extra key `isAdmin: true` in `transactions` payload. -> DENIED
4. **Oversized Document ID**: `transactionId` of 200 characters or invalid chars (`$bad/id`). -> DENIED
5. **Cross-Owner List Query**: Querying `/transactions` without `where('ownerId', '==', auth.uid)`. -> DENIED
6. **Cross-Owner Read/Delete**: Fetching or deleting another user's transaction ID. -> DENIED
7. **Timestamp Forgery**: Setting `createdAt` or `updatedAt` to a client timestamp instead of `serverTimestamp()`. -> DENIED
8. **Immutable Field Mutation**: Updating `ownerId` or `createdAt` on an existing document. -> DENIED
9. **Terminal State Tampering**: Updating `buyPricePerUnit` or `status` after `status == 'Selesai'`. -> DENIED
10. **Array Flood / DoW**: Submitting `expenses` with 31+ rows or string `name` > 160 chars. -> DENIED
11. **Value Type Poisoning**: Setting `quantity: "ten thousand"` or `shrinkagePercent: 150`. -> DENIED
12. **Orphan Collection Probe**: Reading or writing `/admins/uid` or `/users/uid`. -> DENIED (default deny)
