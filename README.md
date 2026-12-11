# SabayBili

A shared money record between a pasabuy organizer and her buyers: the down payment, a price locked to the
Japan receipt, and a balance both sides can see.

> Status: UI + business rules on demo data. Database (Prisma + Supabase), auth, and receipt uploads are the
> next slices — they plug into the repository port without touching the domain or the screens.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # money + status rules (Vitest)
npm run typecheck
```

Demo routes: `/batches`, `/batches/tokyo-dec`, `/orders/<id>`, and a buyer link `/b/<token>` (open one from an order page).

## Structure (clean architecture)

```
src/
  domain/          Pure rules, no framework. Integer centavos, rate in millionths.
    order.ts         Entities (mirror the Prisma schema)
    money.ts         parseRate, dpDue, finalCentavos, pasabuyFee, paidSoFar, balance, refundOwed
    transition.ts    transition(order, action) — the only place a status changes; allowedActions()
    dashboard.ts     Spent with no DP, To collect, Refunds owed
  application/     Repository port + read use cases (ownership check lives here)
  infrastructure/  Adapters. Today: in-memory demo repository. Next: Prisma.
  presentation/    React screens and components (server-first, small client islands)
  app/             Next.js routes — thin composition root
```

Dependencies point inward: `app → presentation / application / infrastructure → domain`.

## Money rules

| Value | Formula |
| --- | --- |
| DP due | `ceil(estimate × dp%)`, rounded up to ₱1 |
| Final price | `round(yen × rateMicros / 10,000)` centavos |
| Fee | `max(feeMin, round(final × fee%))` — none on sold-out items |
| Balance | `final + fee − (Σdp + Σbalance − Σrefund)`; negative = refund owed |

Deliberately cut for now: payment integrations, exchange-rate APIs, buyer accounts, notifications.
