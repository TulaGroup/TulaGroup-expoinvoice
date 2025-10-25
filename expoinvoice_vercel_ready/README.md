# ExpoInvoice — Vercel-Ready

Next.js 14 + Prisma (PostgreSQL) + NextAuth + Vercel Blob uploads.

## Deploy to Vercel
1) Create a **PostgreSQL** database (Vercel Postgres / Neon / Supabase) and copy `DATABASE_URL` (with `sslmode=require`).
2) In Vercel > Project > Settings > Environment Variables add:
   - `NEXTAUTH_SECRET` (random strong string)
   - `DATABASE_URL`
   - (optional) `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`
   - (optional) `MOLLIE_API_KEY`, `MOLLIE_REDIRECT_URL`
   - `BLOB_READ_WRITE_TOKEN`
   - `SEED_TOKEN`
   - `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `CLIENT_EMAIL`, `CLIENT_PASSWORD` (optional)
3) Run migrations (one-time) from your machine:
   ```bash
   npx prisma db push
   ```
   or in CI with `npx prisma migrate deploy` if you have migrations.
4) Deploy on Vercel.
5) Seed users (one-time):
   ```bash
   curl -X POST https://YOUR_DOMAIN/api/admin/seed -H "x-seed-token: YOUR_SEED_TOKEN"
   ```
6) Login:
   - Admin: `admin@expoinvoice.nl` / `password123`
   - Client: `client@expoinvoice.nl` / `password123`

Notes:
- Receipts are stored in **Vercel Blob** via `/api/receipts` and returned as public URLs.
- Invoices can include **Mollie** checkout links if `MOLLIE_API_KEY` is set.
- Email sending uses SMTP if configured.
