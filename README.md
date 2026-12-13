<p align="center">
  <img src="docs/assets/banner.jpeg" alt="SabayBili: shared purchasing and transaction tracking for pasabuy" width="100%">
</p>

<p align="center">
  <b>Sabay sa bili. Klaro sa bayaran.</b><br>
  One shared money record for every pasabuy, so nobody has to argue about who owes what.
</p>

<p align="center">
  <a href="https://sabaybili.vercel.app"><b>Try it live →</b></a> ·
  <a href="https://sabaybili.vercel.app/b/mK4v9Qx2LpT7wZ1nB6cYdR3sHfJ8uAeG0iOtV5XlNqM">See a buyer's view</a>
</p>

<p align="center">
  <img src="docs/assets/walkthrough.gif" alt="Recording a GCash balance payment until the balance is zero, then the buyer seeing it settled on their phone" width="800"><br>
  <sub>Record a payment → the balance hits ₱0 → the buyer sees it on their phone. <a href="docs/assets/sabaybili-ad.mp4"><b>Watch the ad with sound (1080p)</b></a><br>Music: “Background Music” by lnplusmusic via Pixabay</sub>
</p>


https://github.com/user-attachments/assets/3e0855e7-bef5-449b-92b5-18e4c8f232be


---

## Why SabayBili

Pasabuy runs on trust and group chats. You collect down payments, buy in Japan, convert yen at whatever rate
your card gave you, add your fee, chase balances, and sometimes refund a DP because the item sold out. All of it
lives in screenshots, notes and memory, and it only takes one mix-up to sour a friendship.

SabayBili keeps that record for you and lets each buyer see their part of it.

## What it does

**For organizers**

- **Batches per trip.** Set the DP %, your pasabuy fee and a minimum fee once; every order follows them.
- **DP due, worked out for you.** Add an order with a peso estimate and the down payment is calculated.
- **Receipt-backed prices.** Mark an item bought with the Japan receipt total, time and photo, then set the rate
  you actually paid. The final price and fee come from that receipt, not a guess.
- **Balances that add up.** Record payments as they arrive; the balance, refund owed and status update instantly.
- **Sold out? Refund it cleanly.** The DP becomes a refund owed, with no fee charged, until you record it.
- **Know your risk.** The dashboard shows **Spent with no DP** (money you've fronted with nothing collected),
  **To collect** and **Refunds owed**, across every batch.
- **Hand over with confidence.** An order can only be handed over once the balance is ₱0.

**For buyers**

- **A private link, no account needed.** Each buyer sees only their own items: the receipt photo, the rate, what
  they've paid and what's left.
- **Nothing to install.** It opens in any browser, straight from your group chat.

**Built to be trusted**

- Every payment and status change is kept as a history; nothing is silently overwritten.
- Double taps and two open tabs can't record the same payment twice.
- Receipt photos are private and only shown through short-lived links.

## Screenshots

| Your dashboard | An order, from receipt to balance |
| --- | --- |
| <img src="docs/assets/screens/dashboard.png" alt="Dashboard with Spent with no DP, To collect and Refunds owed"> | <img src="docs/assets/screens/order.png" alt="Order page with the Japan receipt, rate and settlement card"> |

| What a buyer sees (phone) | A batch on your phone |
| --- | --- |
| <img src="docs/assets/screens/buyer-phone.png" alt="Buyer's private link on a phone" width="320"> | <img src="docs/assets/screens/batch-phone.png" alt="Batch page on a phone" width="320"> |

## Try it

Open **[sabaybili.vercel.app](https://sabaybili.vercel.app)** and sign in to the shared demo:

| Email | Password |
| --- | --- |
| `reviewer@sabaybili.demo` | `sabaybili-demo-2026` |

The **Tokyo, Dec** batch starts with the guide's worked examples: Spent with no DP **₱954.80**, To collect
**₱7,490.10**, Refunds owed **₱750.00**. Click anything; the demo is reset regularly.

1. **Create batch**, open it, and **Add order** for a buyer with a peso estimate.
2. **Record DP** (pre-filled with the DP due).
3. **Mark bought** with the Japan receipt total, time (JST) and a photo (up to 4 MB).
4. Enter the rate and **Set price**. The final price and fee are calculated from the receipt and rate.
5. **Record balance payment** until the balance is ₱0, then **Hand over**.
6. On another order, **Mark sold out**, then **Record refund**.
7. Copy the buyer link and open it in a private window: no login, only that buyer's items.

Sample buyer links:
[Mika](https://sabaybili.vercel.app/b/mK4v9Qx2LpT7wZ1nB6cYdR3sHfJ8uAeG0iOtV5XlNqM) ·
[Ari](https://sabaybili.vercel.app/b/aR8w3Nz6KdP1yQ4tUe7XmC2vBhJ5sLfG9iOoV0ZnTqE) ·
[Noah](https://sabaybili.vercel.app/b/nL2x7Vb4QmR9tYe1KdC6wZp3HsJ8uAfG5iOoN0XlTqM)

## On the roadmap

Deliberately left out of the first version:

- **Payment links** (GCash, bank transfer). Payments are recorded by hand today, as organizers already do.
- **Live exchange rates.** You enter the rate you actually paid, which is the honest number anyway.
- **Notifications** when a balance changes. For now, share the buyer link in your chat.
- **Buyer accounts** across several organizers.

## Run it yourself

```bash
npm install
cp .env.example .env   # fill in your Supabase project (see below)
npm run db:migrate
npm run dev            # http://localhost:3000
npm test
```

<details>
<summary>Supabase setup</summary>

1. Create a Supabase project, then **Connect**.
2. Put the **Transaction pooler** URL in `DATABASE_URL` and the **Session pooler** URL in `DIRECT_URL`.
3. **Project Settings → API Keys**: set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and the
   server-only `SUPABASE_SECRET_KEY` (receipt uploads and signed links; never prefix it `NEXT_PUBLIC_`).
4. **Authentication → Sign In / Providers → Email**: turn **Confirm email** off for a demo.
5. Sign up at `/login`.
6. Optional demo data: copy your user id (**Authentication → Users**) into `SEED_OWNER_ID`, then `npm run db:seed`
   (safe to re-run).

</details>
