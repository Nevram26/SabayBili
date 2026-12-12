# SabayBili

A shared money record between a pasabuy organizer and her buyers: the down payment, a price locked to the
Japan receipt, and a balance both sides can see.

> Status: sign-in, batches, orders, DP, receipt photos (private bucket, signed URLs), price lock, settlement,
> refunds, sold out and handover work end to end. Every write is guarded by an order version (no double payments).
>
> Live: **https://sabaybili.vercel.app** (Vercel, auto-deploys from `main`). Receipt photos are capped at 4 MB to fit
> Vercel's 4.5 MB request limit.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # money + status rules (Vitest)
npm run typecheck
```

Routes: `/login`, `/batches`, `/batches/<id>`, `/orders/<id>`, and the public buyer link `/b/<token>`.

## Database (Supabase)

The app needs Postgres and Supabase Auth:

1. Create a Supabase project, then **Connect**.
2. `cp .env.example .env`; put the **Transaction pooler** URL in `DATABASE_URL` and the **Session pooler** URL in `DIRECT_URL`.
3. **Project Settings -> API Keys**: set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and the
   server-only `SUPABASE_SECRET_KEY` (receipt uploads and signed URLs; never prefix it `NEXT_PUBLIC_`).
4. **Authentication -> Sign In / Providers -> Email**: turn **Confirm email** off for the demo.
5. `npm run db:migrate`, then `npm run dev` and sign up at `/login`.
6. Optional demo data: copy your user id (**Authentication -> Users**) into `SEED_OWNER_ID`, then `npm run db:seed`
   (safe to re-run) to load the sample batches into your account.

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

Deliberately cut for now: payment integrations, exchange-rate APIs, buyer accounts, notifications.
