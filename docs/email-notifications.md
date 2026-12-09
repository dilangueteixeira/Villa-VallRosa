# Email updates for reservations

Public reservation requests require an email address. The server sends an acknowledgement when a request is stored and sends another message when the team confirms, rejects, cancels, or changes the reservation. An acknowledgement never confirms the reservation.

Email is sent from a server-side SMTP account. The SMTP password is never sent to the browser or stored in Git. If SMTP is not configured or is temporarily unavailable, messages remain in `reservation_email_outbox`; the reservation itself is unaffected.

## Configure a Gmail sender without a custom domain

1. Create a mailbox dedicated to the resort, or choose a mailbox the resort controls. The address should be the sender shown to guests.
2. Enable Google 2-Step Verification for that mailbox.
3. Generate a Google App Password for mail. Do not use the normal Google account password.
4. In Vercel, add these environment variables to the Production environment (and Preview if you want test emails there):

   - `SMTP_HOST` = `smtp.gmail.com`
   - `SMTP_PORT` = `465`
   - `SMTP_SECURE` = `true`
   - `SMTP_USER` = the full Gmail sender address
   - `SMTP_PASSWORD` = the Google App Password
   - `SMTP_FROM` = `Villa ValRosa Resort <the-same-gmail-address>`

5. Apply the migration `20261209190000_reservation_email_notifications.sql` to the linked Supabase project and redeploy on Vercel.
6. Submit a reservation using an email address you control. The first message says the request is pending; confirm or reject it in the admin panel and check for the matching follow-up email.

For local development, put the same settings in `.env.local`, which must remain untracked. Never paste the App Password into chat or commit it. Gmail can enforce account-specific sending limits, so a custom domain and transactional mail provider are preferable before scaling up.
