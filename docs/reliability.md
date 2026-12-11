# What happens if something goes down

This page answers the question premium bakers ask first: "What if your system goes down? Will I lose orders?"
It lists what the app already does, and the few things the owner sets up once before launch.

## The short answer for a baker

> "Your shop runs on the same hosting big companies use, with servers around the world. Your data is backed up
> every day. Every order is also sent to your WhatsApp, and if our system ever has a problem, customers can still
> send their order to you on WhatsApp in one tap. You can download all your orders, customers and menu any time.
> You never lose an order."

## What is already built

| Worry | What protects the baker |
|---|---|
| The website server breaks | Vercel runs the site on many servers worldwide; if one fails another answers. A bad update can be undone in about a minute (Vercel dashboard → Deployments → "Instant Rollback"). |
| A broken update reaches bakers | Every change runs all the automatic tests (GitHub Actions) before it can be merged. |
| The order system can't save an order | Checkout notices it and shows **"Send order on WhatsApp"**: the whole order goes straight to the baker's WhatsApp, so the sale is not lost. Normal problems (a full time slot, a wrong number) still show the usual message. |
| The baker's kitchen screen is closed | With the order copy switched on (below), every saved order is also sent to the baker's WhatsApp by our server. It is sent after the customer gets their answer, so it never slows checkout, and if WhatsApp is slow or down the order is still saved. |
| We find out late that something broke | `/api/health` answers `200` when the site and database are fine and `503` when not, so an uptime monitor can alert us within minutes. It shows no private details. |
| "Is my data mine?" | Kitchen → Settings → **Download my data**: orders, customers and menu as spreadsheets (Excel / Google Sheets), or everything in one backup file. |

## Owner checklist (one-time setup)

### 1. Database backups (must do before launch)

- [ ] Put the Supabase project on the **Pro plan** (US$25 a month). The free plan keeps **no backups**.
      Pro keeps a daily backup for the last 7 days (Dashboard → Database → Backups).
- [ ] Try one restore on a spare project once, so we know it works before we need it.
- [ ] Optional, later: **Point-in-Time Recovery** rewinds to any moment, losing at most about 2 minutes of data.
      It costs about **US$100 a month** for 7 days of history (it replaces the daily backups), so it is worth it once
      there are many shops. Dashboard → Database → Backups → Point in Time.

### 2. Outage alerts and a status page (free)

- [ ] Sign up for a free uptime monitor, for example UptimeRobot or Better Stack.
- [ ] Add a monitor for `https://<your domain>/api/health`, checking every 5 minutes, alerting by email and phone app.
      It turns red when the page answers anything other than `200`.
- [ ] Turn on the monitor's free public **status page** and put its link in the Terms page and the baker welcome message.
- [ ] Optional: in Vercel, turn on email alerts for failed deployments.

### 3. Copy of every order on the baker's WhatsApp

Off until set up. Two ways, chosen with `ORDER_COPY_PROVIDER` in the Vercel settings (Project → Settings →
Environment Variables), then redeploy:

**a) WhatsApp Cloud API (recommended)** — `ORDER_COPY_PROVIDER=whatsapp_cloud`
- [ ] Create a Meta business app with WhatsApp, and add a phone number for the platform (not a baker's number).
- [ ] Create a **utility** message template named `new_order_copy`, language English, whose body has one
      variable, for example: `You have a new order: {{1}}`. Wait for Meta to approve it.
- [ ] Set `WHATSAPP_CLOUD_TOKEN` (a permanent system-user token) and `WHATSAPP_CLOUD_PHONE_NUMBER_ID`.
      If the template has another name or language, set `WHATSAPP_CLOUD_TEMPLATE` / `WHATSAPP_CLOUD_TEMPLATE_LANG`.
- [ ] Place a test order and check the baker's WhatsApp. Meta charges a small fee per utility message.

**b) Any other service (SMS gateway, Zapier, Make…)** — `ORDER_COPY_PROVIDER=webhook`
- [ ] Set `ORDER_COPY_WEBHOOK_URL` (must start with `https://`) and optionally `ORDER_COPY_WEBHOOK_SECRET`
      (sent as `Authorization: Bearer <secret>`). The service receives `{ to, text, shopSlug, orderCode }`.
- [ ] SMS in India needs DLT registration of the sender and message template first.

The copy goes to the WhatsApp number in each shop's settings. Failed sends are written to the Vercel logs as
`[order-copy] could not send …`.

### 4. Download my data

Nothing to set up. Tell bakers it is in Kitchen → Settings.

## If something does go down

1. The uptime monitor alerts us. Check the Vercel dashboard (site) and status.supabase.com (database).
2. If the last update caused it: Vercel → Deployments → previous good one → Instant Rollback.
3. If data was damaged: Supabase → Database → Backups → restore the latest good backup.
4. Customers can still send orders by WhatsApp in the meantime, so bakers keep taking orders.
