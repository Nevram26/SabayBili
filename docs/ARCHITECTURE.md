# How SabayBili is built

Next.js 16 (App Router, Server Actions), React 19, Tailwind v4, Prisma 7 on Supabase Postgres, Supabase Auth and Storage, Zod, Vitest. Deployed on Vercel.

## Structure (clean architecture)

```
src/
  domain/          Pure rules, no framework. Integer centavos, rate in millionths.
    order.ts         Entities (mirror the Prisma schema)
    money.ts         parseRate, dpDue, finalCentavos, pasabuyFee, paidSoFar, balance, refundOwed
    transition.ts    transition(order, action) — the only place a status changes; allowedActions()
    dashboard.ts     Spent with no DP, To collect, Refunds owed
  application/     Repository port + read use cases (ownership check lives here)
  infrastructure/  Adapters: Prisma repository, Supabase auth, in-memory demo repository (seed source + test fake)
  presentation/    React screens and components (server-first, small client islands)
  app/             Next.js routes — thin composition root
prisma/            schema.prisma, migrations/ (incl. RLS), seed.ts
```

Dependencies point inward: `app → presentation / application / infrastructure → domain`.

## Money rules

| Value | Formula |
| --- | --- |
| DP due | `ceil(estimate × dp%)`, rounded up to ₱1 |
| Final price | `round(yen × rateMicros / 10,000)` centavos |
| Fee | `max(feeMin, round(final × fee%))` — none on sold-out items |
| Balance | `final + fee − (Σdp + Σbalance − Σrefund)`; negative = refund owed |

## Money rules

| Value | Formula |
| --- | --- |
| DP due | `ceil(estimate × dp%)`, rounded up to ₱1 |
| Final price | `round(yen × rateMicros / 10,000)` centavos |
| Fee | `max(feeMin, round(final × fee%))` — none on sold-out items |
| Balance | `final + fee − (Σdp + Σbalance − Σrefund)`; negative = refund owed |

## Safety rails

- **One way to change status:** `transition(order, action)` in `src/domain/transition.ts`; screens only offer `allowedActions()`.
- **No double payments:** every write checks the order's `version` (optimistic concurrency), so two clicks or two tabs record one payment.
- **Buyer links:** a random token is the only credential; the page is `noindex`, sends no referrer, and analytics see `/b/[token]`.
- **Receipts:** private Supabase bucket, read through 5-minute signed URLs; the secret key never reaches the browser.
