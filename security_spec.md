# Security Specification — Kova Smart

## 1. Data Invariants
1. **PII Isolation**: `/users/{userId}` contains phone, email, and saved addresses. Only `request.auth.uid == userId` or `isAdmin()` may read or write.
2. **Admin Verification**: No client-supplied `role` or `isAdmin` claim is trusted. Admin status is derived solely from `/admins/{uid}` existence or the verified bootstrap email (`ovinodkumarreddy6@gmail.com` with `email_verified == true`).
3. **Cart Isolation**: `/carts/{userId}` is accessible strictly by the owning user or an admin, with at most 30 items.
4. **Order Integrity**: Customers may only create orders with their own `userId`, positive `total`, and initial status `confirmed`. Customers may only transition `confirmed`/`processing` orders to `cancelled`. Terminal states (`delivered`, `cancelled`) are locked against non-admin mutations.
5. **Delivery Sync**: Delivery tracking documents mirror order ownership (`userId`). Only admins may update delivery checkpoints after initial order creation.
6. **Product & Category Authority**: Catalog reads are public. All catalog writes require `isAdmin()`.
7. **IoT Telemetry Boundaries**: Reading IoT devices is restricted to signed-in admins (or authenticated users viewing public demo status if explicitly permitted). Writing telemetry updates requires `isAdmin()`.
8. **ID & Payload Hygiene**: Every single-document operation validates `isValidId()` (`^[a-zA-Z0-9_\-]+$`, `<= 128` chars), every string enforces `.size()` limits, every list enforces max size, and every timestamp validates `request.time`.

## 2. Dirty Dozen Attack Payloads
1. Unauthenticated read of `/users/alice`: **DENY**
2. Customer A reading Customer B's `/users/bob` PII: **DENY**
3. Customer injecting `isAdmin: true` ghost field into `/users/{uid}` create/update: **DENY**
4. Customer creating `/orders/ord_1` with `userId: 'bob'` (identity spoofing): **DENY**
5. Customer creating `/orders/ord_1` with `orderStatus: 'delivered'` (state shortcutting): **DENY**
6. Customer updating `/orders/ord_1` to set `total: 0` or `paymentStatus: 'paid'`: **DENY**
7. Customer updating a `delivered` order to `cancelled` (terminal state unlock): **DENY**
8. Unverified email spoofing `ovinodkumarreddy6@gmail.com` with `email_verified: false`: **DENY**
9. Oversized document ID (`'a'.repeat(200)`) on `/products/{productId}`: **DENY**
10. Customer creating/deleting `/products/{productId}`: **DENY**
11. Customer sending `items` array of length 50 to `/carts/{uid}` (array flood): **DENY**
12. Customer running blanket `list` query on `/orders` without `userId == auth.uid`: **DENY**
