# SabayBili

A shared money record between a pasabuy organizer and her buyers: the down payment, a price locked to the
Japan receipt, and a balance both sides can see.

> Status: sign-in, batches, orders, DP, receipt photos (private bucket, signed URLs), price lock, settlement,
> refunds, sold out and handover work end to end. Every write is guarded by an order version (no double payments).
>
> Live: **https://sabaybili.vercel.app** (Vercel, auto-deploys from `main`). Receipt photos are capped at 4 MB to fit
> Vercel's 4.5 MB request limit.

## Try the journey

On the live site, sign in as the demo organizer: **`reviewer@sabaybili.demo`** / **`sabaybili-demo-2026`** (shared demo
account; the owner re-seeds it with `npm run db:seed`, so feel free to click everything). Or
sign up and load the demo into your own account (see step 6 below). The seeded **Tokyo, Dec** batch starts at the
guide's worked examples: Spent with no DP **₱954.80**, To collect **₱7,490.10**, Refunds owed **₱750.00**.

1. **Batches** shows the three numbers; *Spent with no DP* is the money you've fronted with no down payment behind it.
2. **Create batch** (DP %, fee %, minimum fee), open it, **Add order** for a buyer with a peso estimate.
3. On the order: **Record DP** (pre-filled with the DP due).
4. **Mark bought** with the Japan receipt total, receipt time (JST) and a photo (≤ 4 MB).
5. Enter the rate (pesos per yen + source) and **Lock price**. The final price and fee are now fixed to that receipt.
6. **Record balance payment** until the balance is ₱0, then **Hand over**.
7. Sold-out path: on another order **Mark sold out**; the DP becomes a refund owed, then **Record refund**.
8. **Share with buyer**: copy the private link and open it in a private window. No login, only that buyer's items.

Sample buyer links (demo data, read-only):
[Mika](https://sabaybili.vercel.app/b/mK4v9Qx2LpT7wZ1nB6cYdR3sHfJ8uAeG0iOtV5XlNqM) ·
[Ari](https://sabaybili.vercel.app/b/aR8w3Nz6KdP1yQ4tUe7XmC2vBhJ5sLfG9iOoV0ZnTqE) ·
[Noah](https://sabaybili.vercel.app/b/nL2x7Vb4QmR9tYe1KdC6wZp3HsJ8uAfG5iOoN0XlTqM)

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

## What I cut

- **Payment integrations** (GCash, bank): payments are recorded by hand with an optional note, as organizers do today.
- **Exchange-rate APIs**: the organizer enters the rate they actually paid and names its source.
- **Buyer accounts**: buyers get a private, unguessable link instead (no login, `noindex`, token kept out of analytics).
- **Notifications**: the organizer shares the link in the chat they already use.
- **Editing/deleting payments**: every payment and status change is an append-only audit trail.
